# backend/apps/core/permissions.py
from rest_framework.permissions import BasePermission


class IsStaffUser(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.user_type == 'STAFF'
        )


class IsGuestUser(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.user_type == 'GUEST'
        )


class HasStaffRole(BasePermission):
    """
    ভিউতে allowed_roles = ['Admin', 'GM', 'Accountant'] সেট করে ব্যবহার করবেন।
    """
    def has_permission(self, request, view):
        allowed_roles = getattr(view, 'allowed_roles', [])
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.user_type == 'STAFF'
            and request.user.role in allowed_roles
        )
