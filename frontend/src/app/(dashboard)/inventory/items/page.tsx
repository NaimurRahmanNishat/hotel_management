// src/app/(dashboard)/inventory/items/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateInventoryItemMutation,
  useGetInventoryItemsQuery,
  useRecordStockMovementMutation,
} from '@/redux/api/operationsApi';

const InventoryItemsPage = () => {
  const { data: items = [] } = useGetInventoryItemsQuery();
  const [createItem] = useCreateInventoryItemMutation();
  const [recordMovement] = useRecordStockMovementMutation();

  const [msg, setMsg] = useState('');
  const [itemForm, setItemForm] = useState({
    sku: '',
    name: '',
    category: 'Minibar',
    unit: 'Pcs',
    current_stock: '0',
    reorder_level: '10',
  });
  const [moveForm, setMoveForm] = useState({
    item_id: '',
    movement_type: 'Room_Issue',
    quantity: '1',
    reference_note: '',
  });

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createItem({
        ...itemForm,
        current_stock: Number(itemForm.current_stock),
        reorder_level: Number(itemForm.reorder_level),
      }).unwrap();
      setItemForm({ sku: '', name: '', category: 'Minibar', unit: 'Pcs', current_stock: '0', reorder_level: '10' });
      setMsg('Inventory item created!');
    } catch {
      setMsg('Failed to add item (SKU may exist).');
    }
  };

  const handleMovement = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await recordMovement({
        item_id: Number(moveForm.item_id),
        movement_type: moveForm.movement_type,
        quantity: Number(moveForm.quantity),
        reference_note: moveForm.reference_note,
      }).unwrap();
      setMoveForm({ item_id: '', movement_type: 'Room_Issue', quantity: '1', reference_note: '' });
      setMsg('Stock movement recorded!');
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: string } };
      setMsg(apiErr?.data?.detail || 'Stock movement failed (Ensure Employee Profile exists).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold text-amber-400">Inventory &amp; Stock Control</h1>
        {msg && <span className="text-sm text-amber-300">{msg}</span>}
      </div>

      {/* Add Item */}
      <form onSubmit={handleCreateItem} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-6">
        <input
          required
          placeholder="SKU (e.g. LIN-001)"
          value={itemForm.sku}
          onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Item Name"
          value={itemForm.name}
          onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <select
          value={itemForm.category}
          onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Minibar">Minibar</option>
          <option value="Linen">Linen</option>
          <option value="Toiletries">Toiletries</option>
          <option value="Kitchen_Raw">Kitchen Raw</option>
          <option value="Engineering">Engineering</option>
        </select>
        <select
          value={itemForm.unit}
          onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Pcs">Pcs</option>
          <option value="Kg">Kg</option>
          <option value="Liter">Liter</option>
          <option value="Box">Box</option>
        </select>
        <input
          type="number"
          placeholder="Initial Stock"
          value={itemForm.current_stock}
          onChange={(e) => setItemForm({ ...itemForm, current_stock: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-amber-500 font-semibold text-slate-950">Add Item</button>
      </form>

      {/* Stock Movement */}
      <form onSubmit={handleMovement} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-5">
        <select
          required
          value={moveForm.item_id}
          onChange={(e) => setMoveForm({ ...moveForm, item_id: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Item for Issue/Wastage</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name} (Stock: {i.current_stock})
            </option>
          ))}
        </select>
        <select
          value={moveForm.movement_type}
          onChange={(e) => setMoveForm({ ...moveForm, movement_type: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Room_Issue">Room Issue (-)</option>
          <option value="Kitchen_Issue">Kitchen Issue (-)</option>
          <option value="Wastage">Wastage (-)</option>
          <option value="Purchase_In">Direct Purchase In (+)</option>
        </select>
        <input
          required
          type="number"
          min={1}
          value={moveForm.quantity}
          onChange={(e) => setMoveForm({ ...moveForm, quantity: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <input
          placeholder="Reference Note"
          value={moveForm.reference_note}
          onChange={(e) => setMoveForm({ ...moveForm, reference_note: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button className="rounded-lg border border-amber-500/50 text-sm font-semibold text-amber-400 hover:bg-amber-500/10">
          Record Movement
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="p-4">SKU</th>
              <th className="p-4">Item</th>
              <th className="p-4">Category</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Alert</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-slate-800/50">
                <td className="p-4 font-mono text-amber-400">{item.sku}</td>
                <td className="p-4">{item.name}</td>
                <td className="p-4">{item.category}</td>
                <td className="p-4 font-bold">
                  {item.current_stock} {item.unit}
                </td>
                <td className="p-4">
                  {item.is_low_stock ? (
                    <span className="rounded bg-red-500/20 px-2 py-0.5 text-xs text-red-400">Low Stock!</span>
                  ) : (
                    <span className="text-xs text-emerald-400">OK</span>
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

export default InventoryItemsPage;
