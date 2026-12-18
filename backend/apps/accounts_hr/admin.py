# backend/apps/accounts_hr/admin.py
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import Department, EmployeeProfile, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ['email']
    list_display = ['email', 'user_type', 'role', 'is_2fa_enabled', 'is_active', 'last_login']
    list_filter = ['user_type', 'role', 'is_2fa_enabled', 'is_active']
    search_fields = ['email']

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Role & Security', {'fields': ('user_type', 'role', 'is_2fa_enabled')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important Dates', {'fields': ('last_login',)}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'user_type', 'role', 'password1', 'password2'),
        }),
    )


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'head_of_dept']
    search_fields = ['name']


@admin.register(EmployeeProfile)
class EmployeeProfileAdmin(admin.ModelAdmin):
    list_display = ['employee_code', 'user', 'department', 'designation', 'employment_status']
    list_filter = ['department', 'employment_status']
    search_fields = ['employee_code', 'user__email']
