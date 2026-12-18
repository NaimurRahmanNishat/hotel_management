# backend/apps/bookings/serializers.py
from datetime import date
from rest_framework import serializers
from apps.core.validators import validate_phone_number
from .models import Booking, BookingRoom, Guest, GuestRequest, PromoCode, StayingGuest


def mask_sensitive_doc(value: str | None) -> str | None:
    if not value or value == '[DECRYPTION_ERROR]' or len(value) < 4:
        return None
    return f'****{value[-4:]}'


class GuestSerializer(serializers.ModelSerializer):
    id_doc = serializers.CharField(write_only=True, required=False, allow_blank=True)
    masked_id_doc = serializers.SerializerMethodField()
    phone = serializers.CharField(validators=[validate_phone_number])

    class Meta:
        model = Guest
        fields = [
            'id',
            'full_name',
            'phone',
            'email',
            'vip_tier',
            'loyalty_points',
            'id_doc_type',
            'id_doc',
            'masked_id_doc',
            'preferences',
            'is_blacklisted',
            'created_at',
        ]
        read_only_fields = ['id', 'loyalty_points', 'created_at']

    def get_masked_id_doc(self, obj):
        return mask_sensitive_doc(obj.id_doc_encrypted)

    def create(self, validated_data):
        raw_doc = validated_data.pop('id_doc', '')
        validated_data['id_doc_encrypted'] = raw_doc
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'id_doc' in validated_data:
            instance.id_doc_encrypted = validated_data.pop('id_doc')
        return super().update(instance, validated_data)


class StayingGuestSerializer(serializers.ModelSerializer):
    id_doc = serializers.CharField(write_only=True)
    masked_id_doc = serializers.SerializerMethodField()

    class Meta:
        model = StayingGuest
        fields = [
            'id',
            'booking_room',
            'full_name',
            'phone',
            'id_doc_type',
            'id_doc',
            'masked_id_doc',
            'is_primary_guest',
        ]
        read_only_fields = ['id', 'booking_room']

    def get_masked_id_doc(self, obj):
        return mask_sensitive_doc(obj.id_doc_encrypted)


class BookingRoomSerializer(serializers.ModelSerializer):
    room_number = serializers.CharField(source='room.room_number', read_only=True)
    room_type_name = serializers.CharField(source='room.room_type.name', read_only=True)
    hk_status = serializers.CharField(source='room.hk_status', read_only=True)
    rate_plan_name = serializers.CharField(source='rate_plan.name', read_only=True)
    staying_guests = StayingGuestSerializer(many=True, read_only=True)

    class Meta:
        model = BookingRoom
        fields = [
            'id',
            'room',
            'room_number',
            'room_type_name',
            'hk_status',
            'rate_plan',
            'rate_plan_name',
            'check_in_date',
            'check_out_date',
            'actual_check_in',
            'actual_check_out',
            'nightly_rate',
            'is_active',
            'staying_guests',
        ]


class BookingSerializer(serializers.ModelSerializer):
    guest_name = serializers.CharField(source='guest.full_name', read_only=True)
    guest_phone = serializers.CharField(source='guest.phone', read_only=True)
    guest_vip_tier = serializers.CharField(source='guest.vip_tier', read_only=True)
    booking_rooms = BookingRoomSerializer(many=True, read_only=True)
    folio_id = serializers.UUIDField(source='folio.id', read_only=True, allow_null=True)

    class Meta:
        model = Booking
        fields = [
            'id',
            'booking_ref',
            'guest',
            'guest_name',
            'guest_phone',
            'guest_vip_tier',
            'promo_code',
            'source',
            'status',
            'total_estimated',
            'folio_id',
            'booking_rooms',
            'created_at',
        ]


class CreateBookingSerializer(serializers.Serializer):
    # Staff Walk-in এর জন্য guest_id অথবা guest_full_name + guest_phone দিতে পারবেন
    guest_id = serializers.UUIDField(required=False)
    guest_full_name = serializers.CharField(max_length=150, required=False)
    guest_phone = serializers.CharField(required=False, validators=[validate_phone_number])
    guest_email = serializers.EmailField(required=False, allow_blank=True)

    room_id = serializers.IntegerField(required=False)
    room_type_id = serializers.IntegerField(required=False)
    rate_plan_id = serializers.IntegerField()
    check_in_date = serializers.DateField()
    check_out_date = serializers.DateField()
    promo_code = serializers.CharField(required=False, allow_blank=True)
    source = serializers.ChoiceField(choices=Booking.Source.choices, default=Booking.Source.WEBSITE)

    def validate(self, attrs):
        if attrs['check_out_date'] <= attrs['check_in_date']:
            raise serializers.ValidationError({'check_out_date': 'Check-out date must be after check-in date.'})
        if attrs['check_in_date'] < date.today():
            raise serializers.ValidationError({'check_in_date': 'Check-in date cannot be in the past.'})
        if not attrs.get('room_id') and not attrs.get('room_type_id'):
            raise serializers.ValidationError('Provide either room_id or room_type_id.')
        return attrs


class GuestRequestSerializer(serializers.ModelSerializer):
    booking_ref = serializers.CharField(source='booking.booking_ref', read_only=True)
    handled_by_code = serializers.CharField(source='handled_by.employee_code', read_only=True, allow_null=True)

    class Meta:
        model = GuestRequest
        fields = [
            'id',
            'booking',
            'booking_ref',
            'request_type',
            'notes',
            'scheduled_time',
            'status',
            'handled_by',
            'handled_by_code',
        ]
        read_only_fields = ['id', 'handled_by']


class PromoCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoCode
        fields = '__all__'

