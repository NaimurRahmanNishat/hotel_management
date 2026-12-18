// src/app/(dashboard)/front-desk/guests/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateGuestMutation,
  useGetGuestsQuery,
  useRevealGuestPIIMutation,
} from '@/redux/api/bookingsApi';

const GuestsCRMPage = () => {
  const [search, setSearch] = useState('');
  const { data: guests = [] } = useGetGuestsQuery(search || undefined);
  const [createGuest] = useCreateGuestMutation();
  const [revealPII] = useRevealGuestPIIMutation();

  const [revealedDocs, setRevealedDocs] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    vip_tier: 'Regular' as const,
    id_doc_type: 'NID' as 'NID' | 'Passport',
    id_doc: '',
  });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await createGuest(form).unwrap();
    setForm({ full_name: '', phone: '', email: '', vip_tier: 'Regular', id_doc_type: 'NID', id_doc: '' });
  };

  const handleReveal = async (guestId: string) => {
    const res = await revealPII(guestId).unwrap();
    setRevealedDocs((prev) => ({
      ...prev,
      [guestId]: `${res.id_doc_type || 'ID'}: ${res.id_doc || 'N/A'}`,
    }));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Guest CRM & VIP Profiles</h1>

      <form onSubmit={handleCreate} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-6">
        <input
          required
          placeholder="Full Name"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Phone (+88017...)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <select
          value={form.id_doc_type}
          onChange={(e) => setForm({ ...form, id_doc_type: e.target.value as 'NID' | 'Passport' })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="NID">NID</option>
          <option value="Passport">Passport</option>
        </select>
        <input
          placeholder="ID Number (Encrypted)"
          value={form.id_doc}
          onChange={(e) => setForm({ ...form, id_doc: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Add Guest</button>
      </form>

      <input
        placeholder="Search guests..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-72 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
      />

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Phone</th>
              <th className="p-4">VIP Tier</th>
              <th className="p-4">ID Document</th>
              <th className="p-4">Security</th>
            </tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <tr key={g.id} className="border-b border-slate-800/50">
                <td className="p-4 font-medium text-white">{g.full_name}</td>
                <td className="p-4">{g.phone}</td>
                <td className="p-4 text-amber-400">{g.vip_tier}</td>
                <td className="p-4 font-mono text-slate-300">
                  {revealedDocs[g.id] || g.masked_id_doc || '-'}
                </td>
                <td className="p-4">
                  {g.masked_id_doc && !revealedDocs[g.id] && (
                    <button
                      onClick={() => handleReveal(g.id)}
                      className="rounded border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300 hover:bg-amber-500/10"
                    >
                      Reveal PII (Logged)
                    </button>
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

export default GuestsCRMPage;
