# backend/apps/pms_rooms/models.py
from django.db import models


class RoomType(models.Model):
    name = models.CharField(max_length=100, unique=True)
    max_adults = models.PositiveSmallIntegerField(default=2)
    max_children = models.PositiveSmallIntegerField(default=1)
    size_sqft = models.PositiveIntegerField()
    base_price = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.TextField(blank=True)

    class Meta:
        db_table = 'room_types'

    def __str__(self):
        return self.name


class Amenity(models.Model):
    name = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=60)
    icon_name = models.CharField(max_length=60, blank=True)

    class Meta:
        db_table = 'amenities'

    def __str__(self):
        return self.name


class RoomTypeAmenity(models.Model):
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, related_name='room_amenities')
    amenity = models.ForeignKey(Amenity, on_delete=models.CASCADE, related_name='room_types')

    class Meta:
        db_table = 'room_type_amenities'
        constraints = [
            models.UniqueConstraint(fields=['room_type', 'amenity'], name='unique_room_type_amenity'),
        ]


class RoomImage(models.Model):
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, related_name='images')
    image_url = models.CharField(max_length=500)
    is_primary = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'room_images'
        ordering = ['sort_order', 'id']


class RatePlan(models.Model):
    room_type = models.ForeignKey(RoomType, on_delete=models.PROTECT, related_name='rate_plans')
    name = models.CharField(max_length=100)
    rate_amount = models.DecimalField(max_digits=12, decimal_places=2)
    valid_from = models.DateField()
    valid_to = models.DateField()
    is_refundable = models.BooleanField(default=True)

    class Meta:
        db_table = 'rate_plans'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(valid_to__gte=models.F('valid_from')),
                name='rate_plan_valid_dates',
            ),
        ]

    def __str__(self):
        return f'{self.room_type.name} - {self.name}'


class Room(models.Model):
    class HKStatus(models.TextChoices):
        DIRTY = 'Dirty', 'Dirty'
        CLEANING = 'Cleaning', 'Cleaning'
        CLEAN = 'Clean', 'Clean'
        INSPECTED = 'Inspected', 'Inspected'

    class FOStatus(models.TextChoices):
        VACANT = 'Vacant', 'Vacant'
        OCCUPIED = 'Occupied', 'Occupied'
        OOO = 'OOO', 'Out of Order'

    room_type = models.ForeignKey(RoomType, on_delete=models.PROTECT, related_name='rooms')
    room_number = models.CharField(max_length=20, unique=True)
    floor = models.IntegerField()
    hk_status = models.CharField(max_length=20, choices=HKStatus.choices, default=HKStatus.INSPECTED)
    fo_status = models.CharField(max_length=20, choices=FOStatus.choices, default=FOStatus.VACANT)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'rooms'

    def __str__(self):
        return f'Room {self.room_number} ({self.room_type.name})'
