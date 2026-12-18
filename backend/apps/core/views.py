# backend/apps/core/views.py
from django.core.cache import cache
from django.db import connection
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1;')
            cache.set('healthcheck_ping', 'ok', timeout=10)
            if cache.get('healthcheck_ping') != 'ok':
                raise RuntimeError('Redis check failed')
            return Response({'status': 'healthy'}, status=status.HTTP_200_OK)
        except Exception:
            return Response(
                {'status': 'unhealthy'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
