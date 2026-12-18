# backend/apps/pms_rooms/serializers.py
from rest_framework import serializers
from apps.core.validators import validate_safe_image
from .models import Amenity, RatePlan, Room, RoomImage, RoomType


class AmenitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Amenity
        fields = ['id', 'name', 'category', 'icon_name']


class RoomImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomImage
        fields = ['id', 'image_url', 'is_primary', 'sort_order']


class RoomImageUploadSerializer(serializers.Serializer):
    image = serializers.ImageField(validators=[validate_safe_image])
    is_primary = serializers.BooleanField(default=False)
    sort_order = serializers.IntegerField(default=0, min_value=0)


class RatePlanSerializer(serializers.ModelSerializer):
    room_type_name = serializers.CharField(source='room_type.name', read_only=True)

    class Meta:
        model = RatePlan
        fields = [
            'id',
            'room_type',
            'room_type_name',
            'name',
            'rate_amount',
            'valid_from',
            'valid_to',
            'is_refundable',
        ]

    def validate(self, attrs):
        valid_from = attrs.get('valid_from', getattr(self.instance, 'valid_from', None))
        valid_to = attrs.get('valid_to', getattr(self.instance, 'valid_to', None))
        if valid_from and valid_to and valid_to < valid_from:
            raise serializers.ValidationError({'valid_to': 'valid_to must be after or equal to valid_from.'})
        return attrs


class RoomTypeSerializer(serializers.ModelSerializer):
    amenities = serializers.SerializerMethodField()
    amenity_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False
    )
    images = RoomImageSerializer(many=True, read_only=True)
    rate_plans = RatePlanSerializer(many=True, read_only=True)
    available_rooms_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = RoomType
        fields = [
            'id',
            'name',
            'max_adults',
            'max_children',
            'size_sqft',
            'base_price',
            'description',
            'amenities',
            'amenity_ids',
            'images',
            'rate_plans',
            'available_rooms_count',
        ]

    def get_amenities(self, obj):
        return AmenitySerializer(
            [ra.amenity for ra in obj.room_amenities.all()],
            many=True,
        ).data


class RoomSerializer(serializers.ModelSerializer):
    room_type_name = serializers.CharField(source='room_type.name', read_only=True)
    base_price = serializers.DecimalField(
        source='room_type.base_price', max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = Room
        fields = [
            'id',
            'room_type',
            'room_type_name',
            'base_price',
            'room_number',
            'floor',
            'hk_status',
            'fo_status',
            'is_active',
        ]


class RoomStatusUpdateSerializer(serializers.Serializer):
    hk_status = serializers.ChoiceField(choices=Room.HKStatus.choices, required=False)
    fo_status = serializers.ChoiceField(choices=Room.FOStatus.choices, required=False)

    def validate(self, attrs):
        if not attrs.get('hk_status') and not attrs.get('fo_status'):
            raise serializers.ValidationError('Provide at least hk_status or fo_status.')
        return attrs
