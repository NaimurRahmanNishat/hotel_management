# backend/apps/core/authentication.py
from rest_framework import serializers
from .models import Department, EmployeeProfile, User
from django.contrib.auth.password_validation import validate_password
from .models import Attendance, LeaveRequest, Payroll, Roster, Shift


class GuestRegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        # minimum password length 8 charecters, common password, numeric password, etc. validation
        validate_password(attrs['password'])  
        return attrs


class AuthUserSerializer(serializers.ModelSerializer):
    department_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'user_type',
            'role',
            'is_2fa_enabled',
            'is_active',
            'department_name',
        ]

    def get_department_name(self, obj):
        profile = getattr(obj, 'employee_profile', None)
        return profile.department.name if profile and profile.department else None


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class Verify2FASerializer(serializers.Serializer):
    code = serializers.RegexField(regex=r'^\d{6}$', error_messages={'invalid': '6-digit OTP code required.'})


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['id', 'name', 'head_of_dept']


class CreateStaffEmployeeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    role = serializers.ChoiceField(
        choices=[c for c in User.Role.choices if c[0] != User.Role.GUEST]
    )
    department_id = serializers.IntegerField()
    employee_code = serializers.CharField(max_length=30)
    designation = serializers.CharField(max_length=100)
    base_salary = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0)
    joining_date = serializers.DateField()
    nid = serializers.CharField(write_only=True, required=False, allow_blank=True)
    bank_account = serializers.CharField(write_only=True, required=False, allow_blank=True)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('User with this email already exists.')
        return normalized

    def validate_employee_code(self, value):
        if EmployeeProfile.objects.filter(employee_code=value.strip()).exists():
            raise serializers.ValidationError('Employee code already exists.')
        return value.strip()

    def validate_department_id(self, value):
        if not Department.objects.filter(id=value).exists():
            raise serializers.ValidationError('Department not found.')
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate(self, attrs):
        # Privilege Escalation 
        request_user = self.context['request'].user
        target_role = attrs['role']
        if target_role in (User.Role.ADMIN, User.Role.GM) and request_user.role != User.Role.ADMIN:
            raise serializers.ValidationError(
                {'role': 'Only Admin can create Admin or GM accounts.'}
            )
        return attrs


class EmployeeProfileListSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    masked_nid = serializers.SerializerMethodField()

    class Meta:
        model = EmployeeProfile
        fields = [
            'id',
            'employee_code',
            'email',
            'role',
            'department_name',
            'designation',
            'joining_date',
            'employment_status',
            'is_active',
            'masked_nid',
        ]

    def get_masked_nid(self, obj):
        # encrypted NID show last 4 digits only, rest should be masked
        if not obj.nid_encrypted or len(obj.nid_encrypted) < 4:
            return None
        return f"****{obj.nid_encrypted[-4:]}"


class ShiftSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shift
        fields = '__all__'


class RosterSerializer(serializers.ModelSerializer):
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    shift_name = serializers.CharField(source='shift.name', read_only=True)

    class Meta:
        model = Roster
        fields = ['id', 'employee', 'employee_code', 'shift', 'shift_name', 'work_date', 'is_off_day']


class AttendanceSerializer(serializers.ModelSerializer):
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)

    class Meta:
        model = Attendance
        fields = [
            'id',
            'employee',
            'employee_code',
            'date',
            'check_in',
            'check_out',
            'biometric_device_ref',
            'status',
            'overtime_hours',
        ]


class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    approved_by_code = serializers.CharField(source='approved_by.employee_code', read_only=True, allow_null=True)

    class Meta:
        model = LeaveRequest
        fields = [
            'id',
            'employee',
            'employee_code',
            'leave_type',
            'start_date',
            'end_date',
            'reason',
            'status',
            'approved_by_code',
        ]
        read_only_fields = ['id', 'status', 'approved_by_code']


class PayrollSerializer(serializers.ModelSerializer):
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    designation = serializers.CharField(source='employee.designation', read_only=True)

    class Meta:
        model = Payroll
        fields = [
            'id',
            'employee',
            'employee_code',
            'designation',
            'month',
            'year',
            'base_pay',
            'service_charge_share',
            'overtime_pay',
            'deductions',
            'net_salary',
            'status',
            'paid_at',
        ]
