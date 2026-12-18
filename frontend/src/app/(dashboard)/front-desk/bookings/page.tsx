// src/app/(dashboard)/front-desk/bookings/page.tsx
'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import {
  useCreateBookingMutation,
  useGetBookingsQuery,
  useGetGuestsQuery,
  useLazyCheckAvailabilityQuery,
} from '@/redux/api/bookingsApi';
import { useGetRoomTypesQuery } from '@/redux/api/roomsApi';

const FrontDeskBookingsPage = () => {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [msg, setMsg] = useState('');

  const { data: bookingsData, isLoading, isFetching } = useGetBookingsQuery({
    status: statusFilter || undefined,
    search: search || undefined,
    page,
    page_size: pageSize,
  });

  const bookings = bookingsData?.results ?? [];
  const totalCount = bookingsData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const { data: guests = [] } = useGetGuestsQuery();
  const { data: roomTypes = [] } = useGetRoomTypesQuery();
  const [triggerAvailability, { data: availableRooms = [], isFetching: checkingAvail }] =
    useLazyCheckAvailabilityQuery();
  const [createBooking, { isLoading: creating }] = useCreateBookingMutation();

  const [form, setForm] = useState({
    guest_id: '',
    guest_full_name: '',
    guest_phone: '',
    room_type_id: '',
    room_id: '',
    rate_plan_id: '',
    check_in_date: '',
    check_out_date: '',
    promo_code: '',
    source: 'Walk-in',
  });

  const selectedRoomType = roomTypes.find((rt) => rt.id === Number(form.room_type_id));

  const handleCheckAvailability = () => {
    if (!form.check_in_date || !form.check_out_date) {
      setMsg('Select Check-In and Check-Out dates first.');
      return;
    }
    setMsg('');
    triggerAvailability({
      check_in: form.check_in_date,
      check_out: form.check_out_date,
      room_type_id: form.room_type_id ? Number(form.room_type_id) : undefined,
    });
  };

  const handleCreateBooking = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await createBooking({
        guest_id: form.guest_id || undefined,
        guest_full_name: form.guest_id ? undefined : form.guest_full_name,
        guest_phone: form.guest_id ? undefined : form.guest_phone,
        room_id: form.room_id ? Number(form.room_id) : undefined,
        room_type_id: form.room_type_id ? Number(form.room_type_id) : undefined,
        rate_plan_id: Number(form.rate_plan_id),
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
        promo_code: form.promo_code || undefined,
        source: form.source,
      }).unwrap();
      setMsg(`Booking Confirmed: ${res.booking_ref}`);
      setPage(1);
      setForm({
        guest_id: '',
        guest_full_name: '',
        guest_phone: '',
        room_type_id: '',
        room_id: '',
        rate_plan_id: '',
        check_in_date: '',
        check_out_date: '',
        promo_code: '',
        source: 'Walk-in',
      });
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: unknown } };
      setMsg(
        typeof apiErr?.data?.detail === 'string'
          ? apiErr.data.detail
          : 'Booking failed. Check dates, room availability, or phone (+880...).'
      );
    }
  };

  const startEntry = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endEntry = Math.min(page * pageSize, totalCount);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-amber-400">Front Desk Reservations</h1>
        {msg && (
          <span className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
            {msg}
          </span>
        )}
      </div>

      {/* Create Reservation Form */}
      <form
        onSubmit={handleCreateBooking}
        className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-4"
      >
        <h2 className="text-base font-semibold text-white md:col-span-4">New Reservation</h2>

        <select
          value={form.guest_id}
          onChange={(e) => setForm({ ...form, guest_id: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">-- New Walk-in Guest --</option>
          {guests.map((g) => (
            <option key={g.id} value={g.id}>
              {g.full_name} ({g.phone})
            </option>
          ))}
        </select>

        {!form.guest_id && (
          <>
            <input
              required
              placeholder="Guest Full Name"
              value={form.guest_full_name}
              onChange={(e) => setForm({ ...form, guest_full_name: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <input
              required
              placeholder="Phone (+88017...)"
              value={form.guest_phone}
              onChange={(e) => setForm({ ...form, guest_phone: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
          </>
        )}

        <select
          value={form.source}
          onChange={(e) => setForm({ ...form, source: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Walk-in">Walk-in</option>
          <option value="OTA">OTA (Booking.com)</option>
          <option value="Corporate">Corporate</option>
        </select>

        <input
          type="date"
          required
          value={form.check_in_date}
          onChange={(e) => setForm({ ...form, check_in_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="date"
          required
          value={form.check_out_date}
          onChange={(e) => setForm({ ...form, check_out_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />

        <select
          required
          value={form.room_type_id}
          onChange={(e) =>
            setForm({ ...form, room_type_id: e.target.value, rate_plan_id: '', room_id: '' })
          }
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Room Type</option>
          {roomTypes.map((rt) => (
            <option key={rt.id} value={rt.id}>
              {rt.name}
            </option>
          ))}
        </select>

        <select
          required
          value={form.rate_plan_id}
          onChange={(e) => setForm({ ...form, rate_plan_id: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Rate Plan</option>
          {selectedRoomType?.rate_plans.map((rp) => (
            <option key={rp.id} value={rp.id}>
              {rp.name} (৳{rp.rate_amount}/night)
            </option>
          ))}
        </select>

        <div className="flex gap-2 md:col-span-2">
          <button
            type="button"
            onClick={handleCheckAvailability}
            className="rounded-lg border border-amber-500/50 px-4 py-2 text-xs font-semibold text-amber-400 hover:bg-amber-500/10"
          >
            {checkingAvail ? 'Checking...' : 'Check Available Rooms'}
          </button>
          <select
            value={form.room_id}
            onChange={(e) => setForm({ ...form, room_id: e.target.value })}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
          >
            <option value="">Auto-assign Available Room</option>
            {availableRooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.room_number} ({r.hk_status})
              </option>
            ))}
          </select>
        </div>

        <input
          placeholder="Promo Code (Optional)"
          value={form.promo_code}
          onChange={(e) => setForm({ ...form, promo_code: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />

        <button
          type="submit"
          disabled={creating}
          className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          {creating ? 'Booking...' : 'Confirm Reservation'}
        </button>
      </form>

      {/* Filters & Page Size */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <input
            placeholder="Search Ref, Guest Name or Phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-72 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Checked_In">Checked In</option>
            <option value="Checked_Out">Checked Out</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          {isLoading ? (
            <p className="p-6 text-sm text-slate-400">Loading reservations...</p>
          ) : bookings.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No reservations found.</p>
          ) : (
            <table className={`w-full text-left text-sm transition ${isFetching ? 'opacity-60' : ''}`}>
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-4">Ref</th>
                  <th className="p-4">Guest</th>
                  <th className="p-4">Room(s)</th>
                  <th className="p-4">Dates</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-b border-slate-800/50">
                    <td className="p-4 font-mono text-amber-400">{b.booking_ref}</td>
                    <td className="p-4">
                      <div className="font-medium text-white">{b.guest_name}</div>
                      <div className="text-xs text-slate-400">{b.guest_phone}</div>
                    </td>
                    <td className="p-4">
                      {b.booking_rooms.map((br) => `Room ${br.room_number}`).join(', ')}
                    </td>
                    <td className="p-4 text-xs text-slate-300">
                      {b.booking_rooms[0]?.check_in_date} → {b.booking_rooms[0]?.check_out_date}
                    </td>
                    <td className="p-4 font-semibold">৳{b.total_estimated}</td>
                    <td className="p-4">
                      <span className="rounded bg-slate-800 px-2 py-1 text-xs">{b.status}</span>
                    </td>
                    <td className="p-4">
                      <Link
                        href={`/front-desk/bookings/${b.id}`}
                        className="rounded bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-400 hover:bg-amber-500/25"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/40 px-4 py-3 text-xs text-slate-400">
          <span>
            Showing <strong className="text-white">{startEntry}</strong>–
            <strong className="text-white">{endEntry}</strong> of{' '}
            <strong className="text-white">{totalCount}</strong> reservations
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!bookingsData?.previous || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-300 hover:border-amber-400 disabled:opacity-40"
            >
              ← Prev
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1)
              .slice(Math.max(0, page - 3), Math.min(totalPages, page + 2))
              .map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    pageNum === page
                      ? 'bg-amber-500 text-slate-950'
                      : 'border border-slate-700 text-slate-300 hover:border-amber-400'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

            <button
              type="button"
              disabled={!bookingsData?.next || page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-300 hover:border-amber-400 disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FrontDeskBookingsPage;
