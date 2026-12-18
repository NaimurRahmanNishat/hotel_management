// src/app/(dashboard)/dashboard/page.tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { useEnable2FAMutation, useSetup2FAMutation } from '@/redux/api/authApi';
import { useGetExecutiveDashboardQuery } from '@/redux/api/posFinanceApi';
import { useAppSelector } from '@/redux/hooks';

const DashboardHomePage = () => {
  const { user } = useAppSelector((state) => state.auth);
  const isExecutive = Boolean(user && ['Admin', 'GM'].includes(user.role));

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const { data: execData, isLoading: loadingExec } = useGetExecutiveDashboardQuery(selectedYear, {
    skip: !isExecutive,
  });

  // 2FA States
  const [setup2FA] = useSetup2FAMutation();
  const [enable2FA] = useEnable2FAMutation();
  const [otpAuthUrl, setOtpAuthUrl] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSetup2FA = async () => {
    setStatusMsg('');
    try {
      const res = await setup2FA().unwrap();
      setOtpAuthUrl(res.otpauth_url);
    } catch {
      setStatusMsg('Could not initialize 2FA setup.');
    }
  };

  const handleEnable2FA = async () => {
    try {
      await enable2FA({ code: otpCode }).unwrap();
      setOtpAuthUrl('');
      setOtpCode('');
      setStatusMsg('2FA Enabled Successfully!');
    } catch {
      setStatusMsg('Invalid 6-digit OTP code.');
    }
  };

  const maxMonthlyVal = Math.max(
    1,
    ...(execData?.monthly_revenue.map((m) => Math.max(m.collected_revenue, m.pos_sales)) || [1])
  );

  const mixTotal = execData
    ? Math.max(1, execData.revenue_mix.rooms + execData.revenue_mix.pos + execData.revenue_mix.banquet)
    : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {isExecutive ? 'Executive Command Center' : `${user?.role} Workspace`}
          </h1>
          <p className="text-sm text-slate-400">
            Real-time 5-Star Operations, Revenue Analytics &amp; Security Overview
          </p>
        </div>

        {isExecutive && (
          <div className="flex items-center gap-3">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((yr) => (
                <option key={yr} value={yr}>
                  Fiscal Year {yr}
                </option>
              ))}
            </select>
            <Link
              href="/front-desk/bookings"
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              + New Booking
            </Link>
          </div>
        )}
      </div>

      {/* EXECUTIVE ANALYTICS FOR ADMIN & GM */}
      {isExecutive && (
        <>
          {loadingExec || !execData ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
                />
              ))}
            </div>
          ) : (
            <>
              {/* 1. TOP KPI CARDS */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-linear-to-br from-slate-900 to-emerald-950/20 p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Total Revenue Collected
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-emerald-400">
                    ৳{Number(execData.kpis.net_revenue_collected).toLocaleString()}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Receivable Due:{' '}
                    <span className="text-red-400">
                      ৳{Number(execData.kpis.outstanding_receivables).toLocaleString()}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-linear-to-br from-slate-900 to-amber-950/20 p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Hotel Occupancy Rate
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-amber-400">
                    {execData.kpis.occupancy_rate}%
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    {execData.kpis.occupied_rooms} Occupied • {execData.kpis.vacant_rooms} Vacant •{' '}
                    {execData.kpis.ooo_rooms} OOO
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    POS &amp; Dining Sales
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-sky-400">
                    ৳{Number(execData.kpis.pos_total_sales).toLocaleString()}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Active Reservations: {execData.kpis.active_bookings_count} • Open Folios:{' '}
                    {execData.kpis.open_folios_count}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Operations &amp; Alerts
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-white">
                    {execData.kpis.active_staff_count}{' '}
                    <span className="text-sm font-normal text-slate-400">Active Staff</span>
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    HK Pending: <span className="text-amber-300">{execData.kpis.pending_hk_tasks}</span>{' '}
                    • Low Stock: <span className="text-red-400">{execData.kpis.low_stock_alerts}</span>
                  </p>
                </div>
              </div>

              {/* 2. MONTHLY REVENUE CHART + REVENUE MIX */}
              <div className="grid gap-6 lg:grid-cols-3">
                {/* 12-Month Revenue Bar Chart */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        Monthly Revenue Overview ({execData.year})
                      </h2>
                      <p className="text-xs text-slate-400">
                        Collected Payments vs POS Dining &amp; Spa Sales
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Collected Revenue
                      </span>
                      <span className="flex items-center gap-1.5 text-amber-400">
                        <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> POS Sales
                      </span>
                    </div>
                  </div>

                  {/* Interactive Bar Chart */}
                  <div className="mt-8 flex h-60 items-end justify-between gap-2 border-b border-slate-800 pb-2">
                    {execData.monthly_revenue.map((m) => {
                      const revHeight = Math.max(
                        4,
                        Math.round((m.collected_revenue / maxMonthlyVal) * 100)
                      );
                      const posHeight = Math.max(
                        4,
                        Math.round((m.pos_sales / maxMonthlyVal) * 100)
                      );

                      return (
                        <div
                          key={m.month}
                          className="group relative flex h-full flex-1 flex-col items-center justify-end"
                        >
                          {/* Hover Tooltip */}
                          <div className="pointer-events-none absolute -top-12 z-10 hidden whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[10px] shadow-xl group-hover:block">
                            <p className="font-bold text-white">{m.month}</p>
                            <p className="text-emerald-400">
                              Rev: ৳{m.collected_revenue.toLocaleString()}
                            </p>
                            <p className="text-amber-400">POS: ৳{m.pos_sales.toLocaleString()}</p>
                          </div>

                          <div className="flex h-full w-full items-end justify-center gap-1">
                            <div
                              style={{ height: `${m.collected_revenue > 0 ? revHeight : 2}%` }}
                              className="w-2.5 rounded-t bg-emerald-500/80 transition-all duration-300 group-hover:bg-emerald-400 sm:w-3.5"
                            />
                            <div
                              style={{ height: `${m.pos_sales > 0 ? posHeight : 2}%` }}
                              className="w-2.5 rounded-t bg-amber-500/80 transition-all duration-300 group-hover:bg-amber-400 sm:w-3.5"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                    {execData.monthly_revenue.map((m) => (
                      <span key={m.month} className="flex-1 text-center">
                        {m.month}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Revenue Breakdown by Department */}
                <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-6">
                  <div>
                    <h2 className="text-lg font-bold text-white">Revenue Mix by Source</h2>
                    <p className="text-xs text-slate-400">
                      Estimated contribution across hotel divisions
                    </p>

                    <div className="mt-6 space-y-5">
                      {[
                        {
                          label: 'Rooms & Suites',
                          val: execData.revenue_mix.rooms,
                          color: 'bg-amber-500',
                        },
                        {
                          label: 'POS Dining & Spa',
                          val: execData.revenue_mix.pos,
                          color: 'bg-sky-500',
                        },
                        {
                          label: 'Banquet & Events',
                          val: execData.revenue_mix.banquet,
                          color: 'bg-emerald-500',
                        },
                      ].map((row) => {
                        const pct = Math.round((row.val / mixTotal) * 100);
                        return (
                          <div key={row.label}>
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-300">{row.label}</span>
                              <span className="font-semibold text-white">
                                ৳{row.val.toLocaleString()} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-800">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full rounded-full ${row.color}`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-800 pt-4 text-xs">
                    <Link
                      href="/finance/reports"
                      className="rounded-lg border border-slate-700 py-2 text-center text-slate-300 hover:border-amber-400"
                    >
                      Finance Summary
                    </Link>
                    <Link
                      href="/admin/audit-logs"
                      className="rounded-lg border border-slate-700 py-2 text-center text-slate-300 hover:border-amber-400"
                    >
                      Full Audit Trail
                    </Link>
                  </div>
                </div>
              </div>

              {/* 3. RECENT BOOKINGS & SECURITY AUDIT TRAIL */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-bold text-white">Recent Reservations</h2>
                    <Link href="/front-desk/bookings" className="text-xs text-amber-400 hover:underline">
                      View All →
                    </Link>
                  </div>
                  <div className="space-y-2.5">
                    {execData.recent_bookings.length === 0 ? (
                      <p className="text-xs text-slate-500">No reservations yet.</p>
                    ) : (
                      execData.recent_bookings.map((b) => (
                        <Link
                          key={b.id}
                          href={`/front-desk/bookings/${b.id}`}
                          className="flex items-center justify-between rounded-xl bg-slate-800/60 p-3 text-xs transition hover:bg-slate-800"
                        >
                          <div>
                            <span className="font-mono font-bold text-amber-400">
                              {b.booking_ref}
                            </span>
                            <span className="ml-2 text-slate-200">{b.guest__full_name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-white">৳{b.total_estimated}</span>
                            <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                              {b.status}
                            </span>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-bold text-white">Recent Security Audit Events</h2>
                    <Link href="/admin/audit-logs" className="text-xs text-amber-400 hover:underline">
                      Inspect Logs →
                    </Link>
                  </div>
                  <div className="space-y-2.5">
                    {execData.recent_audits.length === 0 ? (
                      <p className="text-xs text-slate-500">No audit events recorded yet.</p>
                    ) : (
                      execData.recent_audits.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between rounded-xl bg-slate-800/60 p-3 text-xs"
                        >
                          <div>
                            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                              {a.action}
                            </span>
                            <span className="ml-2 font-mono text-slate-300">{a.table_name}</span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {a.user__email || 'System'} • {a.ip_address || '-'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* 4. ACCOUNT SECURITY (2FA) CARD */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-amber-400">
              Account Security — Two-Factor Authentication (2FA)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Status:{' '}
              <span className={user?.is_2fa_enabled ? 'text-emerald-400' : 'text-yellow-400'}>
                {user?.is_2fa_enabled ? 'Active & Protected ✓' : 'Not Enabled (Recommended)'}
              </span>
            </p>
          </div>

          {!user?.is_2fa_enabled && !otpAuthUrl && (
            <button
              onClick={handleSetup2FA}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              Enable 2FA Security
            </button>
          )}
        </div>

        {otpAuthUrl && (
          <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-slate-800 pt-5">
            <div className="rounded-xl bg-white p-2.5">
              <QRCodeSVG value={otpAuthUrl} size={140} />
            </div>
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Scan QR with Google Authenticator or enter key:{' '}
                <span className="font-mono text-amber-300">
                  {new URL(otpAuthUrl).searchParams.get('secret')}
                </span>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit OTP"
                  className="w-36 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                />
                <button
                  onClick={handleEnable2FA}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {statusMsg && <p className="mt-3 text-xs text-amber-300">{statusMsg}</p>}
      </div>
    </div>
  );
};

export default DashboardHomePage;
