import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatInr } from '../utils/formatters';

export default function BillingSection({ state }) {
  const [expandedId, setExpandedId] = useState(null);
  const { metrics, activeOrders, uncertainOrInactiveOrders, charts } = state;

  const grossSubtotal = activeOrders.reduce((acc, o) => acc + o.itemSubtotal, 0);

  return (
    <div className="space-y-6">
      {/* Billing KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Order Value
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatInr(metrics.activeOrderValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Gross items: {formatInr(grossSubtotal)} (incl. Neha pending capacity)
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Amount Paid
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            {formatInr(metrics.amountPaid)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Rohit ₹1,145 (Full) + Kavya ₹1,000 (GPay)
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Amount Pending
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">
            {formatInr(metrics.amountPending)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across 4 customers with outstanding balance
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Repeat Discounts (10%)
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">
            {formatInr(metrics.totalDiscount)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Applied to Kavya (Anjali cancelled, Farhan pending)
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Paid vs. Pending per Active Order
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.customerBilling}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="customer" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip formatter={(val, key) => [formatInr(val), key === 'amountPaid' ? 'Paid' : 'Pending']} />
                <Bar dataKey="amountPaid" stackId="a" fill="#16A34A" name="Paid" />
                <Bar dataKey="pendingAmount" stackId="a" fill="#F59E0B" name="Pending" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Payment Collection Ratio</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.paymentSplit}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={45}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {charts.paymentSplit.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatInr(val)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Billing Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Bills &amp; Payments Ledger</h2>
            <p className="text-xs text-slate-500">Click any row to inspect itemized pricing breakdown</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3"></th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Items</th>
                <th className="py-2.5 px-3 text-right">Subtotal</th>
                <th className="py-2.5 px-3 text-right">Discount</th>
                <th className="py-2.5 px-3 text-right">Delivery</th>
                <th className="py-2.5 px-3 text-right">Total Bill</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
                <th className="py-2.5 px-3 text-right">Pending</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeOrders.map((o) => {
                const isOpen = expandedId === o.orderId;
                return (
                  <React.Fragment key={o.orderId}>
                    <tr
                      onClick={() => setExpandedId(isOpen ? null : o.orderId)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="py-3 px-3 text-slate-400">
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{o.customer}</div>
                        <div className="text-[11px] text-slate-500">{o.orderId}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{o.itemsSummary}</td>
                      <td className="py-3 px-3 text-right text-slate-700">{formatInr(o.itemSubtotal)}</td>
                      <td className="py-3 px-3 text-right text-blue-600">
                        {o.discountAmount > 0 ? `-${formatInr(o.discountAmount)}` : '₹0'}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-700">
                        {o.deliveryCharge > 0
                          ? formatInr(o.deliveryCharge)
                          : o.fulfillmentMethod === 'Delivery'
                          ? 'Free'
                          : 'Pickup'}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900">
                        {formatInr(o.totalBill)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-600">
                        {formatInr(o.amountPaid)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-amber-600">
                        {formatInr(o.pendingAmount)}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge label={o.paymentStatus} />
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={10} className="px-6 py-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                              <div className="font-semibold text-slate-800 mb-1.5">Line Items</div>
                              <ul className="space-y-1 text-slate-600">
                                {o.items.map((it, idx) => (
                                  <li key={idx} className="flex justify-between border-b border-slate-200/70 pb-1">
                                    <span>
                                      {it.category === 'cake'
                                        ? `${it.quantity} kg ${it.product}${it.eggless ? ' (Eggless)' : ''}`
                                        : `${it.quantity} ${it.product}${it.quantity > 1 ? 's' : ''}`}
                                    </span>
                                    <span className="font-semibold text-slate-900">
                                      {formatInr(it.lineTotal)}
                                      {it.surchargeAmount > 0 && ` (incl. ${formatInr(it.surchargeAmount)} eggless)`}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="space-y-1 text-slate-600">
                              <div className="font-semibold text-slate-800 mb-1.5">Settlement Summary</div>
                              <div>Method: {o.fulfillmentSummary}</div>
                              <div>Payment Mode: {o.paymentMethod || '—'}</div>
                              <div>Order Status: <StatusBadge label={o.status} /></div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {uncertainOrInactiveOrders.length > 0 && (
          <div className="mt-4 text-xs text-slate-500">
            Excluded from billing totals:{' '}
            {uncertainOrInactiveOrders.map((o) => `${o.customer} (${o.status})`).join(', ')}
          </div>
        )}
      </div>
    </div>
  );
}
