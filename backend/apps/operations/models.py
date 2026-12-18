# backend/apps/operations/models.py
import uuid
from django.core.exceptions import PermissionDenied
from django.db import models


class HousekeepingTask(models.Model):
    class TaskType(models.TextChoices):
        CHECKOUT_CLEAN = 'Checkout_Clean', 'Checkout Clean'
        DAILY_SERVICE = 'Daily_Service', 'Daily Service'
        TURNDOWN = 'Turndown', 'Turndown'
        DEEP_CLEAN = 'Deep_Clean', 'Deep Clean'

    class Status(models.TextChoices):
        PENDING = 'Pending', 'Pending'
        IN_PROGRESS = 'In_Progress', 'In Progress'
        CLEAN = 'Clean', 'Clean'
        INSPECTED = 'Inspected', 'Inspected'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room = models.ForeignKey('pms_rooms.Room', on_delete=models.PROTECT, related_name='housekeeping_tasks')
    assigned_to = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='hk_tasks'
    )
    inspected_by = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='hk_inspections'
    )
    task_type = models.CharField(max_length=30, choices=TaskType.choices)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'housekeeping_tasks'


class MaintenanceTicket(models.Model):
    class Priority(models.TextChoices):
        LOW = 'Low', 'Low'
        MEDIUM = 'Medium', 'Medium'
        HIGH = 'High', 'High'
        EMERGENCY = 'Emergency', 'Emergency'

    class Status(models.TextChoices):
        OPEN = 'Open', 'Open'
        IN_PROGRESS = 'In_Progress', 'In Progress'
        RESOLVED = 'Resolved', 'Resolved'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room = models.ForeignKey('pms_rooms.Room', on_delete=models.PROTECT, related_name='maintenance_tickets')
    reported_by = models.ForeignKey('accounts_hr.User', on_delete=models.PROTECT, related_name='reported_tickets')
    assigned_to = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='maintenance_tasks'
    )
    priority = models.CharField(max_length=20, choices=Priority.choices, default=Priority.MEDIUM)
    issue_summary = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'maintenance_tickets'


class Supplier(models.Model):
    name = models.CharField(max_length=150)
    contact_person = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    tax_id = models.CharField(max_length=60, blank=True)

    class Meta:
        db_table = 'suppliers'

    def __str__(self):
        return self.name


class InventoryItem(models.Model):
    class Category(models.TextChoices):
        MINIBAR = 'Minibar', 'Minibar'
        LINEN = 'Linen', 'Linen'
        TOILETRIES = 'Toiletries', 'Toiletries'
        KITCHEN_RAW = 'Kitchen_Raw', 'Kitchen Raw'
        ENGINEERING = 'Engineering', 'Engineering'

    class Unit(models.TextChoices):
        PCS = 'Pcs', 'Pcs'
        KG = 'Kg', 'Kg'
        LITER = 'Liter', 'Liter'
        BOX = 'Box', 'Box'

    sku = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=30, choices=Category.choices)
    unit = models.CharField(max_length=20, choices=Unit.choices)
    current_stock = models.IntegerField(default=0)
    reorder_level = models.PositiveIntegerField(default=10)

    class Meta:
        db_table = 'inventory_items'
        constraints = [
            models.CheckConstraint(condition=models.Q(current_stock__gte=0), name='inventory_stock_non_negative'),
        ]

    def __str__(self):
        return f'{self.sku} - {self.name}'


class PurchaseOrder(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'Draft', 'Draft'
        APPROVED = 'Approved', 'Approved'
        RECEIVED = 'Received', 'Received'
        CANCELLED = 'Cancelled', 'Cancelled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    po_number = models.CharField(max_length=40, unique=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name='purchase_orders')
    ordered_by = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.PROTECT, related_name='ordered_purchase_orders'
    )
    approved_by = models.ForeignKey(
        'accounts_hr.EmployeeProfile', on_delete=models.PROTECT, null=True, blank=True, related_name='approved_purchase_orders'
    )
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    order_date = models.DateField()

    class Meta:
        db_table = 'purchase_orders'


class PurchaseOrderItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.CASCADE, related_name='items')
    item = models.ForeignKey(InventoryItem, on_delete=models.PROTECT, related_name='po_items')
    quantity = models.PositiveIntegerField()
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        db_table = 'purchase_order_items'


class StockMovement(models.Model):
    class MovementType(models.TextChoices):
        PURCHASE_IN = 'Purchase_In', 'Purchase In'
        ROOM_ISSUE = 'Room_Issue', 'Room Issue'
        KITCHEN_ISSUE = 'Kitchen_Issue', 'Kitchen Issue'
        WASTAGE = 'Wastage', 'Wastage'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item = models.ForeignKey(InventoryItem, on_delete=models.PROTECT, related_name='movements')
    movement_type = models.CharField(max_length=20, choices=MovementType.choices)
    quantity = models.IntegerField()
    reference_note = models.CharField(max_length=255, blank=True)
    handled_by = models.ForeignKey('accounts_hr.EmployeeProfile', on_delete=models.PROTECT, related_name='stock_movements')
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'stock_movements'


class AuditLog(models.Model):
    class Action(models.TextChoices):
        CREATE = 'CREATE', 'CREATE'
        UPDATE = 'UPDATE', 'UPDATE'
        VOID = 'VOID', 'VOID'
        VIEW_PII = 'VIEW_PII', 'VIEW_PII'
        LOGIN_FAIL = 'LOGIN_FAIL', 'LOGIN_FAIL'
        LOGIN_SUCCESS = 'LOGIN_SUCCESS', 'LOGIN_SUCCESS'
        EXPORT = 'EXPORT', 'EXPORT'

    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey('accounts_hr.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    action = models.CharField(max_length=30, choices=Action.choices, db_index=True)
    table_name = models.CharField(max_length=100, db_index=True)
    record_id = models.CharField(max_length=100, db_index=True)
    old_and_new_data = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=500, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'audit_logs'
        ordering = ['-timestamp']

    def save(self, *args, **kwargs):
        if self.pk is not None:
            raise PermissionDenied('Audit logs are append-only and cannot be modified.')
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionDenied('Audit logs cannot be deleted.')
