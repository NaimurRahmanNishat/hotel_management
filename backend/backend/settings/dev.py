from .base import *  # noqa: F403, F401

DEBUG = True

ALLOWED_HOSTS = ['localhost', '127.0.0.1', 'backend1', 'backend2', 'backend3']

CORS_ALLOWED_ORIGINS = [
    'http://localhost',
    'http://localhost:3000',
]
CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = [
    'http://localhost',
    'http://localhost:3000',
]

# লোকাল HTTP-তে যেন কুকি কাজ করে
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
JWT_COOKIE_SECURE = False
JWT_COOKIE_SAMESITE = 'Lax'

# ডেভেলপমেন্টে ইমেইল টার্মিনালে প্রিন্ট হবে
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'