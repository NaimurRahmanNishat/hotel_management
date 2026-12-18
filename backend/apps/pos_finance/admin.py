# backend/apps/pos_finance/admin.py
from django.contrib import admin
from .models import (
    BanquetHall,
    EventBooking,
    Folio,
    FolioItem,
    MenuItem,
    Outlet,
    POSOrder,
    POSOrderItem,
    Payment,
    TaxRule,
)

admin.site.register([Outlet, MenuItem, TaxRule, Folio, POSOrder, POSOrderItem, BanquetHall, EventBooking, FolioItem, Payment])
