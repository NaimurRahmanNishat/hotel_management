// src/components/layout/PublicNavbar.tsx
// src/components/layout/PublicNavbar.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/redux/hooks';

const navLinks = [
  { label: 'Suites & Rooms', href: '/rooms' },
  { label: 'Dining & Spa', href: '/dining-spa' },
  { label: 'Banquet Halls', href: '/banquet' },
  { label: 'Concierge', href: '/concierge' },
];

const PublicNavbar = () => {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  const portalHref =
    user?.user_type === 'STAFF' ? '/dashboard' : '/guest/bookings';
  const portalLabel =
    user?.user_type === 'STAFF' ? 'Staff ERP' : 'My Bookings';

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-amber-400 to-amber-600 font-bold text-slate-950 shadow-lg shadow-amber-500/20">
            G
          </div>
          <div>
            <span className="block text-sm font-bold tracking-[0.2em] text-amber-400">
              GRAND HOTEL
            </span>
            <span className="block text-[10px] tracking-[0.25em] text-slate-400">
              FIVE-STAR SANCTUARY
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
          {navLinks.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition ${
                  active ? 'font-semibold text-amber-400' : 'text-slate-300 hover:text-amber-400'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <Link
              href={portalHref}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-md shadow-amber-500/20 transition hover:bg-amber-400"
            >
              {portalLabel} →
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-400"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-md shadow-amber-500/20 transition hover:bg-amber-400"
              >
                Join VIP Portal
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-lg border border-slate-800 px-3 py-1.5 text-sm text-slate-300 md:hidden"
          aria-label="Toggle Menu"
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="space-y-3 border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden">
          {navLinks.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? 'bg-amber-500/15 font-semibold text-amber-400'
                    : 'text-slate-200 hover:bg-slate-900'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="flex flex-col gap-2 pt-2">
            {isAuthenticated && user ? (
              <Link
                href={portalHref}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg bg-amber-500 py-2.5 text-center text-sm font-semibold text-slate-950"
              >
                {portalLabel}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-slate-700 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Sign In (Guest / Staff)
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-amber-500 py-2.5 text-center text-sm font-semibold text-slate-950"
                >
                  Guest Registration
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default PublicNavbar;
