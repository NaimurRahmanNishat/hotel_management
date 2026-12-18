// src/app/(guest)/guest/bookings/page.tsx
'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLogoutMutation } from '@/redux/api/authApi';
import {
  useCancelBookingMutation,
  useCreateBookingMutation,
  useGetBookingsQuery,
} from '@/redux/api/bookingsApi';
import { useGetPublicCatalogQuery } from '@/redux/api/roomsApi';
import { useAppSelector } from '@/redux/hooks';

const GuestBookingsPage = () => {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const [logout, { isLoading: loggingOut }] = useLogoutMutation();

  const { data: roomTypes = [] } = useGetPublicCatalogQuery();
  const { data: myBookingsData } = useGetBookingsQuery();
  const myBookings = myBookingsData?.results ?? [];
  const [createBooking, { isLoading }] = useCreateBookingMutation();
  const [cancelBooking] = useCancelBookingMutation();

  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    guest_full_name: '',
    guest_phone: '',
    room_type_id: '',
    rate_plan_id: '',
    check_in_date: '',
    check_out_date: '',
    promo_code: '',
  });

  const selectedRT = roomTypes.find((rt) => rt.id === Number(form.room_type_id));

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await createBooking({
        guest_full_name: form.guest_full_name,
        guest_phone: form.guest_phone,
        room_type_id: Number(form.room_type_id),
        rate_plan_id: Number(form.rate_plan_id),
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
        promo_code: form.promo_code || undefined,
      }).unwrap();
      setMsg(`Reservation Created! Ref: ${res.booking_ref}`);
      setForm({
        guest_full_name: '',
        guest_phone: '',
        room_type_id: '',
        rate_plan_id: '',
        check_in_date: '',
        check_out_date: '',
        promo_code: '',
      });
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: unknown } };
      setMsg(typeof apiErr?.data?.detail === 'string' ? apiErr.data.detail : 'Booking failed.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:p-6">
      {/* Responsive Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-amber-400 sm:text-2xl">My Hotel Stays</h1>
          <p className="mt-1 break-all text-xs text-slate-400 sm:text-sm">
            Signed in as Guest: <span className="text-slate-200">{user?.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <Link
            href="/"
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-amber-400 sm:text-sm"
          >
            Home
          </Link>
          <Link
            href="/rooms"
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-white hover:border-amber-400 sm:text-sm"
          >
            Browse Suites
          </Link>
          <button
            onClick={() => logout().then(() => router.push('/login'))}
            disabled={loggingOut}
            className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 sm:text-sm"
          >
            {loggingOut ? 'Signing out...' : 'Logout'}
          </button>
        </div>
      </div>

      {/* Online Booking Form */}
      <form
        onSubmit={handleBook}
        className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6 md:grid-cols-3"
      >
        <h2 className="text-lg font-semibold text-white md:col-span-3">Book a Room</h2>

        <input
          required
          placeholder="Your Full Name"
          value={form.guest_full_name}
          onChange={(e) => setForm({ ...form, guest_full_name: e.target.value })}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white"
        />
        <input
          required
          placeholder="Phone (+88017...)"
          value={form.guest_phone}
          onChange={(e) => setForm({ ...form, guest_phone: e.target.value })}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white"
        />
        <input
          placeholder="Promo Code (Optional)"
          value={form.promo_code}
          onChange={(e) => setForm({ ...form, promo_code: e.target.value })}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white"
        />

        <select
          required
          value={form.room_type_id}
          onChange={(e) => setForm({ ...form, room_type_id: e.target.value, rate_plan_id: '' })}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white"
        >
          <option value="">Select Suite</option>
          {roomTypes.map((rt) => (
            <option key={rt.id} value={rt.id}>
              {rt.name}
            </option>
          ))}
        </select>

        <select
          required
          disabled={!form.room_type_id}
          value={form.rate_plan_id}
          onChange={(e) => setForm({ ...form, rate_plan_id: e.target.value })}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-white disabled:opacity-50"
        >
          <option value="">
            {!form.room_type_id
              ? 'Select a Suite First'
              : selectedRT?.rate_plans.length
                ? 'Select Rate Plan'
                : 'No Rate Plans Available'}
          </option>
          {selectedRT?.rate_plans.map((rp) => (
            <option key={rp.id} value={rp.id}>
              {rp.name} (৳{rp.rate_amount}/night)
            </option>
          ))}
        </select>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400 sm:hidden">Check-In</label>
            <input
              type="date"
              required
              value={form.check_in_date}
              onChange={(e) => setForm({ ...form, check_in_date: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400 sm:hidden">Check-Out</label>
            <input
              type="date"
              required
              value={form.check_out_date}
              onChange={(e) => setForm({ ...form, check_out_date: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs text-white"
            />
          </div>
        </div>

        <button
          disabled={isLoading}
          className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50 md:col-span-3"
        >
          {isLoading ? 'Reserving...' : 'Reserve Now'}
        </button>

        {msg && <p className="text-sm text-amber-300 md:col-span-3">{msg}</p>}
      </form>

      {/* My Bookings List */}
      <div className="space-y-3">
        {myBookings.map((b) => (
          <div
            key={b.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <p className="font-mono font-bold text-amber-400">{b.booking_ref}</p>
              <p className="text-sm text-slate-300">
                {b.booking_rooms[0]?.room_type_name} (Room {b.booking_rooms[0]?.room_number}) •{' '}
                {b.booking_rooms[0]?.check_in_date} → {b.booking_rooms[0]?.check_out_date}
              </p>
              <p className="text-xs text-slate-400">
                Estimated Total: ৳{b.total_estimated} • Status:{' '}
                <span className="text-white">{b.status}</span>
              </p>
            </div>
            {(b.status === 'Pending' || b.status === 'Confirmed') && (
              <button
                onClick={() => cancelBooking({ id: b.id })}
                className="self-start rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/10 sm:self-center"
              >
                Cancel Booking
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default GuestBookingsPage;
