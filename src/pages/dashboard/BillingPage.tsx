import React, { useEffect, useState } from 'react';
import { Check, CreditCard } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { listUserPayments, upgradeSubscriptionPlan } from '../../lib/firestoreService.ts';
import {
  PLAN_CATALOG,
  type BillingCycle,
  type PaymentRecord,
  type PlanTier,
} from '../../types/builder.ts';

export function BillingPage() {
  const { user, profile, subscription, refreshAccount } = useAuth();
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [checkoutPlan, setCheckoutPlan] = useState<PlanTier | null>(null);
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardName, setCardName] = useState('');
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadPayments = async () => {
    if (!user) return;
    const rows = await listUserPayments(user.uid);
    setPayments(rows);
  };

  useEffect(() => {
    void loadPayments();
  }, [user]);

  const currentPlan = subscription?.plan || profile?.plan || 'free';

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !checkoutPlan) return;
    setProcessing(true);
    setMessage(null);
    try {
      await upgradeSubscriptionPlan({
        uid: user.uid,
        email: user.email || '',
        plan: checkoutPlan,
        billingCycle: cycle,
        cardLast4: cardLast4 || '4242',
      });
      await refreshAccount();
      await loadPayments();
      setMessage(`Successfully updated plan to ${PLAN_CATALOG[checkoutPlan].name}.`);
      setCheckoutPlan(null);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Billing & Subscription</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your active AuraForge tier, AI generation limits, and simulated Stripe invoices.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#0e1324] border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`px-3.5 py-1.5 rounded text-xs font-medium ${
              cycle === 'monthly' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`px-3.5 py-1.5 rounded text-xs font-medium ${
              cycle === 'annual' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            Annual
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-lg bg-emerald-950/40 border border-emerald-700/60 text-xs text-emerald-200">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(['free', 'pro', 'enterprise'] as PlanTier[]).map((tier) => {
          const spec = PLAN_CATALOG[tier];
          const price = cycle === 'annual' ? spec.annualUsd : spec.monthlyUsd;
          const isCurrent = currentPlan === tier;
          return (
            <div
              key={tier}
              className={`rounded-xl p-6 border flex flex-col justify-between gap-5 ${
                isCurrent ? 'bg-[#10162d] border-indigo-500/70' : 'bg-[#0e1324] border-slate-800'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">{spec.name}</h2>
                  {isCurrent && <span className="text-xs font-mono text-indigo-400">Active</span>}
                </div>
                <div className="font-mono text-3xl font-bold text-white tabular-nums">
                  ${price}
                  <span className="text-xs font-normal text-slate-400">/mo</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300 pt-2 border-t border-slate-800">
                  {spec.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => setCheckoutPlan(tier)}
                className={`w-full py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isCurrent
                    ? 'bg-slate-800 text-slate-400 cursor-default'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {isCurrent ? 'Current Plan' : `Switch to ${spec.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment Ledger */}
      <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="font-display text-base font-semibold text-white">Invoice History</h2>
        </div>
        {payments.length === 0 ? (
          <p className="text-xs text-slate-500 p-8 text-center">No invoices recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-6 font-medium">Invoice</th>
                  <th className="py-3 px-6 font-medium">Plan</th>
                  <th className="py-3 px-6 font-medium">Card</th>
                  <th className="py-3 px-6 font-medium">Status</th>
                  <th className="py-3 px-6 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-6 font-mono text-slate-200">{p.invoiceNumber}</td>
                    <td className="py-3 px-6 capitalize text-slate-300">{p.plan}</td>
                    <td className="py-3 px-6 font-mono text-slate-400">•••• {p.cardLast4 || '4242'}</td>
                    <td className="py-3 px-6 capitalize text-emerald-400">{p.status}</td>
                    <td className="py-3 px-6 font-mono text-right text-white tabular-nums">
                      ${p.amountUsd.toFixed(2)} {p.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Simulated Stripe Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleCheckout(e)}
            className="max-w-md w-full bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-400" />
              <h3 className="font-display text-base font-bold text-white">
                Simulated Stripe Checkout — {PLAN_CATALOG[checkoutPlan].name}
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              This environment simulates Stripe billing. No real charge is made; your plan limits and invoice ledger update immediately.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Cardholder Name</label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Test Card Last 4 Digits</label>
                <input
                  type="text"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm font-mono text-white"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                {processing ? 'Processing...' : 'Confirm Subscription'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
