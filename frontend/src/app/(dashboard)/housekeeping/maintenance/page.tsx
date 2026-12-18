// src/app/(dashboard)/housekeeping/maintenance/page.tsx
'use client';

import { FormEvent, useState } from 'react';
import {
  useCreateMaintenanceTicketMutation,
  useGetMaintenanceTicketsQuery,
  useUpdateMaintenanceStatusMutation,
} from '@/redux/api/operationsApi';
import { useGetRoomRackQuery } from '@/redux/api/roomsApi';

const MaintenancePage = () => {
  const { data: rooms = [] } = useGetRoomRackQuery();
  const { data: tickets = [] } = useGetMaintenanceTicketsQuery();
  const [createTicket, { isLoading }] = useCreateMaintenanceTicketMutation();
  const [updateStatus] = useUpdateMaintenanceStatusMutation();

  const [form, setForm] = useState({
    room: '',
    priority: 'Medium',
    issue_summary: '',
    mark_room_ooo: false,
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await createTicket({ ...form, room: Number(form.room) }).unwrap();
    setForm({ room: '', priority: 'Medium', issue_summary: '', mark_room_ooo: false });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Engineering &amp; Maintenance Tickets</h1>

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-4">
        <select
          required
          value={form.room}
          onChange={(e) => setForm({ ...form, room: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Room</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              Room {r.room_number}
            </option>
          ))}
        </select>
        <select
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Emergency">Emergency</option>
        </select>
        <input
          required
          placeholder="Issue Summary (e.g. AC leaking)"
          value={form.issue_summary}
          onChange={(e) => setForm({ ...form, issue_summary: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm md:col-span-2"
        />
        <label className="flex items-center gap-2 text-xs text-slate-300 md:col-span-3">
          <input
            type="checkbox"
            checked={form.mark_room_ooo}
            onChange={(e) => setForm({ ...form, mark_room_ooo: e.target.checked })}
          />
          Mark Room as Out of Order (OOO) until resolved
        </label>
        <button disabled={isLoading} className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950">
          Report Ticket
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {tickets.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex justify-between">
              <span className="font-bold text-white">Room {t.room_number}</span>
              <span className="text-xs font-semibold text-red-400">{t.priority}</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">{t.issue_summary}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-slate-400">Reported by {t.reported_by_email}</span>
              <select
                value={t.status}
                onChange={(e) => updateStatus({ id: t.id, status: e.target.value })}
                className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-white"
              >
                <option value="Open">Open</option>
                <option value="In_Progress">In Progress</option>
                <option value="Resolved">Resolved (Restore Room)</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MaintenancePage;
