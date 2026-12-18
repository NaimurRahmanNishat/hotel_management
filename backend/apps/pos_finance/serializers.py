# backend/apps/pos_finance/serializers.py
from decimal import Decimal
from rest_framework import serializers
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


class OutletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Outlet
        fields = ['id', 'name', 'outlet_type', 'is_active']


class MenuItemSerializer(serializers.ModelSerializer):
    outlet_name = serializers.CharField(source='outlet.name', read_only=True)

    class Meta:
        model = MenuItem
        fields = ['id', 'outlet', 'outlet_name', 'name', 'category', 'price', 'is_available']


class TaxRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxRule
        fields = ['id', 'name', 'rate_percent', 'applies_to', 'is_active']


class POSOrderItemSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.CharField(source='menu_item.name', read_only=True)

    class Meta:
        model = POSOrderItem
        fields = ['id', 'menu_item', 'menu_item_name', 'quantity', 'unit_price', 'notes']


class POSOrderSerializer(serializers.ModelSerializer):
    outlet_name = serializers.CharField(source='outlet.name', read_only=True)
    folio_number = serializers.CharField(source='folio.folio_number', read_only=True, allow_null=True)
    items = POSOrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = POSOrder
        fields = [
            'id',
            'outlet',
            'outlet_name',
            'folio',
            'folio_number',
            'table_or_room_no',
            'subtotal',
            'tax_amount',
            'service_charge',
            'total_amount',
            'status',
            'items',
            'created_at',
        ]


class CreatePOSOrderSerializer(serializers.Serializer):
    class OrderItemInput(serializers.Serializer):
        menu_item_id = serializers.IntegerField()
        quantity = serializers.IntegerField(min_value=1, max_value=100)
        notes = serializers.CharField(max_length=255, required=False, allow_blank=True)

    outlet_id = serializers.IntegerField()
    folio_id = serializers.UUIDField(required=False, allow_null=True)
    table_or_room_no = serializers.CharField(max_length=30)
    items = OrderItemInput(many=True, min_length=1)


class BanquetHallSerializer(serializers.ModelSerializer):
    class Meta:
        model = BanquetHall
        fields = ['id', 'name', 'max_capacity', 'slot_rate', 'description']


class EventBookingSerializer(serializers.ModelSerializer):
    hall_name = serializers.CharField(source='banquet_hall.name', read_only=True)
    guest_name = serializers.CharField(source='guest.full_name', read_only=True)

    class Meta:
        model = EventBooking
        fields = [
            'id',
            'banquet_hall',
            'hall_name',
            'guest',
            'guest_name',
            'folio',
            'event_name',
            'event_date',
            'start_time',
            'end_time',
            'expected_guests',
            'total_amount',
            'status',
        ]
        read_only_fields = ['id', 'folio', 'total_amount']

    def validate(self, attrs):
        if attrs['end_time'] <= attrs['start_time']:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})
        return attrs


class FolioItemSerializer(serializers.ModelSerializer):
    posted_by_email = serializers.EmailField(source='posted_by.email', read_only=True)
    approved_by_email = serializers.EmailField(source='approved_by.email', read_only=True, allow_null=True)

    class Meta:
        model = FolioItem
        fields = [
            'id',
            'item_type',
            'description',
            'base_amount',
            'tax_amount',
            'service_charge',
            'total_amount',
            'tax_breakdown',
            'is_voided',
            'void_reason',
            'posted_by_email',
            'approved_by_email',
            'posted_at',
        ]


class PaymentSerializer(serializers.ModelSerializer):
    received_by_email = serializers.EmailField(source='received_by.email', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id',
            'amount',
            'method',
            'transaction_ref',
            'is_refund',
            'received_by_email',
            'paid_at',
        ]


class FolioSerializer(serializers.ModelSerializer):
    guest_name = serializers.CharField(source='guest.full_name', read_only=True)
    guest_phone = serializers.CharField(source='guest.phone', read_only=True)
    booking_ref = serializers.CharField(source='booking.booking_ref', read_only=True, allow_null=True)
    balance_due = serializers.SerializerMethodField()
    items = FolioItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Folio
        fields = [
            'id',
            'folio_number',
            'booking',
            'booking_ref',
            'guest',
            'guest_name',
            'guest_phone',
            'total_charges',
            'total_paid',
            'balance_due',
            'status',
            'closed_at',
            'items',
            'payments',
        ]

    def get_balance_due(self, obj):
        return str(obj.total_charges - obj.total_paid)


class CreatePaymentSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal('0.01'))
    method = serializers.ChoiceField(choices=Payment.Method.choices)
    transaction_ref = serializers.CharField(max_length=120, required=False, allow_blank=True)
    is_refund = serializers.BooleanField(default=False)


class VoidFolioItemSerializer(serializers.Serializer):
    void_reason = serializers.CharField(max_length=255)
    otp_code = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(required=False, allow_blank=True, write_only=True)
