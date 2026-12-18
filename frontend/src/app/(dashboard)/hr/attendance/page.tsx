// src/app/(dashboard)/hr/attendance/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateAttendanceMutation,
  useGetAttendancesQuery,
  useGetEmployeesQuery,
} from '@/redux/api/hrApi';

const AttendancePage = () => {
  const { data: employees = [] } = useGetEmployeesQuery();
  const { data: records = [] } = useGetAttendancesQuery();
  const [createAttendance] = useCreateAttendanceMutation();

  const [form, setForm] = useState({ employee: '', date: '', status: 'Present', overtime_hours: '0' });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await createAttendance(form).unwrap();
    setForm({ employee: '', date: '', status: 'Present', overtime_hours: '0' });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Staff Attendance &amp; Overtime</h1>

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-5">
        <select
          required
          value={form.employee}
          onChange={(e) => setForm({ ...form, employee: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Employee</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.employee_code}
            </option>
          ))}
        </select>
        <input
          type="date"
          required
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Present">Present</option>
          <option value="Late">Late</option>
          <option value="Half_Day">Half Day</option>
          <option value="Absent">Absent</option>
        </select>
        <input
          type="number"
          step="0.5"
          placeholder="Overtime Hrs"
          value={form.overtime_hours}
          onChange={(e) => setForm({ ...form, overtime_hours: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Log Attendance</button>
      </form>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Employee</th>
              <th className="p-3">Status</th>
              <th className="p-3">Overtime</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec) => (
              <tr key={rec.id} className="border-b border-slate-800/50">
                <td className="p-3">{rec.date}</td>
                <td className="p-3 font-mono text-amber-400">{rec.employee_code}</td>
                <td className="p-3">{rec.status}</td>
                <td className="p-3">{rec.overtime_hours} hrs</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AttendancePage;
