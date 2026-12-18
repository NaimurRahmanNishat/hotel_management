# backend/apps/core/throttles.py
from rest_framework.throttling import AnonRateThrottle

class LoginRateThrottle(AnonRateThrottle):
    scope = 'login'


class TwoFARateThrottle(AnonRateThrottle):
    scope = 'two_fa'


class PublicBookingRateThrottle(AnonRateThrottle):
    scope = 'public_booking'