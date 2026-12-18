# backend/apps/pos_finance/models.py
import uuid
from django.core.exceptions import PermissionDenied
from django.db import models


class Outlet(models.Model):
    name = models.CharField(max_length=100, unique=True)
    outlet_type = models.CharField(max_length=50)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'outlets'

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    outlet = models.ForeignKey(Outlet, on_delete=models.PROTECT, related_name='menu_items')
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=60)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    is_available = models.BooleanField(default=True)

    class Meta:
        db_table = 'menu_items'

    def __str__(self):
        return f'{self.name} ({self.outlet.name})'


class TaxRule(models.Model):
    class AppliesTo(models.TextChoices):
        ROOM = 'Room', 'Room'
        FB = 'F&B', 'F&B'
        SPA = 'Spa', 'Spa'
        BANQUET = 'Banquet', 'Banquet'
        ALL = 'All', 'All'

    name = models.CharField(max_length=80)
    rate_percent = models.DecimalField(max_digits=5, decimal_places=2)
    applies_to = models.CharField(max_length=20, choices=AppliesTo.choices, default=AppliesTo.ALL)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'tax_rules'

    def __str__(self):
        return f'{self.name} ({self.rate_percent}%)'


class Folio(models.Model):
    class Status(models.TextChoices):
        OPEN = 'Open', 'Open'
        SETTLED = 'Settled', 'Settled'
        CORPORATE_DUE = 'Corporate_Due', 'Corporate Due'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    folio_number = models.CharField(max_length=40, unique=True, db_index=True)
    booking = models.OneToOneField(
        'bookings.Booking', on_delete=models.PROTECT, null=True, blank=True, related_name='folio'
    )
    guest = models.ForeignKey('bookings.Guest', on_delete=models.PROTECT, related_name='folios')
    total_charges = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'folios'

    def __str__(self):
        return f'{self.folio_number} ({self.status})'


class POSOrder(models.Model):
    class Status(models.TextChoices):
        OPEN = 'Open', 'Open'
        PREPARING = 'Preparing', 'Preparing'
        BILLED_TO_ROOM = 'Billed_to_Room', 'Billed to Room'
        PAID = 'Paid', 'Paid'
        VOID = 'Void', 'Void'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    outlet = models.ForeignKey(Outlet, on_delete=models.PROTECT, related_name='pos_orders')
    folio = models.ForeignKey(Folio, on_delete=models.PROTECT, null=True, blank=True, related_name='pos_orders')
    table_or_room_no = models.CharField(max_length=30)
    served_by = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='served_orders'
    )
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    service_charge = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'pos_orders'


class POSOrderItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    pos_order = models.ForeignKey(POSOrder, on_delete=models.CASCADE, related_name='items')
    menu_item = models.ForeignKey(MenuItem, on_delete=models.PROTECT, related_name='order_items')
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    notes = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = 'pos_order_items'


class BanquetHall(models.Model):
    name = models.CharField(max_length=100, unique=True)
    max_capacity = models.PositiveIntegerField()
    slot_rate = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.TextField(blank=True)

    class Meta:
        db_table = 'banquet_halls'

    def __str__(self):
        return self.name


class EventBooking(models.Model):
    class Status(models.TextChoices):
        INQUIRY = 'Inquiry', 'Inquiry'
        CONFIRMED = 'Confirmed', 'Confirmed'
        COMPLETED = 'Completed', 'Completed'
        CANCELLED = 'Cancelled', 'Cancelled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    banquet_hall = models.ForeignKey(BanquetHall, on_delete=models.PROTECT, related_name='events')
    guest = models.ForeignKey('bookings.Guest', on_delete=models.PROTECT, related_name='event_bookings')
    folio = models.OneToOneField(Folio, on_delete=models.PROTECT, null=True, blank=True, related_name='event_booking')
    event_name = models.CharField(max_length=150)
    event_date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    expected_guests = models.PositiveIntegerField()
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.INQUIRY)

    class Meta:
        db_table = 'event_bookings'


class FolioItem(models.Model):
    class ItemType(models.TextChoices):
        ROOM_RENT = 'Room_Rent', 'Room Rent'
        POS_CHARGE = 'POS_Charge', 'POS Charge'
        BANQUET = 'Banquet', 'Banquet'
        ADJUSTMENT = 'Adjustment', 'Adjustment'
        VOID = 'Void', 'Void'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    folio = models.ForeignKey(Folio, on_delete=models.PROTECT, related_name='items')
    tax_rule = models.ForeignKey(TaxRule, on_delete=models.SET_NULL, null=True, blank=True, related_name='folio_items')
    item_type = models.CharField(max_length=20, choices=ItemType.choices)
    description = models.CharField(max_length=255)
    base_amount = models.DecimalField(max_digits=12, decimal_places=2)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    service_charge = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    tax_breakdown = models.JSONField(default=dict, blank=True)
    is_voided = models.BooleanField(default=False)
    void_reason = models.CharField(max_length=255, blank=True)
    posted_by = models.ForeignKey('accounts_hr.User', on_delete=models.PROTECT, related_name='posted_folio_items')
    approved_by = models.ForeignKey(
        'accounts_hr.User', on_delete=models.PROTECT, null=True, blank=True, related_name='approved_folio_items'
    )
    posted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'folio_items'

    def delete(self, *args, **kwargs):
        raise PermissionDenied('Financial ledger items cannot be deleted. Use Void/Adjustment instead.')


class Payment(models.Model):
    class Method(models.TextChoices):
        CARD_TOKEN = 'Card_Token', 'Card Token'
        CASH = 'Cash', 'Cash'
        MFS = 'MFS', 'MFS (bKash/Nagad)'
        BANK_TRANSFER = 'Bank_Transfer', 'Bank Transfer'
        CORPORATE = 'Corporate', 'Corporate'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    folio = models.ForeignKey(Folio, on_delete=models.PROTECT, related_name='payments')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    method = models.CharField(max_length=30, choices=Method.choices)
    transaction_ref = models.CharField(max_length=120, blank=True, db_index=True)
    is_refund = models.BooleanField(default=False)
    received_by = models.ForeignKey('accounts_hr.User', on_delete=models.PROTECT, related_name='received_payments')
    paid_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payments'

    def delete(self, *args, **kwargs):
        raise PermissionDenied('Payment records are immutable and cannot be deleted.')
