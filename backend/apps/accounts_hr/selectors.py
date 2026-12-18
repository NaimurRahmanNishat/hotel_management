from .models import Department, EmployeeProfile


def list_departments_selector():
    return Department.objects.all().order_by('name')


def list_employees_selector():
    return (
        EmployeeProfile.objects
        .select_related('user', 'department')
        .order_by('employee_code')
    )