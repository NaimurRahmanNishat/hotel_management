# backend/apps/bookings/urls.py
from django.urls import path
from .views import (
    BookingCancelView,
    BookingCheckInView,
    BookingCheckOutView,
    BookingConfirmView,
    BookingDetailView,
    BookingListCreateView,
    GuestListCreateView,
    GuestRequestListCreateView,
    GuestRequestUpdateStatusView,
    GuestRevealPIIView,
    PromoCodeListCreateView,
    RoomAvailabilityView,
    StayingGuestCreateView,
)

urlpatterns = [
    path('availability/', RoomAvailabilityView.as_view(), name='room-availability'),
    path('guests/', GuestListCreateView.as_view(), name='guests-list-create'),
    path('guests/<uuid:pk>/reveal-pii/', GuestRevealPIIView.as_view(), name='guest-reveal-pii'),
    path('promos/', PromoCodeListCreateView.as_view(), name='promo-codes'),
    path('requests/', GuestRequestListCreateView.as_view(), name='guest-requests'),
    path('requests/<uuid:pk>/status/', GuestRequestUpdateStatusView.as_view(), name='guest-request-status'),
    path('rooms/<uuid:booking_room_id>/staying-guests/', StayingGuestCreateView.as_view(), name='staying-guests'),

    path('', BookingListCreateView.as_view(), name='bookings-list-create'),
    path('<uuid:pk>/', BookingDetailView.as_view(), name='booking-detail'),
    path('<uuid:pk>/check-in/', BookingCheckInView.as_view(), name='booking-check-in'),
    path('<uuid:pk>/check-out/', BookingCheckOutView.as_view(), name='booking-check-out'),
    path('<uuid:pk>/cancel/', BookingCancelView.as_view(), name='booking-cancel'),
    path('<uuid:pk>/confirm/', BookingConfirmView.as_view(), name='booking-confirm'),
]
