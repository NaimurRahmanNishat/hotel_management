# backend/apps/core/authentication.py
from django.conf import settings
from rest_framework import exceptions
from rest_framework.authentication import CSRFCheck
from rest_framework_simplejwt.authentication import JWTAuthentication


def enforce_csrf(request):
    """Cookie-ভিত্তিক JWT-কে CSRF অ্যাটাক থেকে সুরক্ষিত রাখে।"""
    check = CSRFCheck(lambda req: None)
    check.process_request(request)
    reason = check.process_view(request, None, (), {})
    if reason:
        raise exceptions.PermissionDenied(f'CSRF Failed: {reason}')


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.ACCESS_TOKEN_COOKIE)
        if not raw_token:
            return None

        validated_token = self.get_validated_token(raw_token)
        user = self.get_user(validated_token)

        if not user.is_active:
            raise exceptions.AuthenticationFailed('User account is disabled.')

        # GET/HEAD/OPTIONS বাদে সব মিউটেশন রিকোয়েস্টে CSRF টোকেন বাধ্যতামূলক
        if request.method not in ('GET', 'HEAD', 'OPTIONS', 'TRACE'):
            enforce_csrf(request)

        return (user, validated_token)
