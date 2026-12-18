// src/components/layout/DashboardTopbar.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLogoutMutation } from '@/redux/api/authApi';
import { useGetBookingsQuery } from '@/redux/api/bookingsApi';
import { useAppSelector } from '@/redux/hooks';

function readSeenIds(storageKey: string | null): string[] {
  if (typeof window === 'undefined' || !storageKey) return [];
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const DashboardTopbar = ({ onMenuClick }: { onMenuClick: () => void }) => {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const [logout, { isLoading }] = useLogoutMutation();
  const [profileOpen, setProfileOpen] = useState(false);

  const storageKey = user ? `hotel_seen_booking_ids_${user.id}` : null;
  const [seenIds, setSeenIds] = useState<string[]>(() => readSeenIds(storageKey));

  // Admin, GM ও FrontDesk-এর জন্য Pending বুকিং নোটিফিকেশন চেক
  const canViewBookings = Boolean(user && ['Admin', 'GM', 'FrontDesk'].includes(user.role));
  const { data: pendingBookingsData } = useGetBookingsQuery(
    { status: 'Pending', page_size: 10 },
    { skip: !canViewBookings, pollingInterval: 30000 }
  );
  const pendingBookings = pendingBookingsData?.results ?? [];

  // শুধু যেসব Pending বুকিং এখনো দেখা হয়নি, সেগুলোর সংখ্যা গুনবে
  const unreadBookings = pendingBookings.filter((b) => !seenIds.includes(b.id));
  const unreadCount = unreadBookings.length;

  const markPendingAsSeen = () => {
    if (!storageKey || pendingBookings.length === 0) return;
    const allIds = pendingBookings.map((b) => b.id);
    // সর্বশেষ ২০০টি আইডি ধরে রাখবে যাতে ব্রাউজার স্টোরেজ ভারী না হয়
    const merged = Array.from(new Set([...seenIds, ...allIds])).slice(-200);
    setSeenIds(merged);
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, JSON.stringify(merged));
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    router.push('/login');
  };

  return (
    <header className="relative z-20 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900/80 px-4 backdrop-blur sm:px-6">
      {/* Left: Mobile Menu & Role Badge */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-sm text-slate-300 lg:hidden"
          aria-label="Open Sidebar"
        >
          ☰
        </button>
        <span className="text-sm text-slate-400">
          Role:{' '}
          <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-400">
            {user?.role}
          </span>
        </span>
      </div>

      {/* Right: Notification Bell & Profile Menu */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Notification Icon -> ক্লিক করলে ব্যাজ রিমুভ হয়ে বুকিং পেজে যাবে */}
        {canViewBookings && (
          <Link
            href="/front-desk/bookings"
            onClick={markPendingAsSeen}
            title={
              unreadCount > 0
                ? `${unreadCount} new unread room booking(s)`
                : 'No new bookings'
            }
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/80 bg-slate-800/80 text-slate-300 transition hover:border-amber-400 hover:text-amber-400"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
              />
            </svg>

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950 shadow-lg">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        )}

        {/* Profile Icon & Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2.5 rounded-full border border-slate-700/80 bg-slate-800/80 py-1.5 pl-1.5 pr-3 transition hover:border-amber-400"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                />
              </svg>
            </div>
            <span className="hidden max-w-40 truncate text-xs font-medium text-slate-200 sm:block">
              {user?.email}
            </span>
            <span className="text-[10px] text-slate-400">▾</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-700 bg-slate-900 p-3 shadow-2xl">
              <div className="border-b border-slate-800 pb-3">
                <p className="truncate text-sm font-semibold text-white">{user?.email}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Role: <span className="text-amber-400">{user?.role}</span> • 2FA:{' '}
                  <span className={user?.is_2fa_enabled ? 'text-emerald-400' : 'text-yellow-400'}>
                    {user?.is_2fa_enabled ? 'On' : 'Off'}
                  </span>
                </p>
              </div>

              <div className="mt-2 space-y-1">
                <Link
                  href="/dashboard"
                  onClick={() => setProfileOpen(false)}
                  className="block rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  Control Center &amp; 2FA Settings
                </Link>
                {canViewBookings && (
                  <Link
                    href="/front-desk/bookings"
                    onClick={() => {
                      markPendingAsSeen();
                      setProfileOpen(false);
                    }}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    <span>New Room Bookings</span>
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                      {unreadCount}
                    </span>
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  disabled={isLoading}
                  className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                  {isLoading ? 'Signing out...' : 'Logout'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default DashboardTopbar;
