# backend/apps/pos_finance/services.py
import uuid
from decimal import Decimal
import pyotp
from django.core.cache import cache
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import exceptions

from apps.bookings.services import write_audit_log
from apps.operations.models import AuditLog
from .models import (
    BanquetHall,
    EventBooking,
    Folio,
    FolioItem,
    MenuItem,
    Outlet,
    POSOrder,
    POSOrderItem,
    Payment,
    TaxRule,
)


def calculate_taxes_for_amount(*, base_amount: Decimal, applies_to: str):
    rules = TaxRule.objects.filter(is_active=True, applies_to__in=[applies_to, TaxRule.AppliesTo.ALL])
    vat_total = Decimal('0.00')
    sc_total = Decimal('0.00')
    breakdown = {}

    for rule in rules:
        amt = (base_amount * rule.rate_percent / Decimal('100')).quantize(Decimal('0.01'))
        breakdown[rule.name] = str(amt)
        if 'service' in rule.name.lower():
            sc_total += amt
        else:
            vat_total += amt

    return vat_total, sc_total, breakdown


@transaction.atomic
def create_pos_order_service(*, request, data: dict) -> POSOrder:
    outlet = Outlet.objects.filter(id=data['outlet_id'], is_active=True).first()
    if not outlet:
        raise exceptions.NotFound('Active outlet not found.')

    folio = None
    if data.get('folio_id'):
        folio = Folio.objects.select_for_update().filter(id=data['folio_id'], status=Folio.Status.OPEN).first()
        if not folio:
            raise exceptions.ValidationError('Open Guest Folio not found for room billing.')

    item_ids = [i['menu_item_id'] for i in data['items']]
    menu_map = {
        m.id: m
        for m in MenuItem.objects.filter(id__in=item_ids, outlet=outlet, is_available=True)
    }

    subtotal = Decimal('0.00')
    order_items_to_create = []
    for entry in data['items']:
        menu_item = menu_map.get(entry['menu_item_id'])
        if not menu_item:
            raise exceptions.ValidationError(f"Menu item {entry['menu_item_id']} is unavailable in this outlet.")
        # সিকিউরিটি: দাম সবসময় ডাটাবেস থেকে নেওয়া হবে, ক্লায়েন্ট থেকে নয়
        line_total = menu_item.price * Decimal(entry['quantity'])
        subtotal += line_total
        order_items_to_create.append((menu_item, entry['quantity'], entry.get('notes', '')))

    applies_to = TaxRule.AppliesTo.SPA if 'spa' in outlet.outlet_type.lower() else TaxRule.AppliesTo.FB
    tax_amt, sc_amt, breakdown = calculate_taxes_for_amount(base_amount=subtotal, applies_to=applies_to)
    total_amount = subtotal + tax_amt + sc_amt

    initial_status = POSOrder.Status.BILLED_TO_ROOM if folio else POSOrder.Status.OPEN

    order = POSOrder.objects.create(
        outlet=outlet,
        folio=folio,
        table_or_room_no=data['table_or_room_no'],
        served_by=getattr(request.user, 'employee_profile', None),
        subtotal=subtotal,
        tax_amount=tax_amt,
        service_charge=sc_amt,
        total_amount=total_amount,
        status=initial_status,
    )

    POSOrderItem.objects.bulk_create([
        POSOrderItem(
            pos_order=order,
            menu_item=m,
            quantity=qty,
            unit_price=m.price,
            notes=notes,
        )
        for m, qty, notes in order_items_to_create
    ])

    if folio:
        FolioItem.objects.create(
            folio=folio,
            item_type=FolioItem.ItemType.POS_CHARGE,
            description=f'POS Order #{str(order.id)[:8].upper()} ({outlet.name})',
            base_amount=subtotal,
            tax_amount=tax_amt,
            service_charge=sc_amt,
            total_amount=total_amount,
            tax_breakdown=breakdown,
            posted_by=request.user,
        )
        folio.total_charges += total_amount
        folio.save(update_fields=['total_charges'])

    return order


@transaction.atomic
def record_payment_service(*, request, folio_id, data: dict) -> Payment:
    # ডাবল পেমেন্ট আটকানো (Idempotency Key Redis-এ চেক)
    idem_key = request.headers.get('Idempotency-Key')
    if idem_key:
        lock_key = f'pay_idem:{folio_id}:{idem_key}'
        if not cache.add(lock_key, '1', timeout=30):
            raise exceptions.ValidationError('Duplicate payment request detected. Please wait.')

    folio = Folio.objects.select_for_update().filter(id=folio_id).first()
    if not folio:
        raise exceptions.NotFound('Folio not found.')

    is_refund = data.get('is_refund', False)
    if is_refund and request.user.role not in ('Admin', 'GM', 'Accountant'):
        raise exceptions.PermissionDenied('Only Admin, GM, or Accountant can process refunds.')

    amount = data['amount']
    payment = Payment.objects.create(
        folio=folio,
        amount=amount,
        method=data['method'],
        transaction_ref=data.get('transaction_ref') or f'TXN-{uuid.uuid4().hex[:8].upper()}',
        is_refund=is_refund,
        received_by=request.user,
    )

    if is_refund:
        folio.total_paid = max(Decimal('0.00'), folio.total_paid - amount)
    else:
        folio.total_paid += amount

    folio.save(update_fields=['total_paid'])

    write_audit_log(
        request=request,
        action=AuditLog.Action.CREATE,
        table_name='payments',
        record_id=payment.id,
        data={'folio': folio.folio_number, 'amount': str(amount), 'method': data['method'], 'refund': is_refund},
    )
    return payment


@transaction.atomic
def void_folio_item_service(*, request, item_id, data: dict) -> FolioItem:
    user = request.user
    if user.role not in ('Admin', 'GM', 'Accountant'):
        raise exceptions.PermissionDenied('Manager role (Admin, GM, or Accountant) required to void items.')

    # ম্যানেজার ২এফএ বা পাসওয়ার্ড ভেরিফিকেশন (Step-up Auth)
    if user.is_2fa_enabled:
        otp = (data.get('otp_code') or '').strip()
        if not otp or not pyotp.TOTP(user.totp_secret_encrypted).verify(otp, valid_window=1):
            raise exceptions.PermissionDenied('Valid 6-digit 2FA OTP is required to void financial items.')
    else:
        pwd = data.get('password') or ''
        if not user.check_password(pwd):
            raise exceptions.PermissionDenied('Valid account password is required to approve void.')

    item = FolioItem.objects.select_for_update().select_related('folio').filter(id=item_id).first()
    if not item:
        raise exceptions.NotFound('Folio item not found.')
    if item.is_voided:
        raise exceptions.ValidationError('This item is already voided.')

    folio = Folio.objects.select_for_update().get(id=item.folio_id)

    item.is_voided = True
    item.void_reason = data['void_reason']
    item.approved_by = user
    item.save(update_fields=['is_voided', 'void_reason', 'approved_by'])

    folio.total_charges = max(Decimal('0.00'), folio.total_charges - item.total_amount)
    folio.save(update_fields=['total_charges'])

    write_audit_log(
        request=request,
        action=AuditLog.Action.VOID,
        table_name='folio_items',
        record_id=item.id,
        data={'folio': folio.folio_number, 'voided_amount': str(item.total_amount), 'reason': data['void_reason']},
    )
    return item


@transaction.atomic
def create_event_booking_service(*, request, data: dict) -> EventBooking:
    hall = BanquetHall.objects.select_for_update().filter(id=data['banquet_hall'].id).first()
    if data['expected_guests'] > hall.max_capacity:
        raise exceptions.ValidationError(f'{hall.name} max capacity is {hall.max_capacity} guests.')

    # একই দিনে ওভারল্যাপিং টাইম-স্লট চেক
    overlap = EventBooking.objects.filter(
        banquet_hall=hall,
        event_date=data['event_date'],
        start_time__lt=data['end_time'],
        end_time__gt=data['start_time'],
    ).exclude(status=EventBooking.Status.CANCELLED).exists()

    if overlap:
        raise exceptions.ValidationError('Selected banquet hall is already booked during this time slot.')

    vat_amt, sc_amt, breakdown = calculate_taxes_for_amount(
        base_amount=hall.slot_rate, applies_to=TaxRule.AppliesTo.BANQUET
    )
    total = hall.slot_rate + vat_amt + sc_amt

    folio = Folio.objects.create(
        folio_number=f'EVT-{uuid.uuid4().hex[:6].upper()}',
        guest=data['guest'],
        total_charges=total,
        status=Folio.Status.OPEN,
    )
    FolioItem.objects.create(
        folio=folio,
        item_type=FolioItem.ItemType.BANQUET,
        description=f"Banquet: {data['event_name']} ({hall.name})",
        base_amount=hall.slot_rate,
        tax_amount=vat_amt,
        service_charge=sc_amt,
        total_amount=total,
        tax_breakdown=breakdown,
        posted_by=request.user,
    )

    return EventBooking.objects.create(
        **data,
        folio=folio,
        total_amount=total,
        status=EventBooking.Status.CONFIRMED,
    )
