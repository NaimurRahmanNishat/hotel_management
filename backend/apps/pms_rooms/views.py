# backend/apps/pms_rooms/views.py
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.core.permissions import HasStaffRole

from .models import Amenity, RatePlan, Room, RoomType
from .selectors import (
    get_public_room_catalog_selector,
    get_public_room_type_detail_selector,
    list_amenities_selector,
    list_rate_plans_selector,
    list_room_rack_selector,
    list_room_types_selector,
)
from .serializers import (
    AmenitySerializer,
    RatePlanSerializer,
    RoomImageSerializer,
    RoomImageUploadSerializer,
    RoomSerializer,
    RoomStatusUpdateSerializer,
    RoomTypeSerializer,
)
from .services import (
    create_or_update_room_type_service,
    invalidate_room_catalog_cache,
    update_room_status_service,
    upload_room_image_service,
)


class PublicRoomCatalogView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        data = get_public_room_catalog_selector()
        return Response(data, status=status.HTTP_200_OK)


class PublicRoomTypeDetailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, pk):
        room_type = get_public_room_type_detail_selector(pk)
        if not room_type:
            return Response({'detail': 'Room type not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(RoomTypeSerializer(room_type).data, status=status.HTTP_200_OK)


class RoomTypeListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def get(self, request):
        return Response(RoomTypeSerializer(list_room_types_selector(), many=True).data)

    def post(self, request):
        serializer = RoomTypeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        room_type = create_or_update_room_type_service(
            instance=None, validated_data=serializer.validated_data
        )
        return Response(RoomTypeSerializer(room_type).data, status=status.HTTP_201_CREATED)


class RoomTypeDetailView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def patch(self, request, pk):
        room_type = get_object_or_404(RoomType, pk=pk)
        serializer = RoomTypeSerializer(room_type, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = create_or_update_room_type_service(
            instance=room_type, validated_data=serializer.validated_data
        )
        return Response(RoomTypeSerializer(updated).data)


class RoomImageUploadView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        room_type = get_object_or_404(RoomType, pk=pk)
        serializer = RoomImageUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        img = upload_room_image_service(
            room_type=room_type,
            image_file=serializer.validated_data['image'],
            is_primary=serializer.validated_data['is_primary'],
            sort_order=serializer.validated_data['sort_order'],
        )
        return Response(RoomImageSerializer(img).data, status=status.HTTP_201_CREATED)


class AmenityListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def get(self, request):
        return Response(AmenitySerializer(list_amenities_selector(), many=True).data)

    def post(self, request):
        serializer = AmenitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        invalidate_room_catalog_cache()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RatePlanListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def get(self, request):
        return Response(RatePlanSerializer(list_rate_plans_selector(), many=True).data)

    def post(self, request):
        serializer = RatePlanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        invalidate_room_catalog_cache()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RoomRackListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def get(self, request):
        rooms = list_room_rack_selector(request.query_params)
        return Response(RoomSerializer(rooms, many=True).data)

    def post(self, request):
        # নতুন রুম তৈরি শুধু Admin বা GM করতে পারবে
        if request.user.role not in ('Admin', 'GM'):
            return Response({'detail': 'Only Admin or GM can create rooms.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = RoomSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        invalidate_room_catalog_cache()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RoomStatusUpdateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def patch(self, request, pk):
        room = get_object_or_404(Room, pk=pk)
        serializer = RoomStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = update_room_status_service(
            room=room,
            user=request.user,
            hk_status=serializer.validated_data.get('hk_status'),
            fo_status=serializer.validated_data.get('fo_status'),
        )
        return Response(RoomSerializer(updated).data)

