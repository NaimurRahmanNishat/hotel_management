# backend/apps/operations/admin.py
from django.contrib import admin
from .models import AuditLog, HousekeepingTask, InventoryItem, MaintenanceTicket, PurchaseOrder, PurchaseOrderItem, StockMovement, Supplier

admin.site.register([HousekeepingTask, MaintenanceTicket, Supplier, InventoryItem, PurchaseOrder, PurchaseOrderItem, StockMovement, AuditLog])
