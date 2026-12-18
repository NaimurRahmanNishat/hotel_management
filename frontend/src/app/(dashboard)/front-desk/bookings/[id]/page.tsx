// src/app/(dashboard)/front-desk/bookings/[id]/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  useAddStayingGuestMutation,
  useCancelBookingMutation,
  useCheckInBookingMutation,
  useCheckOutBookingMutation,
  useConfirmBookingMutation,
  useGetBookingDetailQuery,
} from '@/redux/api/bookingsApi';

const BookingDetailPage = () => {
  const params = useParams();
  const id = String(params.id);

  const { data: booking, isLoading } = useGetBookingDetailQuery(id);
  const [confirmBooking, { isLoading: confirming }] = useConfirmBookingMutation();
  const [checkIn, { isLoading: checkingIn }] = useCheckInBookingMutation();
  const [checkOut, { isLoading: checkingOut }] = useCheckOutBookingMutation();
  const [cancelBooking, { isLoading: cancelling }] = useCancelBookingMutation();
  const [addStayingGuest] = useAddStayingGuestMutation();

  const [msg, setMsg] = useState('');
  const [coGuest, setCoGuest] = useState({
    full_name: '',
    phone: '',
    id_doc_type: 'NID' as 'NID' | 'Passport',
    id_doc: '',
    is_primary_guest: true,
  });

  if (isLoading) return <p className="text-slate-400">Loading booking...</p>;
  if (!booking) return <p className="text-red-400">Booking not found.</p>;

  const primaryRoom = booking.booking_rooms[0];

  const handleAction = async (fn: () => Promise<unknown>, successText: string) => {
    setMsg('');
    try {
      await fn();
      setMsg(successText);
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: unknown } };
      setMsg(typeof apiErr?.data?.detail === 'string' ? apiErr.data.detail : 'Action failed.');
    }
  };

  const handleAddCoGuest = async (e: FormEvent) => {
    e.preventDefault();
    if (!primaryRoom) return;
    setMsg('');
    try {
      await addStayingGuest({ bookingRoomId: primaryRoom.id, ...coGuest }).unwrap();
      setCoGuest({
        full_name: '',
        phone: '',
        id_doc_type: 'NID',
        id_doc: '',
        is_primary_guest: false,
      });
      setMsg('Staying guest added & ID encrypted for Police Compliance!');
    } catch {
      setMsg('Failed to add staying guest.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/front-desk/bookings" className="text-sm text-amber-400 hover:underline">
        ← Back to Reservations
      </Link>

      {/* Booking Header & All Status Actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {booking.booking_ref}{' '}
            <span className="ml-2 rounded bg-amber-500/20 px-2.5 py-1 text-xs text-amber-300">
              {booking.status}
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Guest: {booking.guest_name} ({booking.guest_phone}) • Tier: {booking.guest_vip_tier} •
            Total: <span className="font-semibold text-white">৳{booking.total_estimated}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Pending -> Confirm / Check In / Cancel */}
          {booking.status === 'Pending' && (
            <button
              disabled={confirming}
              onClick={() =>
                handleAction(() => confirmBooking(booking.id).unwrap(), 'Booking Confirmed!')
              }
              className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              {confirming ? 'Confirming...' : 'Confirm Booking'}
            </button>
          )}

          {(booking.status === 'Pending' || booking.status === 'Confirmed') && (
            <>
              <button
                disabled={checkingIn}
                onClick={() =>
                  handleAction(() => checkIn(booking.id).unwrap(), 'Checked In! Folio Opened.')
                }
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {checkingIn ? 'Checking In...' : 'Check In'}
              </button>

              {booking.status === 'Confirmed' && (
                <button
                  disabled={cancelling}
                  onClick={() =>
                    handleAction(
                      () => cancelBooking({ id: booking.id, no_show: true }).unwrap(),
                      'Marked as No-Show. Room released.'
                    )
                  }
                  className="rounded-lg border border-amber-500/40 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500/10"
                >
                  Mark No-Show
                </button>
              )}

              <button
                disabled={cancelling}
                onClick={() =>
                  handleAction(
                    () => cancelBooking({ id: booking.id, no_show: false }).unwrap(),
                    'Booking Cancelled. Room released.'
                  )
                }
                className="rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10"
              >
                Cancel
              </button>
            </>
          )}

          {/* Checked_In -> Check Out / Corporate Due / Folio */}
          {booking.status === 'Checked_In' && (
            <>
              <button
                disabled={checkingOut}
                onClick={() =>
                  handleAction(
                    () => checkOut({ id: booking.id, allow_corporate_due: false }).unwrap(),
                    'Checked Out! Housekeeping task created.'
                  )
                }
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {checkingOut ? 'Checking Out...' : 'Check Out'}
              </button>
              <button
                disabled={checkingOut}
                onClick={() =>
                  handleAction(
                    () => checkOut({ id: booking.id, allow_corporate_due: true }).unwrap(),
                    'Checked Out with Corporate Due!'
                  )
                }
                className="rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-300 hover:border-amber-400"
              >
                Corporate Due Check Out
              </button>
            </>
          )}

          {booking.folio_id && (
            <Link
              href={`/finance/folios/${booking.folio_id}`}
              className="rounded-lg border border-amber-500/40 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500/10"
            >
              View Guest Folio
            </Link>
          )}
        </div>
      </div>

      {/* Lifecycle Stepper */}
      <div className="grid grid-cols-4 gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center text-xs">
        {['Pending', 'Confirmed', 'Checked_In', 'Checked_Out'].map((step) => {
          const isCurrent = booking.status === step;
          return (
            <div
              key={step}
              className={`rounded-lg py-2 font-semibold ${
                isCurrent
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800/70 text-slate-400'
              }`}
            >
              {step.replace('_', ' ')}
            </div>
          );
        })}
      </div>

      {msg && (
        <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-300">
          {msg}
        </div>
      )}

      {/* Police Compliance Co-Guests */}
      {primaryRoom && (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-amber-400">
            Room {primaryRoom.room_number} ({primaryRoom.room_type_name}) — Staying Guests (Police
            Compliance)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Stay Dates: {primaryRoom.check_in_date} → {primaryRoom.check_out_date} • Nightly Rate: ৳
            {primaryRoom.nightly_rate}
          </p>

          <form onSubmit={handleAddCoGuest} className="mt-4 grid gap-3 md:grid-cols-5">
            <input
              required
              placeholder="Full Name"
              value={coGuest.full_name}
              onChange={(e) => setCoGuest({ ...coGuest, full_name: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <input
              placeholder="Phone"
              value={coGuest.phone}
              onChange={(e) => setCoGuest({ ...coGuest, phone: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <select
              value={coGuest.id_doc_type}
              onChange={(e) =>
                setCoGuest({ ...coGuest, id_doc_type: e.target.value as 'NID' | 'Passport' })
              }
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            >
              <option value="NID">NID</option>
              <option value="Passport">Passport</option>
            </select>
            <input
              required
              placeholder="NID / Passport No (Encrypted)"
              value={coGuest.id_doc}
              onChange={(e) => setCoGuest({ ...coGuest, id_doc: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <button className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950">
              Add Guest
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {primaryRoom.staying_guests.map((sg) => (
              <div key={sg.id} className="flex justify-between rounded-lg bg-slate-800 p-3 text-sm">
                <span>
                  {sg.full_name} {sg.is_primary_guest && '(Primary)'}
                </span>
                <span className="font-mono text-slate-400">
                  {sg.id_doc_type}: {sg.masked_id_doc}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingDetailPage;
