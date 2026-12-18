# backend/apps/accounts_hr/services.py
import logging
import secrets
import pyotp
from django.conf import settings
from django.contrib.auth import authenticate
from django.core.cache import cache
from django.utils import timezone
from rest_framework import exceptions
from rest_framework_simplejwt.tokens import RefreshToken
from django.db import transaction
from .models import Department, EmployeeProfile, User
from decimal import Decimal
from django.db.models import Sum
from apps.pos_finance.models import FolioItem
from .models import Attendance, EmployeeProfile, Payroll



logger = logging.getLogger('django.security')

TWO_FA_COOKIE = '2fa_pending_token'


def generate_tokens_for_user(user, is_2fa_verified: bool = True):
    refresh = RefreshToken.for_user(user)
    refresh['user_id'] = str(user.id)
    refresh['user_type'] = user.user_type
    refresh['role'] = user.role
    refresh['is_2fa_verified'] = is_2fa_verified
    return str(refresh.access_token), str(refresh)


def set_auth_cookies(response, access_token: str, refresh_token: str):
    is_secure = getattr(settings, 'JWT_COOKIE_SECURE', not settings.DEBUG)
    samesite = getattr(settings, 'JWT_COOKIE_SAMESITE', 'Lax')

    response.set_cookie(
        key=settings.ACCESS_TOKEN_COOKIE,
        value=access_token,
        max_age=int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds()),
        httponly=True,
        secure=is_secure,
        samesite=samesite,
        path='/',
    )
    response.set_cookie(
        key=settings.REFRESH_TOKEN_COOKIE,
        value=refresh_token,
        max_age=int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds()),
        httponly=True,
        secure=is_secure,
        samesite=samesite,
        path='/',
    )
    response.set_cookie(
        key='has_auth_session',
        value='1',
        max_age=int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds()),
        httponly=False,
        secure=is_secure,
        samesite=samesite,
        path='/',
    )


def clear_auth_cookies(response):
    response.delete_cookie(settings.ACCESS_TOKEN_COOKIE, path='/')
    response.delete_cookie(settings.REFRESH_TOKEN_COOKIE, path='/')
    response.delete_cookie(TWO_FA_COOKIE, path='/')
    response.delete_cookie('has_auth_session', path='/')


@transaction.atomic
def register_guest_service(email: str, password: str) -> User:
    user = User.objects.create_user(
        email=email,
        password=password,
        user_type=User.UserType.GUEST,
        role=User.Role.GUEST,
        is_staff=False,
        is_superuser=False,
        is_active=True,
    )
    return user


def authenticate_user_service(request, email: str, password: str):
    client_ip = getattr(request, 'client_ip', request.META.get('REMOTE_ADDR', 'unknown'))
    lock_key = f'login_fail:{email.lower()}:{client_ip}'
    if cache.get(lock_key, 0) >= 5:
        raise exceptions.Throttled(detail='Too many failed login attempts. Try again in 15 minutes.')

    user = authenticate(request=request, email=email.lower(), password=password)
    if not user:
        attempts = cache.get(lock_key, 0) + 1
        cache.set(lock_key, attempts, timeout=900)
        logger.warning(f'LOGIN_FAIL email={email} ip={client_ip}')
        raise exceptions.AuthenticationFailed('Invalid email or password.')

    if not user.is_active:
        raise exceptions.AuthenticationFailed('Account is inactive. Contact HR/Admin.')

    # সফল লগইন হলে ফেইল কাউন্ট রিসেট
    cache.delete(lock_key)

    # ২এফএ চালু থাকলে সরাসরি JWT না দিয়ে টেম্পোরারি চ্যালেঞ্জ টোকেন Redis-এ রাখুন
    if user.is_2fa_enabled:
        challenge_token = secrets.token_urlsafe(32)
        cache.set(f'2fa_challenge:{challenge_token}', str(user.id), timeout=300)  # ৫ মিনিট মেয়াদ
        return {'user': user, 'requires_2fa': True, 'challenge_token': challenge_token}

    user.last_login = timezone.now()
    user.save(update_fields=['last_login'])
    logger.info(f'LOGIN_SUCCESS user_id={user.id} ip={client_ip}')
    return {'user': user, 'requires_2fa': False, 'challenge_token': None}


def verify_2fa_service(request, challenge_token: str, code: str):
    from .models import User

    if not challenge_token:
        raise exceptions.AuthenticationFailed('2FA session expired. Please login again.')

    user_id = cache.get(f'2fa_challenge:{challenge_token}')
    if not user_id:
        raise exceptions.AuthenticationFailed('2FA challenge expired or invalid.')

    attempt_key = f'2fa_attempts:{user_id}'
    if cache.get(attempt_key, 0) >= 5:
        raise exceptions.Throttled(detail='Too many invalid 2FA attempts. Locked for 15 minutes.')

    user = User.objects.filter(id=user_id, is_active=True).first()
    if not user or not user.totp_secret_encrypted:
        raise exceptions.AuthenticationFailed('2FA is not properly configured.')

    totp = pyotp.TOTP(user.totp_secret_encrypted)
    if not totp.verify(code, valid_window=1):
        cache.set(attempt_key, cache.get(attempt_key, 0) + 1, timeout=900)
        raise exceptions.AuthenticationFailed('Invalid 2FA verification code.')

    # ভেরিফাই সফল
    cache.delete(f'2fa_challenge:{challenge_token}')
    cache.delete(attempt_key)
    user.last_login = timezone.now()
    user.save(update_fields=['last_login'])
    return user


@transaction.atomic
def create_staff_employee_service(*, created_by: User, data: dict) -> EmployeeProfile:
    user = User.objects.create_user(
        email=data['email'],
        password=data['password'],
        user_type=User.UserType.STAFF,
        role=data['role'],
        is_staff=data['role'] in (User.Role.ADMIN, User.Role.GM),
        is_superuser=False,
        is_active=True,
    )

    department = Department.objects.get(id=data['department_id'])
    profile = EmployeeProfile.objects.create(
        user=user,
        department=department,
        employee_code=data['employee_code'],
        designation=data['designation'],
        base_salary=data['base_salary'],
        joining_date=data['joining_date'],
        nid_encrypted=data.get('nid', ''),
        bank_account_encrypted=data.get('bank_account', ''),
    )
    logger.info(
        f"STAFF_CREATED target_user={user.id} role={user.role} created_by={created_by.id}"
    )
    return profile


@transaction.atomic
def generate_monthly_payroll_service(*, month: int, year: int) -> list[Payroll]:
    active_employees = list(
        EmployeeProfile.objects.filter(employment_status=EmployeeProfile.EmploymentStatus.ACTIVE)
    )
    if not active_employees:
        raise exceptions.ValidationError('No active employees found.')

    # ওই মাসে কালেক্ট হওয়া মোট Service Charge (FolioItem থেকে)
    total_sc = (
        FolioItem.objects.filter(
            is_voided=False,
            posted_at__month=month,
            posted_at__year=year,
        ).aggregate(total=Sum('service_charge'))['total']
        or Decimal('0.00')
    )
    sc_per_employee = (total_sc / Decimal(len(active_employees))).quantize(Decimal('0.01'))

    created_payrolls = []
    for emp in active_employees:
        if Payroll.objects.filter(employee=emp, month=month, year=year).exists():
            continue

        ot_hours = (
            Attendance.objects.filter(employee=emp, date__month=month, date__year=year)
            .aggregate(total=Sum('overtime_hours'))['total']
            or Decimal('0.00')
        )
        hourly_rate = (emp.base_salary / Decimal('208')).quantize(Decimal('0.01'))
        overtime_pay = (ot_hours * hourly_rate * Decimal('1.5')).quantize(Decimal('0.01'))
        net_salary = emp.base_salary + sc_per_employee + overtime_pay

        payroll = Payroll.objects.create(
            employee=emp,
            month=month,
            year=year,
            base_pay=emp.base_pay if hasattr(emp, 'base_pay') else emp.base_salary,
            service_charge_share=sc_per_employee,
            overtime_pay=overtime_pay,
            deductions=Decimal('0.00'),
            net_salary=net_salary,
            status=Payroll.PayrollStatus.DRAFT,
        )
        created_payrolls.append(payroll)

    return created_payrolls

