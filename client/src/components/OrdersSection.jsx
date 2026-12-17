import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatInr } from '../utils/formatters';

export default function OrdersSection({ state }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const { activeOrders, uncertainOrInactiveOrders } = state;
  const statuses = ['All', ...new Set(activeOrders.map((o) => o.status))];

  const filteredActive = activeOrders.filter((o) => {
    const matchStatus = statusFilter === 'All' || o.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      o.customer.toLowerCase().includes(q) ||
      o.itemsSummary.toLowerCase().includes(q) ||
      o.fulfillmentSummary.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const duplicateOrders = activeOrders.filter((o) => o.duplicateFlagged);

  return (
    <div className="space-y-6">
      {/* Active & Capacity-Pending Orders */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              Active &amp; Capacity-Pending Orders ({activeOrders.length})
            </h2>
            <p className="text-xs text-slate-500">
              Confirmed orders and pending capacity-confirmation items tracked separately from uncertain inquiries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer or item..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs rounded-lg border border-slate-200 py-1.5 px-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Items</th>
                <th className="py-2.5 px-3">Cake (kg)</th>
                <th className="py-2.5 px-3">Order Time</th>
                <th className="py-2.5 px-3">Delivery Date &amp; Slot</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Order Status</th>
                <th className="py-2.5 px-3">24h Notice</th>
                <th className="py-2.5 px-3">Payment</th>
                <th className="py-2.5 px-3">Flags &amp; Warnings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredActive.map((o) => (
                <tr
                  key={o.orderId}
                  className={o.capacityOverflowFlag ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-slate-50'}
                >
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{o.orderId}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{o.customer}</div>
                    {o.isRepeatCustomer && (
                      <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        Repeat 10%
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-800 font-medium">{o.itemsSummary}</td>
                  <td className="py-3 px-3 font-semibold text-slate-800">{o.cakeWeightKg} kg</td>
                  <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{o.createdDateDisplay}</td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-800">{o.deliveryDateDisplay}</div>
                    <div className="text-[11px] text-amber-700">{o.timeSlotDisplay}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-700">{o.fulfillmentSummary}</td>
                  <td className="py-3 px-3">
                    <StatusBadge label={o.status} />
                  </td>
                  <td className="py-3 px-3 text-slate-700">{o.noticeStatus}</td>
                  <td className="py-3 px-3">
                    <StatusBadge label={o.paymentStatus} />
                    <div className="text-[11px] text-slate-500 mt-0.5">{formatInr(o.totalBill)}</div>
                  </td>
                  <td className="py-3 px-3 max-w-xs text-[11px] text-slate-600">
                    {o.warnings && o.warnings.length > 0 ? o.warnings.join(' | ') : 'Clear'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {duplicateOrders.map((o) => (
        <div
          key={o.orderId}
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900"
        >
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Duplicate Protection ({o.customer}):</span> Message(s){' '}
            {o.duplicateMessageIds.map((id) => `#${id}`).join(', ')} matched order {o.orderId} and were NOT
            counted twice.
          </div>
        </div>
      ))}

      {/* Uncertain / Inquiries / Cancelled / Rejected */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            Uncertain, Inquiries, Cancelled &amp; Rejected ({uncertainOrInactiveOrders.length})
          </h2>
          <p className="text-xs text-slate-500">
            Kept strictly separate from active revenue and daily baking capacity.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Original / Latest Message</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">24h Notice</th>
                <th className="py-2.5 px-3">Reason / Action Needed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {uncertainOrInactiveOrders.map((o) => {
                const details = [...new Set([...(o.warnings || []), ...(o.flags || [])])];
                return (
                  <tr key={o.orderId} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{o.orderId}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{o.customer}</td>
                    <td className="py-3 px-3">
                      <StatusBadge label={o.status} />
                    </td>
                    <td className="py-3 px-3 text-slate-700">{o.latestMessagePreview}</td>
                    <td className="py-3 px-3 text-slate-600">{o.deliveryDateDisplay}</td>
                    <td className="py-3 px-3 text-slate-600">{o.noticeStatus}</td>
                    <td className="py-3 px-3 text-slate-600 max-w-md">
                      {details.length > 0 ? details.join(' | ') : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
