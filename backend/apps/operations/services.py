# backend/apps/operations/services.py
import uuid
from decimal import Decimal
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from django.utils import timezone
from rest_framework import exceptions

from apps.accounts_hr.models import EmployeeProfile
from apps.bookings.services import write_audit_log
from apps.pms_rooms.models import Room
from apps.pms_rooms.services import invalidate_room_catalog_cache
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


def broadcast_hotel_event(event_type: str, payload: dict):
    try:
        channel_layer = get_channel_layer()
        if channel_layer:
            async_to_sync(channel_layer.group_send)(
                'hotel_staff_updates',
                {'type': 'hotel_event', 'event_type': event_type, 'payload': payload},
            )
    except Exception:
        pass


def _require_employee_profile(user) -> EmployeeProfile:
    profile = getattr(user, 'employee_profile', None)
    if not profile:
        raise exceptions.ValidationError(
            'Your account needs an Employee Profile (create one in HR -> Staff & Depts) to perform this action.'
        )
    return profile


@transaction.atomic
def update_housekeeping_task_service(*, task: HousekeepingTask, user, new_status: str, assigned_to_id=None) -> HousekeepingTask:
    if assigned_to_id is not None:
        task.assigned_to_id = assigned_to_id or None

    # শুধু Supervisor/FrontDesk/GM/Admin 'Inspected' মার্ক করতে পারবে
    if new_status == HousekeepingTask.Status.INSPECTED:
        task.inspected_by = getattr(user, 'employee_profile', None)

    task.status = new_status
    task.save()

    # রুমের hk_status সিঙ্ক করা
    hk_map = {
        HousekeepingTask.Status.PENDING: Room.HKStatus.DIRTY,
        HousekeepingTask.Status.IN_PROGRESS: Room.HKStatus.CLEANING,
        HousekeepingTask.Status.CLEAN: Room.HKStatus.CLEAN,
        HousekeepingTask.Status.INSPECTED: Room.HKStatus.INSPECTED,
    }
    task.room.hk_status = hk_map[new_status]
    task.room.save(update_fields=['hk_status'])

    broadcast_hotel_event('ROOM_HK_UPDATED', {'room_id': task.room_id, 'hk_status': task.room.hk_status})
    return task


@transaction.atomic
def create_maintenance_ticket_service(*, user, validated_data: dict) -> MaintenanceTicket:
    mark_ooo = validated_data.pop('mark_room_ooo', False)
    ticket = MaintenanceTicket.objects.create(reported_by=user, **validated_data)

    if mark_ooo:
        ticket.room.fo_status = Room.FOStatus.OOO
        ticket.room.save(update_fields=['fo_status'])
        invalidate_room_catalog_cache()
        broadcast_hotel_event('ROOM_FO_UPDATED', {'room_id': ticket.room_id, 'fo_status': Room.FOStatus.OOO})

    return ticket


@transaction.atomic
def update_maintenance_ticket_service(*, ticket: MaintenanceTicket, new_status: str) -> MaintenanceTicket:
    ticket.status = new_status
    if new_status == MaintenanceTicket.Status.RESOLVED:
        ticket.resolved_at = timezone.now()
        if ticket.room.fo_status == Room.FOStatus.OOO:
            ticket.room.fo_status = Room.FOStatus.VACANT
            ticket.room.save(update_fields=['fo_status'])
            invalidate_room_catalog_cache()
    ticket.save()
    return ticket


@transaction.atomic
def record_stock_movement_service(*, request, data: dict) -> StockMovement:
    profile = _require_employee_profile(request.user)
    item = InventoryItem.objects.select_for_update().filter(id=data['item_id']).first()
    if not item:
        raise exceptions.NotFound('Inventory item not found.')

    qty = data['quantity']
    mtype = data['movement_type']

    if mtype == StockMovement.MovementType.PURCHASE_IN:
        item.current_stock += qty
    else:
        if item.current_stock < qty:
            raise exceptions.ValidationError(f'Insufficient stock for {item.name}. Available: {item.current_stock}')
        item.current_stock -= qty

    item.save(update_fields=['current_stock'])

    movement = StockMovement.objects.create(
        item=item,
        movement_type=mtype,
        quantity=qty if mtype == StockMovement.MovementType.PURCHASE_IN else -qty,
        reference_note=data.get('reference_note', ''),
        handled_by=profile,
    )
    return movement


@transaction.atomic
def create_purchase_order_service(*, request, data: dict) -> PurchaseOrder:
    profile = _require_employee_profile(request.user)
    supplier = Supplier.objects.filter(id=data['supplier_id']).first()
    if not supplier:
        raise exceptions.NotFound('Supplier not found.')

    total_cost = Decimal('0.00')
    po = PurchaseOrder.objects.create(
        po_number=f"PO-{timezone.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
        supplier=supplier,
        ordered_by=profile,
        order_date=data['order_date'],
        status=PurchaseOrder.Status.DRAFT,
    )

    po_items = []
    for entry in data['items']:
        item = InventoryItem.objects.filter(id=entry['item_id']).first()
        if not item:
            raise exceptions.ValidationError(f"Inventory item {entry['item_id']} not found.")
        line_cost = Decimal(entry['quantity']) * entry['unit_cost']
        total_cost += line_cost
        po_items.append(
            PurchaseOrderItem(
                purchase_order=po,
                item=item,
                quantity=entry['quantity'],
                unit_cost=entry['unit_cost'],
            )
        )

    PurchaseOrderItem.objects.bulk_create(po_items)
    po.total_cost = total_cost
    po.save(update_fields=['total_cost'])
    return po


@transaction.atomic
def transition_purchase_order_service(*, request, po_id, new_status: str) -> PurchaseOrder:
    po = PurchaseOrder.objects.select_for_update().prefetch_related('items__item').filter(id=po_id).first()
    if not po:
        raise exceptions.NotFound('Purchase Order not found.')

    if new_status == PurchaseOrder.Status.APPROVED:
        if request.user.role not in ('Admin', 'GM', 'Accountant'):
            raise exceptions.PermissionDenied('Only Admin, GM, or Accountant can approve Purchase Orders.')
        if po.status != PurchaseOrder.Status.DRAFT:
            raise exceptions.ValidationError('Only Draft POs can be approved.')
        po.approved_by = getattr(request.user, 'employee_profile', None)
        po.status = PurchaseOrder.Status.APPROVED
        po.save(update_fields=['approved_by', 'status'])

    elif new_status == PurchaseOrder.Status.RECEIVED:
        if po.status != PurchaseOrder.Status.APPROVED:
            raise exceptions.ValidationError('PO must be Approved before receiving stock.')
        profile = _require_employee_profile(request.user)
        for po_item in po.items.all():
            inv = InventoryItem.objects.select_for_update().get(id=po_item.item_id)
            inv.current_stock += po_item.quantity
            inv.save(update_fields=['current_stock'])
            StockMovement.objects.create(
                item=inv,
                movement_type=StockMovement.MovementType.PURCHASE_IN,
                quantity=po_item.quantity,
                reference_note=f'PO Received: {po.po_number}',
                handled_by=profile,
            )
        po.status = PurchaseOrder.Status.RECEIVED
        po.save(update_fields=['status'])

    elif new_status == PurchaseOrder.Status.CANCELLED:
        if po.status == PurchaseOrder.Status.RECEIVED:
            raise exceptions.ValidationError('Cannot cancel a received PO.')
        po.status = PurchaseOrder.Status.CANCELLED
        po.save(update_fields=['status'])

    write_audit_log(
        request=request,
        action=AuditLog.Action.UPDATE,
        table_name='purchase_orders',
        record_id=po.id,
        data={'po_number': po.po_number, 'new_status': po.status},
    )
    return po
