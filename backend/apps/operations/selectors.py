# backend/apps/operations/selectors.py
from .models import AuditLog, HousekeepingTask, InventoryItem, MaintenanceTicket, PurchaseOrder, StockMovement, Supplier


def list_housekeeping_tasks_selector(status_filter: str | None = None):
    qs = HousekeepingTask.objects.select_related('room', 'assigned_to', 'inspected_by').order_by('-updated_at')
    if status_filter:
        qs = qs.filter(status=status_filter)
    return qs


def list_maintenance_tickets_selector(status_filter: str | None = None):
    qs = MaintenanceTicket.objects.select_related('room', 'reported_by', 'assigned_to').order_by('-id')
    if status_filter:
        qs = qs.filter(status=status_filter)
    return qs


def list_inventory_items_selector(low_stock_only: bool = False):
    qs = InventoryItem.objects.all().order_by('category', 'name')
    if low_stock_only:
        from django.db.models import F
        qs = qs.filter(current_stock__lte=F('reorder_level'))
    return qs


def list_suppliers_selector():
    return Supplier.objects.all().order_by('name')


def list_purchase_orders_selector():
    return (
        PurchaseOrder.objects
        .select_related('supplier', 'ordered_by', 'approved_by')
        .prefetch_related('items__item')
        .order_by('-order_date')
    )


def list_stock_movements_selector():
    return StockMovement.objects.select_related('item', 'handled_by').order_by('-timestamp')[:100]


def list_audit_logs_selector(action: str | None = None, table_name: str | None = None):
    qs = AuditLog.objects.select_related('user').order_by('-timestamp')
    if action:
        qs = qs.filter(action=action)
    if table_name:
        qs = qs.filter(table_name__icontains=table_name)
    return qs[:200]
