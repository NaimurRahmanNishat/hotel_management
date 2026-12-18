# backend/apps/operations/views.py
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.core.permissions import HasStaffRole

from .models import HousekeepingTask, InventoryItem, MaintenanceTicket, Supplier
from .selectors import (
    list_audit_logs_selector,
    list_housekeeping_tasks_selector,
    list_inventory_items_selector,
    list_maintenance_tickets_selector,
    list_purchase_orders_selector,
    list_stock_movements_selector,
    list_suppliers_selector,
)
from .serializers import (
    AuditLogSerializer,
    CreatePurchaseOrderSerializer,
    HousekeepingTaskSerializer,
    InventoryItemSerializer,
    MaintenanceTicketSerializer,
    PurchaseOrderSerializer,
    RecordStockMovementSerializer,
    StockMovementSerializer,
    SupplierSerializer,
)
from .services import (
    create_maintenance_ticket_service,
    create_purchase_order_service,
    record_stock_movement_service,
    transition_purchase_order_service,
    update_housekeeping_task_service,
    update_maintenance_ticket_service,
)


class HousekeepingTaskListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def get(self, request):
        tasks = list_housekeeping_tasks_selector(request.query_params.get('status'))
        return Response(HousekeepingTaskSerializer(tasks, many=True).data)

    def post(self, request):
        serializer = HousekeepingTaskSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        task = serializer.save()
        return Response(HousekeepingTaskSerializer(task).data, status=status.HTTP_201_CREATED)


class HousekeepingTaskUpdateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def patch(self, request, pk):
        task = get_object_or_404(HousekeepingTask, pk=pk)
        new_status = request.data.get('status', task.status)
        if new_status not in HousekeepingTask.Status.values:
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        updated = update_housekeeping_task_service(
            task=task,
            user=request.user,
            new_status=new_status,
            assigned_to_id=request.data.get('assigned_to'),
        )
        return Response(HousekeepingTaskSerializer(updated).data)


class MaintenanceTicketListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def get(self, request):
        tickets = list_maintenance_tickets_selector(request.query_params.get('status'))
        return Response(MaintenanceTicketSerializer(tickets, many=True).data)

    def post(self, request):
        serializer = MaintenanceTicketSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = create_maintenance_ticket_service(user=request.user, validated_data=serializer.validated_data)
        return Response(MaintenanceTicketSerializer(ticket).data, status=status.HTTP_201_CREATED)


class MaintenanceTicketUpdateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'FrontDesk', 'HK']

    def patch(self, request, pk):
        ticket = get_object_or_404(MaintenanceTicket, pk=pk)
        new_status = request.data.get('status')
        if new_status not in MaintenanceTicket.Status.values:
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        updated = update_maintenance_ticket_service(ticket=ticket, new_status=new_status)
        return Response(MaintenanceTicketSerializer(updated).data)


class SupplierListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant']

    def get(self, request):
        return Response(SupplierSerializer(list_suppliers_selector(), many=True).data)

    def post(self, request):
        serializer = SupplierSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class InventoryItemListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant', 'Chef', 'HK']

    def get(self, request):
        low_only = request.query_params.get('low_stock') == 'true'
        return Response(InventoryItemSerializer(list_inventory_items_selector(low_only), many=True).data)

    def post(self, request):
        if request.user.role not in ('Admin', 'GM', 'Accountant'):
            return Response({'detail': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = InventoryItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class StockMovementListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant', 'Chef', 'HK']

    def get(self, request):
        return Response(StockMovementSerializer(list_stock_movements_selector(), many=True).data)

    def post(self, request):
        serializer = RecordStockMovementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        movement = record_stock_movement_service(request=request, data=serializer.validated_data)
        return Response(StockMovementSerializer(movement).data, status=status.HTTP_201_CREATED)


class PurchaseOrderListCreateView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant']

    def get(self, request):
        return Response(PurchaseOrderSerializer(list_purchase_orders_selector(), many=True).data)

    def post(self, request):
        serializer = CreatePurchaseOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        po = create_purchase_order_service(request=request, data=serializer.validated_data)
        return Response(PurchaseOrderSerializer(po).data, status=status.HTTP_201_CREATED)


class PurchaseOrderActionView(APIView):
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM', 'Accountant']

    def post(self, request, pk):
        new_status = request.data.get('status')
        po = transition_purchase_order_service(request=request, po_id=pk, new_status=new_status)
        return Response(PurchaseOrderSerializer(po).data)


class AuditLogListView(APIView):
    """সিকিউরিটি: শুধু Admin ও GM অডিট লগ দেখতে পারবে।"""
    permission_classes = [HasStaffRole]
    allowed_roles = ['Admin', 'GM']

    def get(self, request):
        logs = list_audit_logs_selector(
            action=request.query_params.get('action'),
            table_name=request.query_params.get('table'),
        )
        return Response(AuditLogSerializer(logs, many=True).data)
