# backend/apps/bookings/views.py
from datetime import date
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.core.permissions import HasStaffRole
from apps.operations.models import AuditLog
from apps.pms_rooms.serializers import RoomSerializer
from apps.core.pagination import CursorBasedPagination, OffsetBasedPagination
from .models import Booking, BookingRoom, Guest, GuestRequest, PromoCode, StayingGuest
from .selectors import (
    find_available_rooms_selector,
    list_bookings_selector,
    list_guest_requests_selector,
    list_guests_selector,
)
from .serializers import (
    BookingSerializer,
    CreateBookingSerializer,
    GuestRequestSerializer,
    GuestSerializer,
    PromoCodeSerializer,
    StayingGuestSerializer,
)
from .services import (
    cancel_booking_service,
    check_in_booking_service,
    check_out_booking_service,
    confirm_booking_service,
    create_booking_service,
    write_audit_log,
)


class RoomAvailabilityView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        try:
            check_in = date.fromisoformat(request.query_params['check_in'])
            check_out = date.fromisoformat(request.query_params['check_out'])
        except (KeyError, ValueError):
            return Response(
                {'detail': 'Provide valid check_in and check_out dates (YYYY-MM-DD).'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if check_out <= check_in:
            return Response(
                {'detail': 'check_out must be after check_in.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        room_type_id = request.query_params.get('room_type_id')
        rooms = find_available_rooms_selector(
            check_in=check_in,
            check_out=check_out,
            room_type_id=int(room_type_id) if room_type_id else None,
        )
        return Response(RoomSerializer(rooms, many=True).data)


class GuestListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def get(self, request):
        guests = list_guests_selector(request.query_params.get('search'))
        return Response(GuestSerializer(guests, many=True).data)

    def post(self, request):
        serializer = GuestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        guest = serializer.save()
        return Response(GuestSerializer(guest).data, status=status.HTTP_201_CREATED)


class GuestRevealPIIView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def post(self, request, pk):
        guest = get_object_or_404(Guest, pk=pk)
        write_audit_log(
            request=request,
            action=AuditLog.Action.VIEW_PII,
            table_name='guests',
            record_id=guest.id,
            data={'guest_name': guest.full_name},
        )
        return Response({'id_doc_type': guest.id_doc_type, 'id_doc': guest.id_doc_encrypted})


class BookingListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = list_bookings_selector(
            user=request.user,
            status_filter=request.query_params.get('status'),
            search=request.query_params.get('search'),
        )
        paginator = OffsetBasedPagination()
        page = paginator.paginate_queryset(bookings, request, view=self)
        if page is not None:
            serializer = BookingSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)
        return Response(BookingSerializer(bookings, many=True).data)

    def post(self, request):
        serializer = CreateBookingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = create_booking_service(request=request, data=serializer.validated_data)
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class BookingDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        booking = get_object_or_404(
            Booking.objects.select_related('guest', 'promo_code', 'folio').prefetch_related(
                'booking_rooms__room__room_type', 'booking_rooms__rate_plan', 'booking_rooms__staying_guests'
            ),
            pk=pk,
        )
        if request.user.user_type == 'GUEST' and booking.guest.user_id != request.user.id:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(BookingSerializer(booking).data)


class BookingCheckInView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)
        updated = check_in_booking_service(request=request, booking=booking)
        return Response(BookingSerializer(updated).data)


class BookingCheckOutView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)
        allow_corporate = bool(request.data.get('allow_corporate_due', False))
        updated = check_out_booking_service(
            request=request, booking=booking, allow_corporate_due=allow_corporate
        )
        return Response(BookingSerializer(updated).data)


class BookingCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)
        mark_no_show = bool(request.data.get('no_show', False))
        updated = cancel_booking_service(request=request, booking=booking, mark_no_show=mark_no_show)
        return Response(BookingSerializer(updated).data)


class StayingGuestCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def post(self, request, booking_room_id):
        booking_room = get_object_or_404(BookingRoom, pk=booking_room_id)
        serializer = StayingGuestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sg = StayingGuest.objects.create(
            booking_room=booking_room,
            full_name=serializer.validated_data['full_name'],
            phone=serializer.validated_data.get('phone', ''),
            id_doc_type=serializer.validated_data['id_doc_type'],
            id_doc_encrypted=serializer.validated_data['id_doc'],
            is_primary_guest=serializer.validated_data.get('is_primary_guest', False),
        )
        return Response(StayingGuestSerializer(sg).data, status=status.HTTP_201_CREATED)


class GuestRequestListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        reqs = list_guest_requests_selector(
            request.user,
            status_filter=request.query_params.get('status'),
        )
        paginator = CursorBasedPagination()
        page = paginator.paginate_queryset(reqs, request, view=self)
        if page is not None:
            serializer = GuestRequestSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)
        return Response(GuestRequestSerializer(reqs, many=True).data)

    def post(self, request):
        serializer = GuestRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = serializer.validated_data['booking']
        if request.user.user_type == 'GUEST' and booking.guest.user_id != request.user.id:
            return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        req_obj = serializer.save()
        return Response(GuestRequestSerializer(req_obj).data, status=status.HTTP_201_CREATED)


class GuestRequestUpdateStatusView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def patch(self, request, pk):
        req_obj = get_object_or_404(GuestRequest, pk=pk)
        new_status = request.data.get('status')
        if new_status not in GuestRequest.RequestStatus.values:
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        req_obj.status = new_status
        req_obj.handled_by = getattr(request.user, 'employee_profile', None)
        req_obj.save(update_fields=['status', 'handled_by'])
        return Response(GuestRequestSerializer(req_obj).data)


class PromoCodeListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def get(self, request):
        return Response(PromoCodeSerializer(PromoCode.objects.all().order_by('-id'), many=True).data)

    def post(self, request):
        serializer = PromoCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class BookingConfirmView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk)
        updated = confirm_booking_service(request=request, booking=booking)
        return Response(BookingSerializer(updated).data)
