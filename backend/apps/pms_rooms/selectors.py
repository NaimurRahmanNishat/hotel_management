# backend/apps/pms_rooms/selectors.py 
from django.core.cache import cache
from django.db.models import Count, Q
from .models import Amenity, RatePlan, Room, RoomType
from .serializers import RoomTypeSerializer

PUBLIC_CATALOG_CACHE_KEY = 'pms:public_room_catalog:v1'


def get_public_room_catalog_selector():
    cached = cache.get(PUBLIC_CATALOG_CACHE_KEY)
    if cached is not None:
        return cached

    queryset = (
        RoomType.objects
        .prefetch_related('room_amenities__amenity', 'images', 'rate_plans')
        .annotate(
            available_rooms_count=Count(
                'rooms',
                filter=Q(rooms__is_active=True, rooms__fo_status=Room.FOStatus.VACANT),
            )
        )
        .order_by('base_price')
    )
    data = RoomTypeSerializer(queryset, many=True).data
    cache.set(PUBLIC_CATALOG_CACHE_KEY, data, timeout=900)  # ১৫ মিনিট Redis ক্যাশ
    return data


def get_public_room_type_detail_selector(room_type_id: int):
    return (
        RoomType.objects
        .prefetch_related('room_amenities__amenity', 'images', 'rate_plans')
        .annotate(
            available_rooms_count=Count(
                'rooms',
                filter=Q(rooms__is_active=True, rooms__fo_status=Room.FOStatus.VACANT),
            )
        )
        .filter(id=room_type_id)
        .first()
    )


def list_room_types_selector():
    return (
        RoomType.objects
        .prefetch_related('room_amenities__amenity', 'images', 'rate_plans')
        .order_by('id')
    )


def list_amenities_selector():
    return Amenity.objects.all().order_by('category', 'name')


def list_rate_plans_selector():
    return RatePlan.objects.select_related('room_type').order_by('-id')


def list_room_rack_selector(filters: dict):
    qs = Room.objects.select_related('room_type').filter(is_active=True)
    if filters.get('floor'):
        qs = qs.filter(floor=filters['floor'])
    if filters.get('hk_status'):
        qs = qs.filter(hk_status=filters['hk_status'])
    if filters.get('fo_status'):
        qs = qs.filter(fo_status=filters['fo_status'])
    if filters.get('room_type_id'):
        qs = qs.filter(room_type_id=filters['room_type_id'])
    return qs.order_by('floor', 'room_number')

