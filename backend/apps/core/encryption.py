# backend/apps/core/encryption.py
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import models


def _get_fernet() -> Fernet:
    key = getattr(settings, 'FIELD_ENCRYPTION_KEY', None)
    if not key:
        raise ImproperlyConfigured('FIELD_ENCRYPTION_KEY is not configured.')
    return Fernet(key.encode() if isinstance(key, str) else key)


class EncryptedTextField(models.TextField):
    """ডাটাবেসে সেভ করার সময় অটো-এনক্রিপ্ট এবং পড়ার সময় অটো-ডিক্রিপ্ট করে।"""

    def get_prep_value(self, value):
        if value is None or value == '':
            return value
        value_str = str(value)
        token = _get_fernet().encrypt(value_str.encode('utf-8'))
        return token.decode('utf-8')

    def from_db_value(self, value, expression, connection):
        if value is None or value == '':
            return value
        try:
            decrypted = _get_fernet().decrypt(value.encode('utf-8'))
            return decrypted.decode('utf-8')
        except InvalidToken:
            return '[DECRYPTION_ERROR]'
