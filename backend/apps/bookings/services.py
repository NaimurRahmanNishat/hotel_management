# backend/apps/bookings/services.py
import uuid
from datetime import date
from decimal import Decimal
from django.db import IntegrityError, transaction
from django.db.models import F
from django.utils import timezone
from rest_framework import exceptions

from apps.operations.models import AuditLog, HousekeepingTask
from apps.pms_rooms.models import RatePlan, Room
from apps.pms_rooms.services import invalidate_room_catalog_cache
from apps.pos_finance.models import Folio
from .models import Booking, BookingRoom, Guest, PromoCode, StayingGuest


def write_audit_log(*, request, action: str, table_name: str, record_id: str, data: dict | None = None):
    client_ip = getattr(request, 'client_ip', request.META.get('REMOTE_ADDR'))
    user_agent = (request.META.get('HTTP_USER_AGENT') or '')[:490]
    AuditLog.objects.create(
        user=request.user if request.user.is_authenticated else None,
        action=action,
        table_name=table_name,
        record_id=str(record_id),
        old_and_new_data=data or {},
        ip_address=client_ip,
        user_agent=user_agent,
    )


def _resolve_guest_for_booking(*, user, data: dict) -> Guest:
    if user.user_type == 'GUEST':
        guest = Guest.objects.filter(user=user).first()
        if not guest:
            guest = Guest.objects.create(
                user=user,
                full_name=data.get('guest_full_name') or user.email.split('@')[0],
                phone=data.get('guest_phone') or '+8801000000000',
                email=user.email,
            )
        return guest

    # Staff Walk-in / OTA / Corporate বুকিং
    if data.get('guest_id'):
        guest = Guest.objects.filter(id=data['guest_id']).first()
        if not guest:
            raise exceptions.NotFound('Guest profile not found.')
        return guest

    if not data.get('guest_full_name') or not data.get('guest_phone'):
        raise exceptions.ValidationError('Provide guest_id or guest_full_name and guest_phone.')

    return Guest.objects.create(
        full_name=data['guest_full_name'],
        phone=data['guest_phone'],
        email=data.get('guest_email') or None,
    )


@transaction.atomic
def create_booking_service(*, request, data: dict) -> Booking:
    user = request.user
    guest = _resolve_guest_for_booking(user=user, data=data)

    if guest.is_blacklisted:
        raise exceptions.PermissionDenied('This guest is blacklisted and cannot make reservations.')

    check_in = data['check_in_date']
    check_out = data['check_out_date']

    # ১. রুম লক করা (select_for_update) যাতে একই সাথে ২টি রিকোয়েস্ট একই রুম না পায়
    overlapping_ids = BookingRoom.objects.filter(
        is_active=True,
        check_in_date__lt=check_out,
        check_out_date__gt=check_in,
    ).values_list('room_id', flat=True)

    if data.get('room_id'):
        room = (
            Room.objects.select_for_update()
            .select_related('room_type')
            .filter(id=data['room_id'], is_active=True)
            .exclude(fo_status=Room.FOStatus.OOO)
            .first()
        )
        if not room or room.id in overlapping_ids:
            raise exceptions.ValidationError('Selected room is not available for these dates.')
    else:
        room = (
            Room.objects.select_for_update()
            .select_related('room_type')
            .filter(room_type_id=data['room_type_id'], is_active=True)
            .exclude(fo_status=Room.FOStatus.OOO)
            .exclude(id__in=overlapping_ids)
            .order_by('room_number')
            .first()
        )
        if not room:
            raise exceptions.ValidationError('No rooms available for the selected room type and dates.')

    # ২. রেট প্ল্যান যাচাই
    rate_plan = RatePlan.objects.filter(id=data['rate_plan_id'], room_type=room.room_type).first()
    if not rate_plan:
        raise exceptions.ValidationError('Invalid rate plan for the selected room type.')

    nights = (check_out - check_in).days
    total_estimated = rate_plan.rate_amount * Decimal(nights)

    # ৩. প্রোমো কোড Atomic চেক ও আপডেট
    promo_obj = None
    raw_promo = (data.get('promo_code') or '').strip()
    if raw_promo:
        today = date.today()
        promo_obj = PromoCode.objects.select_for_update().filter(code__iexact=raw_promo, is_active=True).first()
        if not promo_obj or not (promo_obj.valid_from <= today <= promo_obj.valid_to):
            raise exceptions.ValidationError({'promo_code': 'Promo code is invalid or expired.'})
        if promo_obj.used_count >= promo_obj.max_uses:
            raise exceptions.ValidationError({'promo_code': 'Promo code usage limit exceeded.'})

        if promo_obj.discount_type == PromoCode.DiscountType.PERCENTAGE:
            discount = (total_estimated * promo_obj.discount_value) / Decimal('100')
        else:
            discount = promo_obj.discount_value
        total_estimated = max(Decimal('0.00'), total_estimated - discount)
        PromoCode.objects.filter(id=promo_obj.id).update(used_count=F('used_count') + 1)

    source = Booking.Source.WEBSITE if user.user_type == 'GUEST' else data['source']
    initial_status = Booking.Status.PENDING if user.user_type == 'GUEST' else Booking.Status.CONFIRMED
    booking_ref = f"GH-{timezone.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

    booking = Booking.objects.create(
        booking_ref=booking_ref,
        guest=guest,
        promo_code=promo_obj,
        source=source,
        status=initial_status,
        total_estimated=total_estimated,
        created_by=user,
    )

    try:
        BookingRoom.objects.create(
            booking=booking,
            room=room,
            rate_plan=rate_plan,
            check_in_date=check_in,
            check_out_date=check_out,
            nightly_rate=rate_plan.rate_amount,
            is_active=True,
        )
    except IntegrityError:
        raise exceptions.ValidationError('Room was just booked by another guest. Please choose another room.')

    write_audit_log(
        request=request,
        action=AuditLog.Action.CREATE,
        table_name='bookings',
        record_id=booking.id,
        data={'booking_ref': booking_ref, 'room': room.room_number, 'total': str(total_estimated)},
    )
    return booking


@transaction.atomic
def check_in_booking_service(*, request, booking: Booking) -> Booking:
    if booking.status not in (Booking.Status.PENDING, Booking.Status.CONFIRMED):
        raise exceptions.ValidationError(f'Cannot check-in booking in status {booking.status}.')
    if booking.guest.is_blacklisted:
        raise exceptions.PermissionDenied('Guest is blacklisted.')

    booking_rooms = booking.booking_rooms.select_related('room').select_for_update()
    now = timezone.now()

    for br in booking_rooms:
        if br.room.fo_status == Room.FOStatus.OOO:
            raise exceptions.ValidationError(f'Room {br.room.room_number} is Out of Order.')
        if br.room.hk_status in (Room.HKStatus.DIRTY, Room.HKStatus.CLEANING):
            raise exceptions.ValidationError(
                f'Room {br.room.room_number} is currently {br.room.hk_status}. Must be Clean or Inspected.'
            )
        br.actual_check_in = now
        br.save(update_fields=['actual_check_in'])

        br.room.fo_status = Room.FOStatus.OCCUPIED
        br.room.save(update_fields=['fo_status'])

    booking.status = Booking.Status.CHECKED_IN
    booking.save(update_fields=['status'])

    # অটোমেটিক Guest Folio তৈরি করা (POS ও Room Charge-এর জন্য)
    if not hasattr(booking, 'folio'):
        Folio.objects.create(
            folio_number=f'FOL-{booking.booking_ref}',
            booking=booking,
            guest=booking.guest,
            total_charges=booking.total_estimated,
            status=Folio.Status.OPEN,
        )

    invalidate_room_catalog_cache()
    write_audit_log(
        request=request,
        action=AuditLog.Action.UPDATE,
        table_name='bookings',
        record_id=booking.id,
        data={'event': 'CHECK_IN', 'booking_ref': booking.booking_ref},
    )
    return booking


@transaction.atomic
def check_out_booking_service(*, request, booking: Booking, allow_corporate_due: bool = False) -> Booking:
    if booking.status != Booking.Status.CHECKED_IN:
        raise exceptions.ValidationError('Only Checked_In bookings can be checked out.')

    folio = getattr(booking, 'folio', None)
    if folio and folio.total_charges > folio.total_paid and not allow_corporate_due:
        due = folio.total_charges - folio.total_paid
        raise exceptions.ValidationError(f'Outstanding folio balance of ৳{due} must be settled before check-out.')

    now = timezone.now()
    for br in booking.booking_rooms.select_related('room').select_for_update():
        br.actual_check_out = now
        br.is_active = False
        br.save(update_fields=['actual_check_out', 'is_active'])

        br.room.fo_status = Room.FOStatus.VACANT
        br.room.hk_status = Room.HKStatus.DIRTY
        br.room.save(update_fields=['fo_status', 'hk_status'])

        # অটোমেটিক Housekeeping টাস্ক তৈরি
        HousekeepingTask.objects.create(
            room=br.room,
            task_type=HousekeepingTask.TaskType.CHECKOUT_CLEAN,
            status=HousekeepingTask.Status.PENDING,
            notes=f'Auto-created on check-out of {booking.booking_ref}',
        )

    booking.status = Booking.Status.CHECKED_OUT
    booking.save(update_fields=['status'])

    if folio:
        folio.status = Folio.Status.CORPORATE_DUE if allow_corporate_due else Folio.Status.SETTLED
        folio.closed_at = now
        folio.save(update_fields=['status', 'closed_at'])

    invalidate_room_catalog_cache()
    write_audit_log(
        request=request,
        action=AuditLog.Action.UPDATE,
        table_name='bookings',
        record_id=booking.id,
        data={'event': 'CHECK_OUT', 'booking_ref': booking.booking_ref},
    )
    return booking


@transaction.atomic
def cancel_booking_service(*, request, booking: Booking, mark_no_show: bool = False) -> Booking:
    user = request.user
    if user.user_type == 'GUEST' and booking.guest.user_id != user.id:
        raise exceptions.PermissionDenied('You can only cancel your own booking.')

    if booking.status not in (Booking.Status.PENDING, Booking.Status.CONFIRMED):
        raise exceptions.ValidationError(f'Cannot cancel booking in status {booking.status}.')

    new_status = Booking.Status.NO_SHOW if (mark_no_show and user.user_type == 'STAFF') else Booking.Status.CANCELLED
    booking.status = new_status
    booking.save(update_fields=['status'])
    booking.booking_rooms.update(is_active=False)

    write_audit_log(
        request=request,
        action=AuditLog.Action.UPDATE,
        table_name='bookings',
        record_id=booking.id,
        data={'event': new_status, 'booking_ref': booking.booking_ref},
    )
    return booking


@transaction.atomic
def confirm_booking_service(*, request, booking: Booking) -> Booking:
    if booking.status != Booking.Status.PENDING:
        raise exceptions.ValidationError(f'Only Pending bookings can be confirmed (current: {booking.status}).')
    if booking.guest.is_blacklisted:
        raise exceptions.PermissionDenied('Guest is blacklisted.')

    booking.status = Booking.Status.CONFIRMED
    booking.save(update_fields=['status'])

    write_audit_log(
        request=request,
        action=AuditLog.Action.UPDATE,
        table_name='bookings',
        record_id=booking.id,
        data={'event': 'CONFIRMED', 'booking_ref': booking.booking_ref},
    )
    return booking
