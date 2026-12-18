# backend/apps/pos_finance/selectors.py
from datetime import date
from decimal import Decimal
from django.db.models import Count, F, Sum
from django.db.models.functions import ExtractMonth
from apps.accounts_hr.models import EmployeeProfile
from apps.bookings.models import Booking
from .models import BanquetHall, EventBooking, Folio, MenuItem, Outlet, POSOrder, Payment, TaxRule
from apps.operations.models import AuditLog, HousekeepingTask, InventoryItem, MaintenanceTicket
from apps.pms_rooms.models import Room


def list_outlets_selector():
    return Outlet.objects.filter(is_active=True).order_by('name')


def list_menu_items_selector(outlet_id: int | None = None):
    qs = MenuItem.objects.select_related('outlet').filter(is_available=True)
    if outlet_id:
        qs = qs.filter(outlet_id=outlet_id)
    return qs.order_by('category', 'name')


def list_pos_orders_selector(kitchen_only: bool = False):
    qs = (
        POSOrder.objects
        .select_related('outlet', 'folio')
        .prefetch_related('items__menu_item')
        .order_by('-created_at')
    )
    if kitchen_only:
        qs = qs.filter(status__in=[POSOrder.Status.OPEN, POSOrder.Status.PREPARING, POSOrder.Status.BILLED_TO_ROOM])
    return qs


def list_folios_selector(status_filter: str | None = None):
    qs = Folio.objects.select_related('guest', 'booking').order_by('-id')
    if status_filter:
        qs = qs.filter(status=status_filter)
    return qs


def get_folio_detail_selector(folio_id):
    return (
        Folio.objects
        .select_related('guest', 'booking')
        .prefetch_related('items__posted_by', 'items__approved_by', 'payments__received_by')
        .filter(id=folio_id)
        .first()
    )


def get_finance_summary_selector():
    paid_sum = Payment.objects.filter(is_refund=False).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    refund_sum = Payment.objects.filter(is_refund=True).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
    charges_sum = Folio.objects.aggregate(total=Sum('total_charges'))['total'] or Decimal('0.00')
    open_folios = Folio.objects.filter(status=Folio.Status.OPEN).count()
    pos_sales = POSOrder.objects.exclude(status=POSOrder.Status.VOID).aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')

    return {
        'net_revenue_collected': str(paid_sum - refund_sum),
        'total_refunds': str(refund_sum),
        'total_folio_charges': str(charges_sum),
        'outstanding_receivables': str(max(Decimal('0.00'), charges_sum - (paid_sum - refund_sum))),
        'open_folios_count': open_folios,
        'pos_total_sales': str(pos_sales),
    }


def list_banquet_halls_selector():
    return BanquetHall.objects.all().order_by('name')


def list_event_bookings_selector():
    return EventBooking.objects.select_related('banquet_hall', 'guest', 'folio').order_by('-event_date')


def list_tax_rules_selector():
    return TaxRule.objects.all().order_by('applies_to', 'name')


def get_executive_dashboard_selector(year: int | None = None):
    target_year = year or date.today().year

    # 1. Monthly revenue
    monthly_payments = {
        row['month']: row['total']
        for row in (
            Payment.objects
            .filter(is_refund=False, paid_at__year=target_year)
            .annotate(month=ExtractMonth('paid_at'))
            .values('month')
            .annotate(total=Sum('amount'))
        )
    }
    monthly_pos = {
        row['month']: row['total']
        for row in (
            POSOrder.objects
            .exclude(status=POSOrder.Status.VOID)
            .filter(created_at__year=target_year)
            .annotate(month=ExtractMonth('created_at'))
            .values('month')
            .annotate(total=Sum('total_amount'))
        )
    }

    month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    monthly_revenue = []
    for idx, m_name in enumerate(month_names, start=1):
        rev = float(monthly_payments.get(idx) or Decimal('0.00'))
        pos = float(monthly_pos.get(idx) or Decimal('0.00'))
        monthly_revenue.append({
            'month': m_name,
            'collected_revenue': rev,
            'pos_sales': pos,
        })

    total_rooms = Room.objects.filter(is_active=True).count()
    occupied_rooms = Room.objects.filter(is_active=True, fo_status=Room.FOStatus.OCCUPIED).count()
    vacant_rooms = Room.objects.filter(is_active=True, fo_status=Room.FOStatus.VACANT).count()
    ooo_rooms = Room.objects.filter(is_active=True, fo_status=Room.FOStatus.OOO).count()
    occupancy_rate = round((occupied_rooms / total_rooms) * 100, 1) if total_rooms > 0 else 0

    summary = get_finance_summary_selector()
    room_bookings_est = Booking.objects.exclude(
        status__in=[Booking.Status.CANCELLED, Booking.Status.NO_SHOW]
    ).aggregate(total=Sum('total_estimated'))['total'] or Decimal('0.00')
    banquet_est = EventBooking.objects.exclude(
        status=EventBooking.Status.CANCELLED
    ).aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')

    pending_hk = HousekeepingTask.objects.exclude(status=HousekeepingTask.Status.INSPECTED).count()
    open_tickets = MaintenanceTicket.objects.exclude(status=MaintenanceTicket.Status.RESOLVED).count()
    low_stock_count = InventoryItem.objects.filter(current_stock__lte=F('reorder_level')).count()
    active_staff_count = EmployeeProfile.objects.filter(
        employment_status=EmployeeProfile.EmploymentStatus.ACTIVE
    ).count()
    active_bookings_count = Booking.objects.filter(
        status__in=[Booking.Status.CONFIRMED, Booking.Status.CHECKED_IN]
    ).count()

    recent_bookings = list(
        Booking.objects.select_related('guest')
        .order_by('-created_at')
        .values('id', 'booking_ref', 'guest__full_name', 'status', 'total_estimated', 'created_at')[:5]
    )
    recent_audits = list(
        AuditLog.objects.select_related('user')
        .order_by('-timestamp')
        .values('id', 'action', 'table_name', 'user__email', 'ip_address', 'timestamp')[:5]
    )

    return {
        'year': target_year,
        'kpis': {
            **summary,
            'occupancy_rate': occupancy_rate,
            'total_rooms': total_rooms,
            'occupied_rooms': occupied_rooms,
            'vacant_rooms': vacant_rooms,
            'ooo_rooms': ooo_rooms,
            'active_bookings_count': active_bookings_count,
            'active_staff_count': active_staff_count,
            'pending_hk_tasks': pending_hk,
            'open_maintenance': open_tickets,
            'low_stock_alerts': low_stock_count,
        },
        'revenue_mix': {
            'rooms': float(room_bookings_est),
            'pos': float(summary['pos_total_sales']),
            'banquet': float(banquet_est),
        },
        'monthly_revenue': monthly_revenue,
        'recent_bookings': recent_bookings,
        'recent_audits': recent_audits,
    }
