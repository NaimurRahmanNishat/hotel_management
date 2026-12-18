// src/app/(dashboard)/pos/banquet/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import { useGetGuestsQuery } from '@/redux/api/bookingsApi';
import {
  useCreateEventBookingMutation,
  useGetBanquetHallsQuery,
  useGetEventBookingsQuery,
} from '@/redux/api/posFinanceApi';

const BanquetEventsPage = () => {
  const { data: halls = [] } = useGetBanquetHallsQuery();
  const { data: guests = [] } = useGetGuestsQuery();
  const { data: events = [] } = useGetEventBookingsQuery();
  const [createEvent] = useCreateEventBookingMutation();

  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    banquet_hall: '',
    guest: '',
    event_name: '',
    event_date: '',
    start_time: '18:00',
    end_time: '23:00',
    expected_guests: '150',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createEvent({
        ...form,
        banquet_hall: Number(form.banquet_hall),
        expected_guests: Number(form.expected_guests),
      }).unwrap();
      setMsg('Banquet Event Confirmed & Folio Created!');
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: string } };
      setMsg(apiErr?.data?.detail || 'Booking failed (slot conflict or capacity exceeded).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold text-amber-400">Banquet &amp; Conference Events</h1>
        {msg && <span className="text-sm text-amber-300">{msg}</span>}
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-4">
        <select
          required
          value={form.banquet_hall}
          onChange={(e) => setForm({ ...form, banquet_hall: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Banquet Hall</option>
          {halls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name} (Max {h.max_capacity}, ৳{h.slot_rate})
            </option>
          ))}
        </select>
        <select
          required
          value={form.guest}
          onChange={(e) => setForm({ ...form, guest: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Client / Guest</option>
          {guests.map((g) => (
            <option key={g.id} value={g.id}>
              {g.full_name}
            </option>
          ))}
        </select>
        <input
          required
          placeholder="Event Name (e.g. Royal Wedding)"
          value={form.event_name}
          onChange={(e) => setForm({ ...form, event_name: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          type="number"
          placeholder="Expected Guests"
          value={form.expected_guests}
          onChange={(e) => setForm({ ...form, expected_guests: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          type="date"
          value={form.event_date}
          onChange={(e) => setForm({ ...form, event_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          type="time"
          value={form.start_time}
          onChange={(e) => setForm({ ...form, start_time: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          type="time"
          value={form.end_time}
          onChange={(e) => setForm({ ...form, end_time: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Book Hall</button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {events.map((ev) => (
          <div key={ev.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex justify-between">
              <h3 className="font-bold text-white">{ev.event_name}</h3>
              <span className="text-xs text-amber-400">৳{ev.total_amount}</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {ev.hall_name} • {ev.event_date} ({ev.start_time} - {ev.end_time}) • {ev.expected_guests} Guests
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BanquetEventsPage;
