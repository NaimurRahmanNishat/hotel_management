// src/app/(dashboard)/inventory/purchase-orders/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useActionPurchaseOrderMutation,
  useCreatePurchaseOrderMutation,
  useCreateSupplierMutation,
  useGetInventoryItemsQuery,
  useGetPurchaseOrdersQuery,
  useGetSuppliersQuery,
} from '@/redux/api/operationsApi';

const PurchaseOrdersPage = () => {
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { data: items = [] } = useGetInventoryItemsQuery();
  const { data: orders = [] } = useGetPurchaseOrdersQuery();
  const [createSupplier] = useCreateSupplierMutation();
  const [createPO] = useCreatePurchaseOrderMutation();
  const [actionPO] = useActionPurchaseOrderMutation();

  const [msg, setMsg] = useState('');
  const [supForm, setSupForm] = useState({ name: '', phone: '', contact_person: '' });
  const [poForm, setPoForm] = useState({
    supplier_id: '',
    order_date: '',
    item_id: '',
    quantity: '10',
    unit_cost: '100',
  });

  const handleAddSupplier = async (e: FormEvent) => {
    e.preventDefault();
    await createSupplier(supForm).unwrap();
    setSupForm({ name: '', phone: '', contact_person: '' });
  };

  const handleCreatePO = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createPO({
        supplier_id: Number(poForm.supplier_id),
        order_date: poForm.order_date,
        items: [
          {
            item_id: Number(poForm.item_id),
            quantity: Number(poForm.quantity),
            unit_cost: poForm.unit_cost,
          },
        ],
      }).unwrap();
      setMsg('Draft PO Created!');
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: string } };
      setMsg(apiErr?.data?.detail || 'PO creation failed (Ensure Employee Profile exists).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold text-amber-400">Suppliers &amp; Purchase Orders</h1>
        {msg && <span className="text-sm text-amber-300">{msg}</span>}
      </div>

      <form onSubmit={handleAddSupplier} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-4">
        <input
          required
          placeholder="Supplier Name"
          value={supForm.name}
          onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Phone"
          value={supForm.phone}
          onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          placeholder="Contact Person"
          value={supForm.contact_person}
          onChange={(e) => setSupForm({ ...supForm, contact_person: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Add Supplier</button>
      </form>

      <form onSubmit={handleCreatePO} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-6">
        <select
          required
          value={poForm.supplier_id}
          onChange={(e) => setPoForm({ ...poForm, supplier_id: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Supplier</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          required
          value={poForm.order_date}
          onChange={(e) => setPoForm({ ...poForm, order_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <select
          required
          value={poForm.item_id}
          onChange={(e) => setPoForm({ ...poForm, item_id: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Inventory Item</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          placeholder="Qty"
          value={poForm.quantity}
          onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          type="number"
          placeholder="Unit Cost"
          value={poForm.unit_cost}
          onChange={(e) => setPoForm({ ...poForm, unit_cost: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Create PO</button>
      </form>

      <div className="space-y-3">
        {orders.map((po) => (
          <div key={po.id} className="flex flex-wrap items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div>
              <p className="font-mono font-bold text-amber-400">
                {po.po_number} • {po.status}
              </p>
              <p className="text-sm text-slate-300">
                Supplier: {po.supplier_name} • Total: ৳{po.total_cost} • Date: {po.order_date}
              </p>
            </div>
            <div className="flex gap-2">
              {po.status === 'Draft' && (
                <button
                  onClick={() => actionPO({ id: po.id, status: 'Approved' })}
                  className="rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
                >
                  Approve PO
                </button>
              )}
              {po.status === 'Approved' && (
                <button
                  onClick={() => actionPO({ id: po.id, status: 'Received' })}
                  className="rounded bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
                >
                  Receive Into Stock
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PurchaseOrdersPage;
