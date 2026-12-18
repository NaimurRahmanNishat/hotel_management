# backend/apps/bookings/selectors.py
from datetime import date
from django.db.models import Q
from apps.pms_rooms.models import Room
from .models import Booking, Guest, GuestRequest


def find_available_rooms_selector(*, check_in: date, check_out: date, room_type_id: int | None = None):
    # যেসব রুমে ওই তারিখের ভেতর active বুকিং ওভারল্যাপ করছে, সেগুলো বাদ দেওয়া
    overlapping_room_ids = (
        Room.objects.filter(
            booking_rooms__is_active=True,
            booking_rooms__check_in_date__lt=check_out,
            booking_rooms__check_out_date__gt=check_in,
        ).values_list('id', flat=True)
    )

    qs = (
        Room.objects
        .select_related('room_type')
        .filter(is_active=True)
        .exclude(fo_status=Room.FOStatus.OOO)
        .exclude(id__in=overlapping_room_ids)
    )
    if room_type_id:
        qs = qs.filter(room_type_id=room_type_id)
    return qs.order_by('floor', 'room_number')


def list_guests_selector(search: str | None = None):
    qs = Guest.objects.all().order_by('-created_at')
    if search:
        qs = qs.filter(
            Q(full_name__icontains=search)
            | Q(phone__icontains=search)
            | Q(email__icontains=search)
        )
    return qs


def list_bookings_selector(*, user, status_filter: str | None = None, search: str | None = None):
    qs = (
        Booking.objects
        .select_related('guest', 'promo_code', 'folio')
        .prefetch_related('booking_rooms__room__room_type', 'booking_rooms__rate_plan', 'booking_rooms__staying_guests')
        .order_by('-created_at')
    )
    # IDOR প্রোটেকশন: গেস্ট শুধু তার নিজের বুকিংই দেখতে পারবে
    if user.user_type == 'GUEST':
        qs = qs.filter(guest__user=user)
    if status_filter:
        qs = qs.filter(status=status_filter)
    if search:
        qs = qs.filter(
            Q(booking_ref__icontains=search)
            | Q(guest__full_name__icontains=search)
            | Q(guest__phone__icontains=search)
        )
    return qs


def list_guest_requests_selector(user, status_filter: str | None = None):
    qs = GuestRequest.objects.select_related('booking', 'handled_by').order_by('-id')
    if user.user_type == 'GUEST':
        qs = qs.filter(booking__guest__user=user)
    if status_filter:
        qs = qs.filter(status=status_filter)
    return qs
