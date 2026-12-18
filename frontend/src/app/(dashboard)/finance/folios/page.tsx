// src/app/(dashboard)/finance/folios/page.tsx
'use client';

import Link from 'next/link';
import { useGetFoliosQuery } from '@/redux/api/posFinanceApi';

const FoliosListPage = () => {
  const { data: folios = [], isLoading } = useGetFoliosQuery();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Guest Folios &amp; Billing</h1>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-400">Loading folios...</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="p-4">Folio No</th>
                <th className="p-4">Guest</th>
                <th className="p-4">Charges</th>
                <th className="p-4">Paid</th>
                <th className="p-4">Balance Due</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {folios.map((f) => (
                <tr key={f.id} className="border-b border-slate-800/50">
                  <td className="p-4 font-mono text-amber-400">{f.folio_number}</td>
                  <td className="p-4">{f.guest_name}</td>
                  <td className="p-4">৳{f.total_charges}</td>
                  <td className="p-4 text-emerald-400">৳{f.total_paid}</td>
                  <td className="p-4 font-bold text-red-400">৳{f.balance_due}</td>
                  <td className="p-4">{f.status}</td>
                  <td className="p-4">
                    <Link
                      href={`/finance/folios/${f.id}`}
                      className="rounded bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-400"
                    >
                      Open Ledger
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default FoliosListPage;
