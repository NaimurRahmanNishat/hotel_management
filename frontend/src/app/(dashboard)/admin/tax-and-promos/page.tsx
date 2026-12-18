// src/app/(dashboard)/admin/tax-and-promos/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import { useCreateTaxRuleMutation, useGetTaxRulesQuery } from '@/redux/api/posFinanceApi';

const TaxAndPromosPage = () => {
  const { data: taxes = [] } = useGetTaxRulesQuery();
  const [createTax, { isLoading }] = useCreateTaxRuleMutation();

  const [form, setForm] = useState({
    name: '',
    rate_percent: '',
    applies_to: 'All',
  });
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createTax(form).unwrap();
      setForm({ name: '', rate_percent: '', applies_to: 'All' });
      setMsg('Tax rule added!');
    } catch {
      setMsg('Failed to add tax rule.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-amber-400">Tax Rules Configuration</h1>
        {msg && <span className="text-sm text-amber-300">{msg}</span>}
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-4">
        <input
          required
          placeholder="Name (e.g. VAT 15% or Service Charge)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm md:col-span-2"
        />
        <input
          required
          type="number"
          step="0.01"
          placeholder="Rate % (e.g. 15)"
          value={form.rate_percent}
          onChange={(e) => setForm({ ...form, rate_percent: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <select
          value={form.applies_to}
          onChange={(e) => setForm({ ...form, applies_to: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="All">All</option>
          <option value="Room">Room</option>
          <option value="F&B">F&amp;B</option>
          <option value="Spa">Spa</option>
          <option value="Banquet">Banquet</option>
        </select>
        <button
          disabled={isLoading}
          className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950 md:col-span-4"
        >
          Add Tax Rule
        </button>
      </form>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-3">Rule Name</th>
              <th className="p-3">Rate (%)</th>
              <th className="p-3">Applies To</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {taxes.map((t) => (
              <tr key={t.id} className="border-b border-slate-800/50">
                <td className="p-3 font-medium text-white">{t.name}</td>
                <td className="p-3 text-amber-400">{t.rate_percent}%</td>
                <td className="p-3">{t.applies_to}</td>
                <td className="p-3">{t.is_active ? 'Active' : 'Inactive'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TaxAndPromosPage;
