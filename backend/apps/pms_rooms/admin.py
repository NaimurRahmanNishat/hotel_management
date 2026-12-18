# backend/apps/pms_rooms/admin.py
from django.contrib import admin
from .models import Amenity, RatePlan, Room, RoomImage, RoomType, RoomTypeAmenity

admin.site.register([RoomType, Amenity, RoomTypeAmenity, RoomImage, RatePlan, Room])