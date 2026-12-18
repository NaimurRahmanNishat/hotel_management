# backend/apps/accounts_hr/urls_hr.py
from django.urls import path
from .views import (
    AttendanceListCreateView,
    DepartmentListCreateView,
    LeaveApproveRejectView,
    LeaveRequestListCreateView,
    PayrollListGenerateView,
    PayrollMarkPaidView,
    RosterListCreateView,
    ShiftListCreateView,
    StaffEmployeeListCreateView,
)

urlpatterns = [
    path('departments/', DepartmentListCreateView.as_view(), name='hr-departments'),
    path('employees/', StaffEmployeeListCreateView.as_view(), name='hr-employees'),
    path('shifts/', ShiftListCreateView.as_view(), name='hr-shifts'),
    path('rosters/', RosterListCreateView.as_view(), name='hr-rosters'),
    path('attendances/', AttendanceListCreateView.as_view(), name='hr-attendances'),
    path('leaves/', LeaveRequestListCreateView.as_view(), name='hr-leaves'),
    path('leaves/<uuid:pk>/action/', LeaveApproveRejectView.as_view(), name='hr-leave-action'),
    path('payrolls/', PayrollListGenerateView.as_view(), name='hr-payrolls'),
    path('payrolls/<uuid:pk>/pay/', PayrollMarkPaidView.as_view(), name='hr-payroll-pay'),
]
