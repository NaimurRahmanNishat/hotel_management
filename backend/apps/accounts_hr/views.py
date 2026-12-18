# backend/apps/accounts_hr/views.py
import pyotp
from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from apps.core.permissions import HasStaffRole
from .selectors import list_departments_selector, list_employees_selector
from apps.core.throttles import LoginRateThrottle, TwoFARateThrottle
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Attendance, LeaveRequest, Payroll, Roster, Shift
from .services import generate_monthly_payroll_service
from .services import (
    TWO_FA_COOKIE,
    authenticate_user_service,
    clear_auth_cookies,
    create_staff_employee_service,
    generate_tokens_for_user,
    register_guest_service,
    set_auth_cookies,
    verify_2fa_service,
)
from .serializers import (
    AttendanceSerializer,
    LeaveRequestSerializer,
    PayrollSerializer,
    RosterSerializer,
    ShiftSerializer,
    AuthUserSerializer, 
    CreateStaffEmployeeSerializer, 
    DepartmentSerializer, 
    EmployeeProfileListSerializer, 
    GuestRegisterSerializer, 
    LoginSerializer, 
    Verify2FASerializer
)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @method_decorator(ensure_csrf_cookie)
    def post(self, request):
        serializer = GuestRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = register_guest_service(
            email=serializer.validated_data['email'],
            password=serializer.validated_data['password'],
        )

        # রেজিস্ট্রেশনের পর সাথে সাথে HttpOnly কুকিতে লগইন করিয়ে দেওয়া
        access, refresh = generate_tokens_for_user(user, is_2fa_verified=True)
        response = Response(
            {
                'message': 'Registration successful.',
                'user': AuthUserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )
        set_auth_cookies(response, access, refresh)
        return response


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]
    authentication_classes = []

    @method_decorator(ensure_csrf_cookie)
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = authenticate_user_service(
            request=request,
            email=serializer.validated_data['email'],
            password=serializer.validated_data['password'],
        )

        if result['requires_2fa']:
            response = Response({'requires_2fa': True}, status=status.HTTP_200_OK)
            is_secure = getattr(settings, 'JWT_COOKIE_SECURE', not settings.DEBUG)
            response.set_cookie(
                key=TWO_FA_COOKIE,
                value=result['challenge_token'],
                max_age=300,
                httponly=True,
                secure=is_secure,
                samesite='Lax',
                path='/',
            )
            return response

        user = result['user']
        access, refresh = generate_tokens_for_user(user, is_2fa_verified=True)
        response = Response(
            {'requires_2fa': False, 'user': AuthUserSerializer(user).data},
            status=status.HTTP_200_OK,
        )
        set_auth_cookies(response, access, refresh)
        return response


class Verify2FAView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [TwoFARateThrottle]
    authentication_classes = []

    @method_decorator(ensure_csrf_cookie)
    def post(self, request):
        serializer = Verify2FASerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        challenge_token = request.COOKIES.get(TWO_FA_COOKIE)
        user = verify_2fa_service(request, challenge_token, serializer.validated_data['code'])

        access, refresh = generate_tokens_for_user(user, is_2fa_verified=True)
        response = Response({'user': AuthUserSerializer(user).data}, status=status.HTTP_200_OK)
        response.delete_cookie(TWO_FA_COOKIE, path='/')
        set_auth_cookies(response, access, refresh)
        return response


class Setup2FAView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if request.user.is_2fa_enabled:
            return Response(
                {'detail': '2FA is already enabled on this account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        secret = pyotp.random_base32()
        user.totp_secret_encrypted = secret
        user.save(update_fields=['totp_secret_encrypted'])

        otpauth_url = pyotp.totp.TOTP(secret).provisioning_uri(
            name=user.email,
            issuer_name='Grand Hotel PMS',
        )
        return Response({'otpauth_url': otpauth_url}, status=status.HTTP_200_OK)


class Enable2FAView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = Verify2FASerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        if not user.totp_secret_encrypted:
            return Response({'detail': 'Run 2FA setup first.'}, status=status.HTTP_400_BAD_REQUEST)

        totp = pyotp.TOTP(user.totp_secret_encrypted)
        if not totp.verify(serializer.validated_data['code'], valid_window=1):
            return Response({'detail': 'Invalid OTP code.'}, status=status.HTTP_400_BAD_REQUEST)

        user.is_2fa_enabled = True
        user.save(update_fields=['is_2fa_enabled'])
        return Response({'detail': '2FA enabled successfully.'}, status=status.HTTP_200_OK)


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.REFRESH_TOKEN_COOKIE)
        if not raw_refresh:
            return Response({'detail': 'Refresh token missing.'}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            old_refresh = RefreshToken(raw_refresh)
            user_id = old_refresh.get('user_id')

            from .models import User
            user = User.objects.filter(id=user_id, is_active=True).first()
            if not user:
                return Response({'detail': 'User not found.'}, status=status.HTTP_401_UNAUTHORIZED)

            # পুরোনো Refresh Token ব্ল্যাকলিস্ট করে নতুন জোড়া টোকেন ইস্যু (Token Rotation)
            old_refresh.blacklist()
            is_2fa_verified = old_refresh.get('is_2fa_verified', True)
            new_access, new_refresh = generate_tokens_for_user(user, is_2fa_verified=is_2fa_verified)

            response = Response({'detail': 'Token refreshed.'}, status=status.HTTP_200_OK)
            set_auth_cookies(response, new_access, new_refresh)
            return response
        except TokenError:
            response = Response({'detail': 'Invalid or expired refresh token.'}, status=status.HTTP_401_UNAUTHORIZED)
            clear_auth_cookies(response)
            return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response(AuthUserSerializer(request.user).data, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.REFRESH_TOKEN_COOKIE)
        if raw_refresh:
            try:
                RefreshToken(raw_refresh).blacklist()
            except TokenError:
                pass

        response = Response({'detail': 'Logged out successfully.'}, status=status.HTTP_200_OK)
        clear_auth_cookies(response)
        return response


class DepartmentListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR']

    def get(self, request):
        departments = list_departments_selector()
        return Response(DepartmentSerializer(departments, many=True).data)

    def post(self, request):
        serializer = DepartmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class StaffEmployeeListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR']

    def get(self, request):
        employees = list_employees_selector()
        return Response(EmployeeProfileListSerializer(employees, many=True).data)

    def post(self, request):
        serializer = CreateStaffEmployeeSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)

        profile = create_staff_employee_service(
            created_by=request.user,
            data=serializer.validated_data,
        )
        return Response(
            EmployeeProfileListSerializer(profile).data,
            status=status.HTTP_201_CREATED,
        )


class ShiftListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR']

    def get(self, request):
        return Response(ShiftSerializer(Shift.objects.all(), many=True).data)

    def post(self, request):
        serializer = ShiftSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RosterListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR']

    def get(self, request):
        rosters = Roster.objects.select_related('employee', 'shift').order_by('-work_date')[:100]
        return Response(RosterSerializer(rosters, many=True).data)

    def post(self, request):
        serializer = RosterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AttendanceListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR']

    def get(self, request):
        records = Attendance.objects.select_related('employee').order_by('-date')[:100]
        return Response(AttendanceSerializer(records, many=True).data)

    def post(self, request):
        serializer = AttendanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class LeaveRequestListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR', 'FrontDesk', 'HK', 'Chef', 'Accountant']

    def get(self, request):
        qs = LeaveRequest.objects.select_related('employee', 'approved_by').order_by('-start_date')
        if request.user.role not in ('Admin', 'GM', 'HR'):
            qs = qs.filter(employee__user=request.user)
        return Response(LeaveRequestSerializer(qs, many=True).data)

    def post(self, request):
        serializer = LeaveRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class LeaveApproveRejectView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR']

    def patch(self, request, pk):
        leave = get_object_or_404(LeaveRequest, pk=pk)
        new_status = request.data.get('status')
        if new_status not in (LeaveRequest.LeaveStatus.APPROVED, LeaveRequest.LeaveStatus.REJECTED):
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        leave.status = new_status
        leave.approved_by = getattr(request.user, 'employee_profile', None)
        leave.save(update_fields=['status', 'approved_by'])
        return Response(LeaveRequestSerializer(leave).data)


class PayrollListGenerateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'HR', 'Accountant']

    def get(self, request):
        payrolls = Payroll.objects.select_related('employee').order_by('-year', '-month')
        return Response(PayrollSerializer(payrolls, many=True).data)

    def post(self, request):
        month = int(request.data.get('month', timezone.now().month))
        year = int(request.data.get('year', timezone.now().year))
        created = generate_monthly_payroll_service(month=month, year=year)
        return Response(PayrollSerializer(created, many=True).data, status=status.HTTP_201_CREATED)


class PayrollMarkPaidView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant']

    def post(self, request, pk):
        payroll = get_object_or_404(Payroll, pk=pk)
        payroll.status = Payroll.PayrollStatus.PAID
        payroll.paid_at = timezone.now()
        payroll.save(update_fields=['status', 'paid_at'])
        return Response(PayrollSerializer(payroll).data)
