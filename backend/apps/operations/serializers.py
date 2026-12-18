# backend/apps/operations/serializers.py
from rest_framework import serializers
from .models import (
    AuditLog,
    HousekeepingTask,
    InventoryItem,
    MaintenanceTicket,
    PurchaseOrder,
    PurchaseOrderItem,
    StockMovement,
    Supplier,
)


class HousekeepingTaskSerializer(serializers.ModelSerializer):
    room_number = serializers.CharField(source='room.room_number', read_only=True)
    floor = serializers.IntegerField(source='room.floor', read_only=True)
    assigned_to_code = serializers.CharField(source='assigned_to.employee_code', read_only=True, allow_null=True)
    inspected_by_code = serializers.CharField(source='inspected_by.employee_code', read_only=True, allow_null=True)

    class Meta:
        model = HousekeepingTask
        fields = [
            'id',
            'room',
            'room_number',
            'floor',
            'assigned_to',
            'assigned_to_code',
            'inspected_by',
            'inspected_by_code',
            'task_type',
            'status',
            'notes',
            'updated_at',
        ]


class MaintenanceTicketSerializer(serializers.ModelSerializer):
    room_number = serializers.CharField(source='room.room_number', read_only=True)
    reported_by_email = serializers.EmailField(source='reported_by.email', read_only=True)
    assigned_to_code = serializers.CharField(source='assigned_to.employee_code', read_only=True, allow_null=True)
    mark_room_ooo = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = MaintenanceTicket
        fields = [
            'id',
            'room',
            'room_number',
            'reported_by_email',
            'assigned_to',
            'assigned_to_code',
            'priority',
            'issue_summary',
            'status',
            'resolved_at',
            'mark_room_ooo',
        ]
        read_only_fields = ['id', 'resolved_at']


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = '__all__'


class InventoryItemSerializer(serializers.ModelSerializer):
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = InventoryItem
        fields = ['id', 'sku', 'name', 'category', 'unit', 'current_stock', 'reorder_level', 'is_low_stock']

    def get_is_low_stock(self, obj):
        return obj.current_stock <= obj.reorder_level


class StockMovementSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.name', read_only=True)
    handled_by_code = serializers.CharField(source='handled_by.employee_code', read_only=True)

    class Meta:
        model = StockMovement
        fields = [
            'id',
            'item',
            'item_name',
            'movement_type',
            'quantity',
            'reference_note',
            'handled_by_code',
            'timestamp',
        ]


class RecordStockMovementSerializer(serializers.Serializer):
    item_id = serializers.IntegerField()
    movement_type = serializers.ChoiceField(choices=StockMovement.MovementType.choices)
    quantity = serializers.IntegerField(min_value=1)
    reference_note = serializers.CharField(max_length=255, required=False, allow_blank=True)


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item.name', read_only=True)

    class Meta:
        model = PurchaseOrderItem
        fields = ['id', 'item', 'item_name', 'quantity', 'unit_cost']


class PurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    ordered_by_code = serializers.CharField(source='ordered_by.employee_code', read_only=True)
    approved_by_code = serializers.CharField(source='approved_by.employee_code', read_only=True, allow_null=True)
    items = PurchaseOrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = [
            'id',
            'po_number',
            'supplier',
            'supplier_name',
            'ordered_by_code',
            'approved_by_code',
            'total_cost',
            'status',
            'order_date',
            'items',
        ]


class CreatePurchaseOrderSerializer(serializers.Serializer):
    class POItemInput(serializers.Serializer):
        item_id = serializers.IntegerField()
        quantity = serializers.IntegerField(min_value=1)
        unit_cost = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0)

    supplier_id = serializers.IntegerField()
    order_date = serializers.DateField()
    items = POItemInput(many=True, min_length=1)


class AuditLogSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True, allow_null=True)

    class Meta:
        model = AuditLog
        fields = [
            'id',
            'user_email',
            'action',
            'table_name',
            'record_id',
            'old_and_new_data',
            'ip_address',
            'timestamp',
        ]
