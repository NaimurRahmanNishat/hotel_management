# backend/apps/core/validators.py
import os
import re
from django.core.exceptions import ValidationError

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

# ম্যাজিক বাইটস চেক (ফেক .exe রিনেম করে .jpg বানানো আটকাতে)
IMAGE_SIGNATURES = (
    b'\xff\xd8\xff',      # JPEG
    b'\x89PNG\r\n\x1a\n', # PNG
    b'RIFF',              # WEBP (RIFF....WEBP)
)


def validate_safe_image(file_obj):
    if file_obj.size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError('Image size must not exceed 5 MB.')

    ext = os.path.splitext(file_obj.name)[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError('Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP.')

    header = file_obj.read(16)
    file_obj.seek(0)
    if not header.startswith(IMAGE_SIGNATURES):
        raise ValidationError('Invalid or corrupted image file signature.')


def validate_phone_number(value: str):
    if not re.match(r'^\+?[1-9]\d{7,14}$', value):
        raise ValidationError('Enter a valid international phone number (e.g. +88017XXXXXXXX).')
    