// src/app/(dashboard)/hr/leaves/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useActionLeaveRequestMutation,
  useCreateLeaveRequestMutation,
  useGetEmployeesQuery,
  useGetLeaveRequestsQuery,
} from '@/redux/api/hrApi';

const LeavesPage = () => {
  const { data: employees = [] } = useGetEmployeesQuery();
  const { data: leaves = [] } = useGetLeaveRequestsQuery();
  const [createLeave] = useCreateLeaveRequestMutation();
  const [actionLeave] = useActionLeaveRequestMutation();

  const [form, setForm] = useState({
    employee: '',
    leave_type: 'Annual',
    start_date: '',
    end_date: '',
    reason: '',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await createLeave(form).unwrap();
    setForm({ employee: '', leave_type: 'Annual', start_date: '', end_date: '', reason: '' });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Leave Management</h1>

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
        <select
          value={form.leave_type}
          onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Annual">Annual</option>
          <option value="Sick">Sick</option>
          <option value="Casual">Casual</option>
          <option value="Unpaid">Unpaid</option>
        </select>
        <input
          type="date"
          required
          value={form.start_date}
          onChange={(e) => setForm({ ...form, start_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          type="date"
          required
          value={form.end_date}
          onChange={(e) => setForm({ ...form, end_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Reason"
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm md:col-span-4"
        />
        <button className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950">
          Submit Leave
        </button>
      </form>

      <div className="space-y-3">
        {leaves.map((lv) => (
          <div key={lv.id} className="flex flex-wrap items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div>
              <p className="font-semibold text-white">
                {lv.employee_code} • {lv.leave_type} ({lv.start_date} → {lv.end_date})
              </p>
              <p className="text-xs text-slate-400">{lv.reason}</p>
            </div>
            {lv.status === 'Pending' ? (
              <div className="flex gap-2">
                <button
                  onClick={() => actionLeave({ id: lv.id, status: 'Approved' })}
                  className="rounded bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950"
                >
                  Approve
                </button>
                <button
                  onClick={() => actionLeave({ id: lv.id, status: 'Rejected' })}
                  className="rounded bg-red-500/20 px-3 py-1 text-xs text-red-300"
                >
                  Reject
                </button>
              </div>
            ) : (
              <span className="text-xs font-semibold text-amber-400">{lv.status}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default LeavesPage;
