# backend/apps/pos_finance/urls.py
from django.urls import path
from .views import (
    BanquetHallListCreateView,
    EventBookingListCreateView,
    ExecutiveDashboardView,
    FinanceSummaryReportView,
    FolioDetailView,
    FolioItemVoidView,
    FolioListView,
    FolioPaymentCreateView,
    MenuItemListCreateView,
    OutletListCreateView,
    POSOrderListCreateView,
    POSOrderStatusUpdateView,
    PublicBanquetHallsView,
    PublicDiningSpaCatalogView,
    TaxRuleListCreateView,
)

urlpatterns = [
    path('outlets/', OutletListCreateView.as_view(), name='pos-outlets'),
    path('menu-items/', MenuItemListCreateView.as_view(), name='pos-menu-items'),
    path('orders/', POSOrderListCreateView.as_view(), name='pos-orders'),
    path('orders/<uuid:pk>/status/', POSOrderStatusUpdateView.as_view(), name='pos-order-status'),

    path('taxes/', TaxRuleListCreateView.as_view(), name='tax-rules'),
    path('folios/', FolioListView.as_view(), name='folios-list'),
    path('folios/<uuid:pk>/', FolioDetailView.as_view(), name='folio-detail'),
    path('folios/<uuid:folio_id>/payments/', FolioPaymentCreateView.as_view(), name='folio-payment'),
    path('folio-items/<uuid:item_id>/void/', FolioItemVoidView.as_view(), name='folio-item-void'),

    path('banquet/halls/', BanquetHallListCreateView.as_view(), name='banquet-halls'),
    path('banquet/events/', EventBookingListCreateView.as_view(), name='banquet-events'),
    path('reports/summary/', FinanceSummaryReportView.as_view(), name='finance-summary'),
    path('reports/executive/', ExecutiveDashboardView.as_view(), name='executive-dashboard'),
    path('public/dining-spa/', PublicDiningSpaCatalogView.as_view(), name='public-dining-spa'),
    path('public/banquet-halls/', PublicBanquetHallsView.as_view(), name='public-banquet-halls'),
]
