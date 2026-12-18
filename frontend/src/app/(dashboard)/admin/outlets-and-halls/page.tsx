// src/app/(dashboard)/admin/outlets-and-halls/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateBanquetHallMutation,
  useCreateMenuItemMutation,
  useCreateOutletMutation,
  useGetBanquetHallsQuery,
  useGetMenuItemsQuery,
  useGetOutletsQuery,
} from '@/redux/api/posFinanceApi';

const OutletsAndHallsPage = () => {
  const { data: outlets = [] } = useGetOutletsQuery();
  const { data: menuItems = [] } = useGetMenuItemsQuery();
  const { data: halls = [] } = useGetBanquetHallsQuery();

  const [createOutlet] = useCreateOutletMutation();
  const [createMenuItem] = useCreateMenuItemMutation();
  const [createHall] = useCreateBanquetHallMutation();

  const [outletForm, setOutletForm] = useState({ name: '', outlet_type: 'Restaurant' });
  const [menuForm, setMenuForm] = useState({ outlet: '', name: '', category: 'Main Course', price: '' });
  const [hallForm, setHallForm] = useState({ name: '', max_capacity: '300', slot_rate: '', description: '' });

  const handleOutlet = async (e: FormEvent) => {
    e.preventDefault();
    await createOutlet(outletForm).unwrap();
    setOutletForm({ name: '', outlet_type: 'Restaurant' });
  };

  const handleMenu = async (e: FormEvent) => {
    e.preventDefault();
    await createMenuItem({ ...menuForm, outlet: Number(menuForm.outlet) }).unwrap();
    setMenuForm({ outlet: '', name: '', category: 'Main Course', price: '' });
  };

  const handleHall = async (e: FormEvent) => {
    e.preventDefault();
    await createHall({ ...hallForm, max_capacity: Number(hallForm.max_capacity) }).unwrap();
    setHallForm({ name: '', max_capacity: '300', slot_rate: '', description: '' });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Outlets, Menu &amp; Banquet Halls Setup</h1>

      {/* 1. Outlets */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="font-semibold text-white">1. POS Outlets ({outlets.length})</h2>
        <form onSubmit={handleOutlet} className="mt-3 flex flex-wrap gap-3">
          <input
            required
            placeholder="Outlet Name (e.g. Fine Dining, Royal Spa)"
            value={outletForm.name}
            onChange={(e) => setOutletForm({ ...outletForm, name: e.target.value })}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Type (Restaurant / Bar / Spa / Laundry)"
            value={outletForm.outlet_type}
            onChange={(e) => setOutletForm({ ...outletForm, outlet_type: e.target.value })}
            className="w-52 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950">
            Add Outlet
          </button>
        </form>
      </section>

      {/* 2. Menu Items */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="font-semibold text-white">2. Menu &amp; Service Items ({menuItems.length})</h2>
        <form onSubmit={handleMenu} className="mt-3 grid gap-3 md:grid-cols-5">
          <select
            required
            value={menuForm.outlet}
            onChange={(e) => setMenuForm({ ...menuForm, outlet: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
          >
            <option value="">Select Outlet</option>
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Item Name (e.g. Wagyu Steak)"
            value={menuForm.name}
            onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Category (Main Course / Spa)"
            value={menuForm.category}
            onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Price (BDT)"
            value={menuForm.price}
            onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950">
            Add Item
          </button>
        </form>
      </section>

      {/* 3. Banquet Halls */}
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="font-semibold text-white">3. Banquet Halls ({halls.length})</h2>
        <form onSubmit={handleHall} className="mt-3 grid gap-3 md:grid-cols-4">
          <input
            required
            placeholder="Hall Name (e.g. Grand Ballroom)"
            value={hallForm.name}
            onChange={(e) => setHallForm({ ...hallForm, name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Max Capacity"
            value={hallForm.max_capacity}
            onChange={(e) => setHallForm({ ...hallForm, max_capacity: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Slot Rate (BDT)"
            value={hallForm.slot_rate}
            onChange={(e) => setHallForm({ ...hallForm, slot_rate: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950">
            Add Hall
          </button>
        </form>
      </section>
    </div>
  );
}

export default OutletsAndHallsPage;
