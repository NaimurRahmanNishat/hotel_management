// src/app/(dashboard)/hr/payrolls/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useGeneratePayrollMutation,
  useGetPayrollsQuery,
  useMarkPayrollPaidMutation,
} from '@/redux/api/hrApi';

const PayrollsPage = () => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data: payrolls = [] } = useGetPayrollsQuery();
  const [generatePayroll, { isLoading }] = useGeneratePayrollMutation();
  const [markPaid] = useMarkPayrollPaidMutation();

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    await generatePayroll({ month, year }).unwrap();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-amber-400">Monthly Payroll &amp; 10% Service Charge</h1>
          <p className="text-sm text-slate-400">Distributes collected F&amp;B/Spa service charge among active staff</p>
        </div>

        <form onSubmit={handleGenerate} className="flex gap-2">
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={2024}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          />
          <button
            disabled={isLoading}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950"
          >
            {isLoading ? 'Generating...' : 'Generate Payroll'}
          </button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-4">Period</th>
              <th className="p-4">Employee</th>
              <th className="p-4">Base Pay</th>
              <th className="p-4">10% SC Share</th>
              <th className="p-4">Overtime</th>
              <th className="p-4">Net Salary</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {payrolls.map((p) => (
              <tr key={p.id} className="border-b border-slate-800/50">
                <td className="p-4">
                  {p.month}/{p.year}
                </td>
                <td className="p-4">
                  <div className="font-mono text-amber-400">{p.employee_code}</div>
                  <div className="text-xs text-slate-400">{p.designation}</div>
                </td>
                <td className="p-4">৳{p.base_pay}</td>
                <td className="p-4 text-emerald-400">+৳{p.service_charge_share}</td>
                <td className="p-4">+৳{p.overtime_pay}</td>
                <td className="p-4 font-bold text-white">৳{p.net_salary}</td>
                <td className="p-4">
                  {p.status !== 'Paid' ? (
                    <button
                      onClick={() => markPaid(p.id)}
                      className="rounded bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950"
                    >
                      Mark Paid
                    </button>
                  ) : (
                    <span className="text-xs text-emerald-400">Paid</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PayrollsPage;
