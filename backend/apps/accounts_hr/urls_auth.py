# backend/apps/accounts_hr/urls_auth.py
from django.urls import path
from .views import (
    Enable2FAView,
    LoginView,
    LogoutView,
    MeView,
    RefreshTokenView,
    RegisterView,
    Setup2FAView,
    Verify2FAView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('2fa/verify/', Verify2FAView.as_view(), name='auth-2fa-verify'),
    path('2fa/setup/', Setup2FAView.as_view(), name='auth-2fa-setup'),
    path('2fa/enable/', Enable2FAView.as_view(), name='auth-2fa-enable'),
    path('refresh/', RefreshTokenView.as_view(), name='auth-refresh'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
]
