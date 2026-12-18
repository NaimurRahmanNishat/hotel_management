# backend/apps/pos_finance/views.py
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.core.permissions import HasStaffRole
from .models import BanquetHall, Outlet, POSOrder
from rest_framework.permissions import AllowAny
from .selectors import (
    get_executive_dashboard_selector,
    get_finance_summary_selector,
    get_folio_detail_selector,
    list_banquet_halls_selector,
    list_event_bookings_selector,
    list_folios_selector,
    list_menu_items_selector,
    list_outlets_selector,
    list_pos_orders_selector,
    list_tax_rules_selector,
)
from .serializers import (
    BanquetHallSerializer,
    CreatePOSOrderSerializer,
    CreatePaymentSerializer,
    EventBookingSerializer,
    FolioItemSerializer,
    FolioSerializer,
    MenuItemSerializer,
    OutletSerializer,
    POSOrderSerializer,
    PaymentSerializer,
    TaxRuleSerializer,
    VoidFolioItemSerializer,
)
from .services import (
    create_event_booking_service,
    create_pos_order_service,
    record_payment_service,
    void_folio_item_service,
)


class OutletListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Chef', 'FrontDesk']

    def get(self, request):
        return Response(OutletSerializer(list_outlets_selector(), many=True).data)

    def post(self, request):
        if request.user.role not in ('Admin', 'GM'):
            return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = OutletSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MenuItemListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Chef', 'FrontDesk']

    def get(self, request):
        outlet_id = request.query_params.get('outlet_id')
        items = list_menu_items_selector(int(outlet_id) if outlet_id else None)
        return Response(MenuItemSerializer(items, many=True).data)

    def post(self, request):
        if request.user.role not in ('Admin', 'GM', 'Chef'):
            return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = MenuItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class POSOrderListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Chef', 'FrontDesk']

    def get(self, request):
        kitchen_only = request.query_params.get('kitchen') == 'true'
        orders = list_pos_orders_selector(kitchen_only=kitchen_only)
        return Response(POSOrderSerializer(orders, many=True).data)

    def post(self, request):
        serializer = CreatePOSOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = create_pos_order_service(request=request, data=serializer.validated_data)
        return Response(POSOrderSerializer(order).data, status=status.HTTP_201_CREATED)


class POSOrderStatusUpdateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Chef', 'FrontDesk']

    def patch(self, request, pk):
        order = get_object_or_404(POSOrder, pk=pk)
        new_status = request.data.get('status')
        if new_status not in POSOrder.Status.values:
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        order.status = new_status
        order.save(update_fields=['status'])
        return Response(POSOrderSerializer(order).data)


class TaxRuleListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant', 'Chef', 'FrontDesk']

    def get(self, request):
        return Response(TaxRuleSerializer(list_tax_rules_selector(), many=True).data)

    def post(self, request):
        if request.user.role not in ('Admin', 'GM'):
            return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = TaxRuleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class FolioListView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant', 'FrontDesk']

    def get(self, request):
        folios = list_folios_selector(request.query_params.get('status'))
        return Response(FolioSerializer(folios, many=True).data)


class FolioDetailView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant', 'FrontDesk']

    def get(self, request, pk):
        folio = get_folio_detail_selector(pk)
        if not folio:
            return Response({'detail': 'Folio not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(FolioSerializer(folio).data)


class FolioPaymentCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant', 'FrontDesk']

    def post(self, request, folio_id):
        serializer = CreatePaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payment = record_payment_service(
            request=request, folio_id=folio_id, data=serializer.validated_data
        )
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class FolioItemVoidView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant']

    def post(self, request, item_id):
        serializer = VoidFolioItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = void_folio_item_service(
            request=request, item_id=item_id, data=serializer.validated_data
        )
        return Response(FolioItemSerializer(item).data)


class BanquetHallListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def get(self, request):
        return Response(BanquetHallSerializer(list_banquet_halls_selector(), many=True).data)

    def post(self, request):
        if request.user.role not in ('Admin', 'GM'):
            return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = BanquetHallSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class EventBookingListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk']

    def get(self, request):
        return Response(EventBookingSerializer(list_event_bookings_selector(), many=True).data)

    def post(self, request):
        serializer = EventBookingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = create_event_booking_service(request=request, data=serializer.validated_data)
        return Response(EventBookingSerializer(event).data, status=status.HTTP_201_CREATED)


class FinanceSummaryReportView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant']

    def get(self, request):
        return Response(get_finance_summary_selector())


class ExecutiveDashboardView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def get(self, request):
        year_param = request.query_params.get('year')
        year = int(year_param) if year_param and year_param.isdigit() else None
        return Response(get_executive_dashboard_selector(year=year))


class PublicDiningSpaCatalogView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        outlets = Outlet.objects.filter(is_active=True).prefetch_related('menu_items').order_by('id')
        data = [
            {
                'id': o.id,
                'name': o.name,
                'outlet_type': o.outlet_type,
                'items': [
                    {
                        'id': item.id,
                        'name': item.name,
                        'category': item.category,
                        'price': str(item.price),
                    }
                    for item in o.menu_items.filter(is_available=True)
                ],
            }
            for o in outlets
        ]
        return Response(data)


class PublicBanquetHallsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        halls = BanquetHall.objects.all().order_by('name')
        return Response(BanquetHallSerializer(halls, many=True).data)
