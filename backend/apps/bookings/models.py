# backend/apps/bookings/models.py
import uuid
from django.contrib.postgres.constraints import ExclusionConstraint
from django.contrib.postgres.fields import DateRangeField, RangeOperators
from django.db import models
from django.db.models import F, Func, Q, Value
from apps.core.encryption import EncryptedTextField


class Guest(models.Model):
    class VIPTier(models.TextChoices):
        REGULAR = 'Regular', 'Regular'
        SILVER = 'Silver', 'Silver'
        GOLD = 'Gold', 'Gold'
        PLATINUM = 'Platinum', 'Platinum'
        VVIP = 'VVIP', 'VVIP'

    class IDDocType(models.TextChoices):
        PASSPORT = 'Passport', 'Passport'
        NID = 'NID', 'NID'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        'accounts_hr.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='guest_profile'
    )
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30, db_index=True)
    email = models.EmailField(blank=True, null=True, db_index=True)
    vip_tier = models.CharField(max_length=20, choices=VIPTier.choices, default=VIPTier.REGULAR)
    loyalty_points = models.PositiveIntegerField(default=0)
    id_doc_type = models.CharField(max_length=20, choices=IDDocType.choices, blank=True, null=True)
    id_doc_encrypted = EncryptedTextField(blank=True, null=True)
    preferences = models.JSONField(default=dict, blank=True)
    is_blacklisted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'guests'

    def __str__(self):
        return f'{self.full_name} ({self.phone})'


class PromoCode(models.Model):
    class DiscountType(models.TextChoices):
        PERCENTAGE = 'Percentage', 'Percentage'
        FIXED = 'Fixed', 'Fixed'

    code = models.CharField(max_length=50, unique=True)
    discount_type = models.CharField(max_length=20, choices=DiscountType.choices)
    discount_value = models.DecimalField(max_digits=10, decimal_places=2)
    valid_from = models.DateField()
    valid_to = models.DateField()
    max_uses = models.PositiveIntegerField()
    used_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'promo_codes'

    def __str__(self):
        return self.code


class Booking(models.Model):
    class Source(models.TextChoices):
        WEBSITE = 'Website', 'Website'
        WALK_IN = 'Walk-in', 'Walk-in'
        OTA = 'OTA', 'OTA'
        CORPORATE = 'Corporate', 'Corporate'

    class Status(models.TextChoices):
        PENDING = 'Pending', 'Pending'
        CONFIRMED = 'Confirmed', 'Confirmed'
        CHECKED_IN = 'Checked_In', 'Checked In'
        CHECKED_OUT = 'Checked_Out', 'Checked Out'
        CANCELLED = 'Cancelled', 'Cancelled'
        NO_SHOW = 'No_Show', 'No Show'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking_ref = models.CharField(max_length=30, unique=True, db_index=True)
    guest = models.ForeignKey(Guest, on_delete=models.PROTECT, related_name='bookings')
    promo_code = models.ForeignKey(PromoCode, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    source = models.CharField(max_length=20, choices=Source.choices, default=Source.WEBSITE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    total_estimated = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_by = models.ForeignKey(
        'accounts_hr.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='created_bookings'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'bookings'

    def __str__(self):
        return f'{self.booking_ref} ({self.status})'


class BookingRoom(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name='booking_rooms')
    room = models.ForeignKey('pms_rooms.Room', on_delete=models.PROTECT, related_name='booking_rooms')
    rate_plan = models.ForeignKey('pms_rooms.RatePlan', on_delete=models.PROTECT, related_name='booking_rooms')
    check_in_date = models.DateField(db_index=True)
    check_out_date = models.DateField(db_index=True)
    actual_check_in = models.DateTimeField(null=True, blank=True)
    actual_check_out = models.DateTimeField(null=True, blank=True)
    nightly_rate = models.DecimalField(max_digits=12, decimal_places=2)
    # বুকিং Cancelled বা Checked_Out হলে সার্ভিস লেয়ার এটি False করবে যাতে ওই রুমে নতুন বুকিং নেওয়া যায়
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = 'booking_rooms'
        constraints = [
            models.CheckConstraint(
                condition=Q(check_out_date__gt=F('check_in_date')),
                name='booking_checkout_after_checkin',
            ),
            # PostgreSQL লেভেলে ডাবল-বুকিং ১০০% ব্লক করার ExclusionConstraint
            ExclusionConstraint(
                name='prevent_double_booking_per_room',
                expressions=[
                    (
                        Func(
                            F('check_in_date'),
                            F('check_out_date'),
                            Value('[)'),
                            function='daterange',
                            output_field=DateRangeField(),
                        ),
                        RangeOperators.OVERLAPS,
                    ),
                    ('room', RangeOperators.EQUAL),
                ],
                condition=Q(is_active=True),
            ),
        ]


class StayingGuest(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking_room = models.ForeignKey(BookingRoom, on_delete=models.PROTECT, related_name='staying_guests')
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30, blank=True)
    id_doc_type = models.CharField(max_length=20, choices=Guest.IDDocType.choices)
    id_doc_encrypted = EncryptedTextField()  # পুলিশ/সিকিউরিটি কমপ্লায়েন্সের জন্য বাধ্যতামূলক
    is_primary_guest = models.BooleanField(default=False)

    class Meta:
        db_table = 'staying_guests'


class GuestRequest(models.Model):
    class RequestType(models.TextChoices):
        AIRPORT_PICKUP = 'Airport_Pickup', 'Airport Pickup'
        WAKEUP_CALL = 'Wakeup_Call', 'Wakeup Call'
        EXTRA_BED = 'Extra_Bed', 'Extra Bed'
        BUTLER = 'Butler', 'Butler'
        COMPLAINT = 'Complaint', 'Complaint'

    class RequestStatus(models.TextChoices):
        PENDING = 'Pending', 'Pending'
        IN_PROGRESS = 'In_Progress', 'In Progress'
        COMPLETED = 'Completed', 'Completed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name='requests')
    request_type = models.CharField(max_length=30, choices=RequestType.choices)
    notes = models.TextField()
    scheduled_time = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=RequestStatus.choices, default=RequestStatus.PENDING)
    handled_by = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='handled_requests'
    )

    class Meta:
        db_table = 'guest_requests'
