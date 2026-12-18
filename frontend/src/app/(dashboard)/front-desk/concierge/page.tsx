// src/app/(dashboard)/front-desk/concierge/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateGuestRequestMutation,
  useGetBookingsQuery,
  useGetGuestRequestsQuery,
  useUpdateGuestRequestStatusMutation,
} from '@/redux/api/bookingsApi';

function extractCursor(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url, 'http://localhost').searchParams.get('cursor') || undefined;
  } catch {
    return undefined;
  }
}

const ConciergePage = () => {
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');

  const {
    data: requestsData,
    isLoading,
    isFetching,
  } = useGetGuestRequestsQuery({
    cursor,
    page_size: pageSize,
    status: statusFilter || undefined,
  });

  const requests = requestsData?.results ?? [];
  const prevCursor = extractCursor(requestsData?.previous);
  const nextCursor = extractCursor(requestsData?.next);

  const { data: bookingsData } = useGetBookingsQuery({ page_size: 50 });
  const bookings = bookingsData?.results ?? [];

  const [createRequest, { isLoading: creating }] = useCreateGuestRequestMutation();
  const [updateStatus] = useUpdateGuestRequestStatusMutation();

  const [form, setForm] = useState({
    booking: '',
    request_type: 'Airport_Pickup',
    notes: '',
    scheduled_time: '',
  });
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createRequest({
        booking: form.booking,
        request_type: form.request_type,
        notes: form.notes,
        scheduled_time: form.scheduled_time || undefined,
      }).unwrap();
      setForm({ booking: '', request_type: 'Airport_Pickup', notes: '', scheduled_time: '' });
      setCursor(undefined); // নতুন রিকোয়েস্ট দেখতে প্রথম পেজে ফিরে যাবে
      setMsg('Guest request logged!');
    } catch {
      setMsg('Failed to add request.');
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Completed') return 'bg-emerald-500/20 text-emerald-300';
    if (status === 'In_Progress') return 'bg-sky-500/20 text-sky-300';
    return 'bg-amber-500/20 text-amber-300';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-amber-400">Concierge &amp; Guest Requests</h1>
          <p className="text-xs text-slate-400">
            Track VIP airport pickups, butler services &amp; guest requests
          </p>
        </div>
        {msg && (
          <span className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
            {msg}
          </span>
        )}
      </div>

      {/* Add Request Form */}
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6 md:grid-cols-4"
      >
        <select
          required
          value={form.booking}
          onChange={(e) => setForm({ ...form, booking: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Booking</option>
          {bookings
            .filter((b) => b.status === 'Confirmed' || b.status === 'Checked_In')
            .map((b) => (
              <option key={b.id} value={b.id}>
                {b.booking_ref} — {b.guest_name}
              </option>
            ))}
        </select>

        <select
          value={form.request_type}
          onChange={(e) => setForm({ ...form, request_type: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Airport_Pickup">Airport Pickup</option>
          <option value="Wakeup_Call">Wakeup Call</option>
          <option value="Extra_Bed">Extra Bed</option>
          <option value="Butler">Butler Service</option>
          <option value="Complaint">Complaint</option>
        </select>

        <input
          type="datetime-local"
          value={form.scheduled_time}
          onChange={(e) => setForm({ ...form, scheduled_time: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white md:col-span-2"
        />

        <input
          required
          placeholder="Notes (e.g. Flight BG-101 arriving at Terminal 1)"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white md:col-span-3"
        />

        <button
          disabled={creating}
          className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          {creating ? 'Saving...' : 'Add Request'}
        </button>
      </form>

      {/* Filter & Page Size Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCursor(undefined);
          }}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In_Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCursor(undefined);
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

      {/* Responsive Table Container */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-400">Loading requests...</p>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No concierge requests found.
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className={`w-full text-left text-sm transition ${isFetching ? 'opacity-60' : ''}`}>
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-4">Booking Ref</th>
                    <th className="p-4">Request Type</th>
                    <th className="p-4">Notes</th>
                    <th className="p-4">Scheduled Time</th>
                    <th className="p-4">Handled By</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Update</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="p-4 font-mono text-amber-400">{req.booking_ref}</td>
                      <td className="p-4 font-medium text-white">
                        {req.request_type.replace('_', ' ')}
                      </td>
                      <td className="max-w-xs p-4 text-slate-300">{req.notes}</td>
                      <td className="p-4 text-xs text-slate-400">
                        {req.scheduled_time
                          ? new Date(req.scheduled_time).toLocaleString()
                          : 'Immediate'}
                      </td>
                      <td className="p-4 font-mono text-xs text-slate-400">
                        {req.handled_by_code || '-'}
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadge(
                            req.status
                          )}`}
                        >
                          {req.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="p-4">
                        <select
                          value={req.status}
                          onChange={(e) => updateStatus({ id: req.id, status: e.target.value })}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In_Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Responsive View */}
            <div className={`divide-y divide-slate-800 md:hidden ${isFetching ? 'opacity-60' : ''}`}>
              {requests.map((req) => (
                <div key={req.id} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {req.booking_ref}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                        req.status
                      )}`}
                    >
                      {req.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="font-semibold text-white">{req.request_type.replace('_', ' ')}</p>
                  <p className="text-xs text-slate-300">{req.notes}</p>
                  <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                    <span>
                      {req.scheduled_time
                        ? new Date(req.scheduled_time).toLocaleString()
                        : 'Immediate'}
                    </span>
                    <select
                      value={req.status}
                      onChange={(e) => updateStatus({ id: req.id, status: e.target.value })}
                      className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-white"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In_Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Cursor Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/40 px-4 py-3 text-xs text-slate-400">
          <span>
            Showing <strong className="text-white">{requests.length}</strong> request(s) on this
            page (Cursor-paginated)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prevCursor}
              onClick={() => setCursor(prevCursor)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-300 transition hover:border-amber-400 disabled:opacity-40"
            >
              ← Previous
            </button>
            <button
              type="button"
              disabled={!nextCursor}
              onClick={() => setCursor(nextCursor)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-300 transition hover:border-amber-400 disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ConciergePage;
