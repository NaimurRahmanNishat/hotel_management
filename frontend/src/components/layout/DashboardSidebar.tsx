// src/components/layout/DashboardSidebar.tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/redux/hooks';
import { StaffRole } from '@/redux/features/auth/authSlice';

interface NavItem {
  label: string;
  href: string;
  roles: StaffRole[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}


const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        href: '/dashboard',
        roles: ['Admin', 'GM', 'FrontDesk', 'HK', 'Chef', 'HR', 'Accountant'],
      },
    ],
  },
  {
    title: 'Front Desk & PMS',
    items: [
      { label: 'Room Rack', href: '/front-desk/room-rack', roles: ['Admin', 'GM', 'FrontDesk'] },
      { label: 'Bookings', href: '/front-desk/bookings', roles: ['Admin', 'GM', 'FrontDesk'] },
      { label: 'Guests CRM', href: '/front-desk/guests', roles: ['Admin', 'GM', 'FrontDesk'] },
      { label: 'Concierge', href: '/front-desk/concierge', roles: ['Admin', 'GM', 'FrontDesk'] },
    ],
  },
  {
    title: 'Housekeeping & Eng.',
    items: [
      { label: 'Cleaning Tasks', href: '/housekeeping/tasks', roles: ['Admin', 'GM', 'FrontDesk', 'HK'] },
      { label: 'Maintenance', href: '/housekeeping/maintenance', roles: ['Admin', 'GM', 'FrontDesk', 'HK'] },
    ],
  },
  {
    title: 'POS & Banquet',
    items: [
      { label: 'POS Terminal', href: '/pos/terminal', roles: ['Admin', 'GM', 'Chef', 'FrontDesk'] },
      { label: 'Kitchen (KOT)', href: '/pos/kitchen', roles: ['Admin', 'GM', 'Chef'] },
      { label: 'Banquet Events', href: '/pos/banquet', roles: ['Admin', 'GM', 'FrontDesk'] },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Guest Folios', href: '/finance/folios', roles: ['Admin', 'GM', 'Accountant'] },
      { label: 'Reports & Audit', href: '/finance/reports', roles: ['Admin', 'GM', 'Accountant'] },
    ],
  },
  {
    title: 'HR & Payroll',
    items: [
      { label: 'Staff & Depts', href: '/hr/employees', roles: ['Admin', 'GM', 'HR'] },
      { label: 'Shift Rosters', href: '/hr/rosters', roles: ['Admin', 'GM', 'HR'] },
      { label: 'Attendance', href: '/hr/attendance', roles: ['Admin', 'GM', 'HR'] },
      { label: 'Leave Requests', href: '/hr/leaves', roles: ['Admin', 'GM', 'HR'] },
      { label: 'Payroll (10% SC)', href: '/hr/payrolls', roles: ['Admin', 'GM', 'HR'] },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { label: 'Stock Items', href: '/inventory/items', roles: ['Admin', 'GM', 'Accountant', 'Chef', 'HK'] },
      { label: 'Purchase Orders', href: '/inventory/purchase-orders', roles: ['Admin', 'GM', 'Accountant'] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Rooms & Rates', href: '/admin/rooms-setup', roles: ['Admin', 'GM'] },
      { label: 'Taxes & Promos', href: '/admin/tax-and-promos', roles: ['Admin', 'GM'] },
      { label: 'Outlets & Halls', href: '/admin/outlets-and-halls', roles: ['Admin', 'GM'] },
      { label: 'Security Audit Logs', href: '/admin/audit-logs', roles: ['Admin', 'GM'] },
    ],
  },
];



const DashboardSidebar = ({isOpen, onClose}: {isOpen: boolean; onClose: () => void}) => {
  const pathname = usePathname();
  const { user } = useAppSelector((state) => state.auth);
  const userRole = user?.role;

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link href="/dashboard" className="text-lg font-bold tracking-wide text-amber-400">
            GRAND HOTEL <span className="text-xs font-normal text-slate-400">ERP</span>
          </Link>
          <button onClick={onClose} className="text-slate-400 lg:hidden">
            ✕
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-4">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => userRole && item.roles.includes(userRole)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title}>
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.title}
                </p>
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                          isActive
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  )
}

export default DashboardSidebar;
