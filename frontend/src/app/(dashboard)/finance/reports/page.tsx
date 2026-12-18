// src/app/(dashboard)/finance/reports/page.tsx
'use client';

import { useGetFinanceSummaryQuery } from '@/redux/api/posFinanceApi';

const FinanceReportsPage = () => {
  const { data, isLoading } = useGetFinanceSummaryQuery();

  if (isLoading || !data) return <p className="text-slate-400">Loading financial reports...</p>;

  const cards = [
    { label: 'Net Revenue Collected', value: `৳${data.net_revenue_collected}`, color: 'text-emerald-400' },
    { label: 'Outstanding Receivables', value: `৳${data.outstanding_receivables}`, color: 'text-red-400' },
    { label: 'POS Outlet Sales', value: `৳${data.pos_total_sales}`, color: 'text-amber-400' },
    { label: 'Open Guest Folios', value: String(data.open_folios_count), color: 'text-white' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Finance &amp; Revenue Reports</h1>
      <div className="grid gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-xs text-slate-400">{c.label}</p>
            <p className={`mt-2 text-2xl font-bold ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default FinanceReportsPage;
