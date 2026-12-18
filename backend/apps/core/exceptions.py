# backend/apps/core/exceptions.py
import logging
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger('django.request')


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        return Response(
            {
                'error': True,
                'status_code': response.status_code,
                'detail': response.data,
            },
            status=response.status_code,
        )

    # আনহ্যান্ডেলড ৫০০ এরর লগ করা, কিন্তু প্রোডাকশনে বিস্তারিত হাইড রাখা
    logger.exception('Unhandled server exception', exc_info=exc)
    detail = str(exc) if settings.DEBUG else 'An unexpected internal server error occurred.'

    return Response(
        {
            'error': True,
            'status_code': status.HTTP_500_INTERNAL_SERVER_ERROR,
            'detail': detail,
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
