# backend/apps/operations/urls.py
from django.urls import path
from .views import (
    AuditLogListView,
    HousekeepingTaskListCreateView,
    HousekeepingTaskUpdateView,
    InventoryItemListCreateView,
    MaintenanceTicketListCreateView,
    MaintenanceTicketUpdateView,
    PurchaseOrderActionView,
    PurchaseOrderListCreateView,
    StockMovementListCreateView,
    SupplierListCreateView,
)

urlpatterns = [
    path('housekeeping/', HousekeepingTaskListCreateView.as_view(), name='hk-tasks'),
    path('housekeeping/<uuid:pk>/', HousekeepingTaskUpdateView.as_view(), name='hk-task-update'),
    path('maintenance/', MaintenanceTicketListCreateView.as_view(), name='maintenance-tickets'),
    path('maintenance/<uuid:pk>/', MaintenanceTicketUpdateView.as_view(), name='maintenance-update'),
    path('suppliers/', SupplierListCreateView.as_view(), name='suppliers'),
    path('inventory/', InventoryItemListCreateView.as_view(), name='inventory-items'),
    path('stock-movements/', StockMovementListCreateView.as_view(), name='stock-movements'),
    path('purchase-orders/', PurchaseOrderListCreateView.as_view(), name='purchase-orders'),
    path('purchase-orders/<uuid:pk>/action/', PurchaseOrderActionView.as_view(), name='po-action'),
    path('audit-logs/', AuditLogListView.as_view(), name='audit-logs'),
]
