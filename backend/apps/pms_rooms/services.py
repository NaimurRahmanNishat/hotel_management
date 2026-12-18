# backend/apps/pms_rooms/services.py
import os
import uuid
from django.conf import settings
from django.core.cache import cache
from django.core.files.storage import FileSystemStorage
from django.db import transaction
from rest_framework import exceptions
from .models import Amenity, Room, RoomImage, RoomType, RoomTypeAmenity
from .selectors import PUBLIC_CATALOG_CACHE_KEY


def invalidate_room_catalog_cache():
    cache.delete(PUBLIC_CATALOG_CACHE_KEY)


@transaction.atomic
def create_or_update_room_type_service(*, instance: RoomType | None, validated_data: dict) -> RoomType:
    amenity_ids = validated_data.pop('amenity_ids', None)

    if instance is None:
        room_type = RoomType.objects.create(**validated_data)
    else:
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        room_type = instance

    if amenity_ids is not None:
        RoomTypeAmenity.objects.filter(room_type=room_type).delete()
        valid_amenities = Amenity.objects.filter(id__in=amenity_ids)
        RoomTypeAmenity.objects.bulk_create(
            [RoomTypeAmenity(room_type=room_type, amenity=a) for a in valid_amenities]
        )

    invalidate_room_catalog_cache()
    return room_type


@transaction.atomic
def upload_room_image_service(*, room_type: RoomType, image_file, is_primary: bool, sort_order: int) -> RoomImage:
    ext = os.path.splitext(image_file.name)[1].lower()
    safe_filename = f'{uuid.uuid4().hex}{ext}'
    upload_dir = os.path.join(settings.MEDIA_ROOT, 'public', 'rooms')
    os.makedirs(upload_dir, exist_ok=True)

    storage = FileSystemStorage(location=upload_dir, base_url=f'{settings.MEDIA_URL}public/rooms/')
    saved_name = storage.save(safe_filename, image_file)
    image_url = storage.url(saved_name)

    if is_primary:
        RoomImage.objects.filter(room_type=room_type, is_primary=True).update(is_primary=False)

    room_image = RoomImage.objects.create(
        room_type=room_type,
        image_url=image_url,
        is_primary=is_primary,
        sort_order=sort_order,
    )
    invalidate_room_catalog_cache()
    return room_image


@transaction.atomic
def update_room_status_service(*, room: Room, user, hk_status: str | None, fo_status: str | None) -> Room:
    if fo_status and user.role not in ('Admin', 'GM', 'FrontDesk'):
        raise exceptions.PermissionDenied('Only FrontDesk, GM, or Admin can change Front Office room status.')

    update_fields = []
    if hk_status:
        room.hk_status = hk_status
        update_fields.append('hk_status')
    if fo_status:
        room.fo_status = fo_status
        update_fields.append('fo_status')

    room.save(update_fields=update_fields)
    invalidate_room_catalog_cache()
    return room
