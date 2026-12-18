# backend/apps/pms_rooms/urls.py
from django.urls import path
from .views import (
    AmenityListCreateView,
    PublicRoomCatalogView,
    PublicRoomTypeDetailView,
    RatePlanListCreateView,
    RoomImageUploadView,
    RoomRackListCreateView,
    RoomStatusUpdateView,
    RoomTypeDetailView,
    RoomTypeListCreateView,
)

urlpatterns = [
    # Public Website API
    path('public/catalog/', PublicRoomCatalogView.as_view(), name='public-room-catalog'),
    path('public/catalog/<int:pk>/', PublicRoomTypeDetailView.as_view(), name='public-room-detail'),

    # Admin Setup API
    path('types/', RoomTypeListCreateView.as_view(), name='room-types'),
    path('types/<int:pk>/', RoomTypeDetailView.as_view(), name='room-type-detail'),
    path('types/<int:pk>/images/', RoomImageUploadView.as_view(), name='room-type-image-upload'),
    path('amenities/', AmenityListCreateView.as_view(), name='amenities'),
    path('rate-plans/', RatePlanListCreateView.as_view(), name='rate-plans'),

    # Room Rack and Status (FrontDesk + HK + Admin)
    path('rack/', RoomRackListCreateView.as_view(), name='room-rack'),
    path('<int:pk>/status/', RoomStatusUpdateView.as_view(), name='room-status-update'),
]
