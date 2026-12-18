// src/app/(dashboard)/pos/terminal/page.tsx
'use client';
import { useState } from 'react';
import {
  useCreatePOSOrderMutation,
  useGetFoliosQuery,
  useGetMenuItemsQuery,
  useGetOutletsQuery,
  useGetTaxRulesQuery,
} from '@/redux/api/posFinanceApi';
import {
  addToCart,
  clearCart,
  decrementQuantity,
  incrementQuantity,
  removeFromCart,
  setFolioId,
  setOutlet,
  setTableOrRoomNo,
} from '@/redux/features/pos/posCartSlice';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';

const POSTerminalPage = () => {
  const dispatch = useAppDispatch();
  const { outletId, folioId, tableOrRoomNo, items } = useAppSelector((state) => state.posCart);

  const { data: outlets = [] } = useGetOutletsQuery();
  const activeOutlet = outlets.find((o) => o.id === outletId) || outlets[0];
  const activeOutletId = activeOutlet?.id;

  const { data: menuItems = [] } = useGetMenuItemsQuery(activeOutletId, { skip: !activeOutletId });
  const { data: openFolios = [] } = useGetFoliosQuery('Open');
  const { data: taxRules = [] } = useGetTaxRulesQuery();
  const [createOrder, { isLoading }] = useCreatePOSOrderMutation();

  const [msg, setMsg] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // আউটলেট অনুযায়ী অ্যাক্টিভ ট্যাক্স ও সার্ভিস চার্জ প্রিভিউ হিসাব
  const targetCategory =
    activeOutlet && activeOutlet.outlet_type.toLowerCase().includes('spa') ? 'Spa' : 'F&B';

  const applicableTaxes = taxRules.filter(
    (t) => t.is_active && (t.applies_to === targetCategory || t.applies_to === 'All')
  );

  const taxBreakdown = applicableTaxes.map((rule) => ({
    id: rule.id,
    name: rule.name,
    rate: Number(rule.rate_percent),
    amount: (subtotal * Number(rule.rate_percent)) / 100,
  }));

  const totalTaxAndSC = taxBreakdown.reduce((sum, t) => sum + t.amount, 0);
  const grandTotal = subtotal + totalTaxAndSC;

  const handleSubmitOrder = async () => {
    if (!activeOutletId || items.length === 0 || !tableOrRoomNo.trim()) {
      setMsg('Select outlet, enter Table/Room No, and add items.');
      return;
    }
    setMsg('');
    try {
      const order = await createOrder({
        outlet_id: activeOutletId,
        folio_id: folioId || null,
        table_or_room_no: tableOrRoomNo,
        items: items.map((c) => ({ menu_item_id: c.menu_item_id, quantity: c.quantity })),
      }).unwrap();
      dispatch(clearCart());
      setMsg(`Order Posted (${order.status})! Server Final Total: ৳${order.total_amount}`);
    } catch {
      setMsg('Failed to submit POS order.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left: Menu */}
      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-amber-400">POS Terminal</h1>
          <div className="flex gap-2">
            {outlets.map((o) => (
              <button
                key={o.id}
                onClick={() => dispatch(setOutlet(o.id))}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  activeOutletId === o.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {o.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {menuItems.map((m) => (
            <button
              key={m.id}
              onClick={() =>
                dispatch(addToCart({ menu_item_id: m.id, name: m.name, price: m.price }))
              }
              className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left transition hover:border-amber-400"
            >
              <p className="font-semibold text-white">{m.name}</p>
              <p className="text-xs text-slate-400">{m.category}</p>
              <p className="mt-2 font-bold text-amber-400">৳{m.price}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Redux Cart */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Current Order</h2>
          {items.length > 0 && (
            <button
              onClick={() => dispatch(clearCart())}
              className="text-xs text-red-400 hover:underline"
            >
              Clear Cart
            </button>
          )}
        </div>

        <select
          value={folioId}
          onChange={(e) => dispatch(setFolioId(e.target.value))}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Walk-in Direct Order</option>
          {openFolios.map((f) => (
            <option key={f.id} value={f.id}>
              Bill to Room: {f.folio_number} ({f.guest_name})
            </option>
          ))}
        </select>

        <input
          placeholder="Table No or Room No (e.g. Table 4 / Room 101)"
          value={tableOrRoomNo}
          onChange={(e) => dispatch(setTableOrRoomNo(e.target.value))}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />

        {/* Cart Items with +, -, Remove */}
        <div className="space-y-3 border-y border-slate-800 py-3">
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Cart is empty. Tap items to add.</p>
          ) : (
            items.map((c) => (
              <div key={c.menu_item_id} className="flex items-center justify-between gap-2 text-sm">
                <div className="flex-1">
                  <p className="font-medium text-white">{c.name}</p>
                  <p className="text-xs text-slate-400">৳{c.price.toFixed(2)} each</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => dispatch(decrementQuantity(c.menu_item_id))}
                    className="h-6 w-6 rounded border border-slate-700 bg-slate-800 text-xs font-bold hover:border-amber-400"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-xs font-semibold">{c.quantity}</span>
                  <button
                    type="button"
                    onClick={() => dispatch(incrementQuantity(c.menu_item_id))}
                    className="h-6 w-6 rounded border border-slate-700 bg-slate-800 text-xs font-bold hover:border-amber-400"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch(removeFromCart(c.menu_item_id))}
                    className="ml-1 text-xs text-red-400 hover:text-red-300"
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>

                <span className="w-20 text-right font-medium">
                  ৳{(c.price * c.quantity).toFixed(2)}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Subtotal, VAT, Service Charge & Grand Total */}
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-300">
            <span>Subtotal</span>
            <span>৳{subtotal.toFixed(2)}</span>
          </div>

          {taxBreakdown.map((t) => (
            <div key={t.id} className="flex justify-between text-xs text-slate-400">
              <span>
                {t.name} ({t.rate}%)
              </span>
              <span>৳{t.amount.toFixed(2)}</span>
            </div>
          ))}

          <div className="flex justify-between border-t border-slate-800 pt-2 text-base font-bold text-amber-400">
            <span>Estimated Total</span>
            <span>৳{grandTotal.toFixed(2)}</span>
          </div>
        </div>

        <button
          disabled={isLoading || items.length === 0}
          onClick={handleSubmitOrder}
          className="w-full rounded-lg bg-amber-500 py-2.5 font-semibold text-slate-950 disabled:opacity-50"
        >
          {isLoading ? 'Posting...' : folioId ? 'Post to Room Folio' : 'Send to Kitchen'}
        </button>

        {msg && <p className="text-xs text-amber-300">{msg}</p>}
      </div>
    </div>
  );
}

export default POSTerminalPage;
