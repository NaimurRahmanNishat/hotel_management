// src/app/(dashboard)/finance/folios/[id]/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  useCreatePaymentMutation,
  useGetFolioDetailQuery,
  useVoidFolioItemMutation,
} from '@/redux/api/posFinanceApi';
import { useAppSelector } from '@/redux/hooks';

const FolioDetailPage = () => {
  const params = useParams();
  const id = String(params.id);
  const { user } = useAppSelector((state) => state.auth);

  const { data: folio, isLoading } = useGetFolioDetailQuery(id);
  const [createPayment, { isLoading: paying }] = useCreatePaymentMutation();
  const [voidItem, { isLoading: voiding }] = useVoidFolioItemMutation();

  const [payForm, setPayForm] = useState({ amount: '', method: 'Cash', transaction_ref: '' });
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidAuth, setVoidAuth] = useState('');
  const [msg, setMsg] = useState('');

  if (isLoading) return <p className="text-slate-400">Loading folio ledger...</p>;
  if (!folio) return <p className="text-red-400">Folio not found.</p>;

  const handlePayment = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createPayment({
        folioId: folio.id,
        ...payForm,
        idempotencyKey: crypto.randomUUID(),
      }).unwrap();
      setPayForm({ amount: '', method: 'Cash', transaction_ref: '' });
      setMsg('Payment recorded successfully!');
    } catch {
      setMsg('Payment failed.');
    }
  };

  const handleVoidSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!voidTargetId) return;
    setMsg('');
    try {
      await voidItem({
        itemId: voidTargetId,
        void_reason: voidReason,
        otp_code: user?.is_2fa_enabled ? voidAuth : undefined,
        password: !user?.is_2fa_enabled ? voidAuth : undefined,
      }).unwrap();
      setVoidTargetId(null);
      setVoidReason('');
      setVoidAuth('');
      setMsg('Item voided & logged in Audit Logs.');
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: string } };
      setMsg(apiErr?.data?.detail || 'Void approval failed (Check OTP/Password).');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/finance/folios" className="text-sm text-amber-400 hover:underline">
        ← Back to Folios
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div>
          <h1 className="text-2xl font-bold text-white">{folio.folio_number}</h1>
          <p className="text-sm text-slate-400">
            Guest: {folio.guest_name} ({folio.guest_phone}) • Booking: {folio.booking_ref || 'Event'}
          </p>
        </div>
        <div className="flex gap-6 text-right">
          <div>
            <p className="text-xs text-slate-400">Total Charges</p>
            <p className="text-lg font-bold text-white">৳{folio.total_charges}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Paid</p>
            <p className="text-lg font-bold text-emerald-400">৳{folio.total_paid}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Balance Due</p>
            <p className="text-lg font-bold text-red-400">৳{folio.balance_due}</p>
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-300">
          {msg}
        </div>
      )}

      {/* Receive Payment Form */}
      <form onSubmit={handlePayment} className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-4">
        <input
          required
          type="number"
          step="0.01"
          placeholder={`Amount (Due: ${folio.balance_due})`}
          value={payForm.amount}
          onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <select
          value={payForm.method}
          onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="Cash">Cash</option>
          <option value="Card_Token">Card Token</option>
          <option value="MFS">MFS (bKash/Nagad)</option>
          <option value="Bank_Transfer">Bank Transfer</option>
          <option value="Corporate">Corporate</option>
        </select>
        <input
          placeholder="Transaction Ref (Optional)"
          value={payForm.transaction_ref}
          onChange={(e) => setPayForm({ ...payForm, transaction_ref: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button
          disabled={paying}
          className="rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-slate-950"
        >
          {paying ? 'Processing...' : 'Record Payment'}
        </button>
      </form>

      {/* Charge Items */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-3 font-semibold text-amber-400">Posted Charges (POS / Banquet / Room)</h2>
        {folio.items.length === 0 ? (
          <p className="text-xs text-slate-400">
            Room charges included in folio total (৳{folio.total_charges}). Add POS charges from POS Terminal.
          </p>
        ) : (
          <div className="space-y-2">
            {folio.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-lg bg-slate-800 p-3 text-sm">
                <div>
                  <p className={item.is_voided ? 'line-through text-slate-500' : 'text-white'}>
                    {item.description}
                  </p>
                  <p className="text-xs text-slate-400">
                    Base: ৳{item.base_amount} + Tax: ৳{item.tax_amount} + SC: ৳{item.service_charge}
                    {item.is_voided && ` • VOIDED (${item.void_reason})`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold">৳{item.total_amount}</span>
                  {!item.is_voided && (
                    <button
                      onClick={() => setVoidTargetId(item.id)}
                      className="rounded border border-red-500/40 px-2.5 py-1 text-xs text-red-300"
                    >
                      Void (2FA)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2FA Void Modal */}
      {voidTargetId && (
        <form onSubmit={handleVoidSubmit} className="space-y-3 rounded-xl border border-red-500/40 bg-slate-900 p-6">
          <h3 className="font-semibold text-red-400">Manager Void Authorization</h3>
          <input
            required
            placeholder="Void Reason"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <input
            required
            type={user?.is_2fa_enabled ? 'text' : 'password'}
            placeholder={user?.is_2fa_enabled ? 'Enter 6-digit 2FA OTP' : 'Enter Account Password'}
            value={voidAuth}
            onChange={(e) => setVoidAuth(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button disabled={voiding} className="rounded bg-red-500 px-4 py-2 text-xs font-semibold text-white">
              Confirm Void
            </button>
            <button
              type="button"
              onClick={() => setVoidTargetId(null)}
              className="rounded border border-slate-700 px-4 py-2 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Payments History */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-3 font-semibold text-emerald-400">Payments Ledger</h2>
        <div className="space-y-2">
          {folio.payments.map((p) => (
            <div key={p.id} className="flex justify-between rounded-lg bg-slate-800 p-3 text-sm">
              <span>
                {p.method} ({p.transaction_ref}) • By {p.received_by_email}
              </span>
              <span className="font-bold text-emerald-400">৳{p.amount}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default FolioDetailPage;
