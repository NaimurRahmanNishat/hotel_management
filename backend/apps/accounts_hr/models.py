# backend/apps/accounts_hr/views.py
import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from apps.core.encryption import EncryptedTextField


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email address is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('user_type', 'STAFF')
        extra_fields.setdefault('role', 'Admin')
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    class UserType(models.TextChoices):
        GUEST = 'GUEST', 'Guest'
        STAFF = 'STAFF', 'Staff'

    class Role(models.TextChoices):
        ADMIN = 'Admin', 'Admin'
        GM = 'GM', 'General Manager'
        FRONT_DESK = 'FrontDesk', 'Front Desk'
        HK = 'HK', 'Housekeeping'
        CHEF = 'Chef', 'Chef'
        HR = 'HR', 'HR'
        ACCOUNTANT = 'Accountant', 'Accountant'
        GUEST = 'Guest', 'Guest'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    user_type = models.CharField(max_length=10, choices=UserType.choices, default=UserType.GUEST)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.GUEST)

    is_2fa_enabled = models.BooleanField(default=False)
    totp_secret_encrypted = EncryptedTextField(blank=True, null=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    class Meta:
        db_table = 'users'

    def __str__(self):
        return f'{self.email} ({self.role})'


class Department(models.Model):
    name = models.CharField(max_length=100, unique=True)
    head_of_dept = models.ForeignKey(
        'EmployeeProfile',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='headed_departments',
    )

    class Meta:
        db_table = 'departments'

    def __str__(self):
        return self.name


class EmployeeProfile(models.Model):
    class EmploymentStatus(models.TextChoices):
        ACTIVE = 'Active', 'Active'
        ON_LEAVE = 'On_Leave', 'On Leave'
        RESIGNED = 'Resigned', 'Resigned'
        TERMINATED = 'Terminated', 'Terminated'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.PROTECT, related_name='employee_profile')
    department = models.ForeignKey(Department, on_delete=models.PROTECT, related_name='employees')
    employee_code = models.CharField(max_length=30, unique=True)
    designation = models.CharField(max_length=100)
    base_salary = models.DecimalField(max_digits=12, decimal_places=2)
    bank_account_encrypted = EncryptedTextField(blank=True, null=True)
    nid_encrypted = EncryptedTextField(blank=True, null=True)
    joining_date = models.DateField()
    employment_status = models.CharField(
        max_length=20,
        choices=EmploymentStatus.choices,
        default=EmploymentStatus.ACTIVE,
    )

    class Meta:
        db_table = 'employee_profiles'

    def __str__(self):
        return f'{self.employee_code} - {self.user.email}'


class Shift(models.Model):
    name = models.CharField(max_length=50, unique=True)  # Morning, Evening, Night
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        db_table = 'shifts'

    def __str__(self):
        return f'{self.name} ({self.start_time} - {self.end_time})'


class Roster(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.CASCADE, related_name='rosters')
    shift = models.ForeignKey(Shift, on_delete=models.PROTECT, related_name='rosters')
    work_date = models.DateField(db_index=True)
    is_off_day = models.BooleanField(default=False)

    class Meta:
        db_table = 'rosters'
        constraints = [
            models.UniqueConstraint(fields=['employee', 'work_date'], name='unique_employee_roster_date'),
        ]


class Attendance(models.Model):
    class AttendanceStatus(models.TextChoices):
        PRESENT = 'Present', 'Present'
        LATE = 'Late', 'Late'
        HALF_DAY = 'Half_Day', 'Half Day'
        ABSENT = 'Absent', 'Absent'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.PROTECT, related_name='attendances')
    date = models.DateField(db_index=True)
    check_in = models.DateTimeField(null=True, blank=True)
    check_out = models.DateTimeField(null=True, blank=True)
    biometric_device_ref = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=AttendanceStatus.choices, default=AttendanceStatus.PRESENT)
    overtime_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    class Meta:
        db_table = 'attendances'
        constraints = [
            models.UniqueConstraint(fields=['employee', 'date'], name='unique_employee_attendance_date'),
        ]


class LeaveRequest(models.Model):
    class LeaveType(models.TextChoices):
        ANNUAL = 'Annual', 'Annual'
        SICK = 'Sick', 'Sick'
        CASUAL = 'Casual', 'Casual'
        UNPAID = 'Unpaid', 'Unpaid'

    class LeaveStatus(models.TextChoices):
        PENDING = 'Pending', 'Pending'
        APPROVED = 'Approved', 'Approved'
        REJECTED = 'Rejected', 'Rejected'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.PROTECT, related_name='leave_requests')
    leave_type = models.CharField(max_length=20, choices=LeaveType.choices)
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=LeaveStatus.choices, default=LeaveStatus.PENDING)
    approved_by = models.ForeignKey(
        EmployeeProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_leaves'
    )

    class Meta:
        db_table = 'leave_requests'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(end_date__gte=models.F('start_date')),
                name='leave_end_gte_start',
            ),
        ]


class Payroll(models.Model):
    class PayrollStatus(models.TextChoices):
        DRAFT = 'Draft', 'Draft'
        APPROVED = 'Approved', 'Approved'
        PAID = 'Paid', 'Paid'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(EmployeeProfile, on_delete=models.PROTECT, related_name='payrolls')
    month = models.PositiveSmallIntegerField()
    year = models.PositiveSmallIntegerField()
    base_pay = models.DecimalField(max_digits=12, decimal_places=2)
    service_charge_share = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    overtime_pay = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    deductions = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    net_salary = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=PayrollStatus.choices, default=PayrollStatus.DRAFT)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'payrolls'
        constraints = [
            models.UniqueConstraint(fields=['employee', 'month', 'year'], name='unique_employee_payroll_month_year'),
            models.CheckConstraint(condition=models.Q(month__gte=1, month__lte=12), name='valid_payroll_month'),
        ]
