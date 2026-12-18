// src/app/(dashboard)/hr/rosters/page.tsx
'use client';

import { FormEvent, useState } from 'react';
import {
  useCreateRosterMutation,
  useCreateShiftMutation,
  useGetEmployeesQuery,
  useGetRostersQuery,
  useGetShiftsQuery,
} from '@/redux/api/hrApi';

const RostersPage = () => {
  const { data: shifts = [] } = useGetShiftsQuery();
  const { data: rosters = [] } = useGetRostersQuery();
  const { data: employees = [] } = useGetEmployeesQuery();
  const [createShift] = useCreateShiftMutation();
  const [createRoster] = useCreateRosterMutation();

  const [shiftForm, setShiftForm] = useState({ name: '', start_time: '07:00', end_time: '15:00' });
  const [rosterForm, setRosterForm] = useState({ employee: '', shift: '', work_date: '' });

  const handleShift = async (e: FormEvent) => {
    e.preventDefault();
    await createShift(shiftForm).unwrap();
    setShiftForm({ name: '', start_time: '07:00', end_time: '15:00' });
  };

  const handleRoster = async (e: FormEvent) => {
    e.preventDefault();
    await createRoster({ ...rosterForm, shift: Number(rosterForm.shift) }).unwrap();
    setRosterForm({ employee: '', shift: '', work_date: '' });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Shifts &amp; Duty Rosters</h1>

      <form onSubmit={handleShift} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-4">
        <input
          required
          placeholder="Shift Name (Morning / Evening / Night)"
          value={shiftForm.name}
          onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          type="time"
          required
          value={shiftForm.start_time}
          onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          type="time"
          required
          value={shiftForm.end_time}
          onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Add Shift</button>
      </form>

      <form onSubmit={handleRoster} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-4">
        <select
          required
          value={rosterForm.employee}
          onChange={(e) => setRosterForm({ ...rosterForm, employee: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Employee</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.employee_code} ({emp.role})
            </option>
          ))}
        </select>
        <select
          required
          value={rosterForm.shift}
          onChange={(e) => setRosterForm({ ...rosterForm, shift: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Shift</option>
          {shifts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          required
          value={rosterForm.work_date}
          onChange={(e) => setRosterForm({ ...rosterForm, work_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Assign Roster</button>
      </form>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Employee</th>
              <th className="p-3">Shift</th>
            </tr>
          </thead>
          <tbody>
            {rosters.map((r) => (
              <tr key={r.id} className="border-b border-slate-800/50">
                <td className="p-3">{r.work_date}</td>
                <td className="p-3 font-mono text-amber-400">{r.employee_code}</td>
                <td className="p-3">{r.shift_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RostersPage;
