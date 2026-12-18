# backend/backend/urls.py
from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from django.conf.urls.static import static

urlpatterns = [  
    path(settings.ADMIN_URL, admin.site.urls),

    # API Version 1
    path('api/v1/', include([
        path('health/', include('apps.core.urls')),
        path('auth/', include('apps.accounts_hr.urls_auth')),
        path('hr/', include('apps.accounts_hr.urls_hr')),
        path('rooms/', include('apps.pms_rooms.urls')),
        path('bookings/', include('apps.bookings.urls')),
        path('pos-finance/', include('apps.pos_finance.urls')),
        path('operations/', include('apps.operations.urls')),
    ])),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
