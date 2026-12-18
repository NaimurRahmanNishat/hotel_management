// src/app/(dashboard)/pos/kitchen/page.tsx
'use client';
import { useGetPOSOrdersQuery, useUpdatePOSOrderStatusMutation } from '@/redux/api/posFinanceApi';

const KitchenKOTPage = () => {
  const { data: orders = [] } = useGetPOSOrdersQuery({ kitchen: true });
  const [updateStatus] = useUpdatePOSOrderStatusMutation();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-amber-400">Kitchen Display System (KOT)</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {orders.map((order) => (
          <div key={order.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex justify-between">
              <span className="font-bold text-white">{order.table_or_room_no}</span>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
                {order.status}
              </span>
            </div>
            <p className="text-xs text-slate-400">{order.outlet_name}</p>
            <ul className="mt-3 space-y-1 border-t border-slate-800 pt-3 text-sm">
              {order.items.map((it) => (
                <li key={it.id}>
                  {it.quantity}× {it.menu_item_name}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => updateStatus({ id: order.id, status: 'Preparing' })}
                className="flex-1 rounded bg-amber-500/20 py-1.5 text-xs text-amber-300"
              >
                Preparing
              </button>
              <button
                onClick={() => updateStatus({ id: order.id, status: 'Paid' })}
                className="flex-1 rounded bg-emerald-500/20 py-1.5 text-xs text-emerald-300"
              >
                Complete / Paid
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default KitchenKOTPage;
