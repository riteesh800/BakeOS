import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  IndianRupee,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flame,
  ArrowRight,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatInr } from '../utils/formatters';

export default function OverviewSection({ state, onNavigate }) {
  const { metrics, charts, activeOrders, uncertainOrInactiveOrders, bakingPlans } = state;

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Order Value
            </span>
            <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatInr(metrics.activeOrderValue)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-blue-600">{metrics.activeOrdersCount} active</span>
            <span>·</span>
            <span>{metrics.pendingCapacityCount} pending capacity</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Amount Paid
            </span>
            <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            {formatInr(metrics.amountPaid)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {Math.round((metrics.amountPaid / Math.max(metrics.activeOrderValue, 1)) * 100)}% collected
            (Rohit + Kavya GPay)
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Amount Pending
            </span>
            <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">
            {formatInr(metrics.amountPending)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Repeat discounts applied: {formatInr(metrics.totalDiscount)}
          </div>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-sm ${
            metrics.thursdayOverflowKg > 0
              ? 'bg-red-50/40 border-red-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Thursday Cake Demand
            </span>
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                metrics.thursdayOverflowKg > 0
                  ? 'bg-red-100 text-red-600'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                metrics.thursdayOverflowKg > 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {metrics.thursdayCakeDemandKg} kg
            </span>
            <span className="text-sm font-medium text-slate-500">
              / {metrics.thursdayCapacityKg} kg cap
            </span>
          </div>
          <div className="mt-2 text-xs font-semibold">
            {metrics.thursdayOverflowKg > 0 ? (
              <span className="text-red-600">
                +{metrics.thursdayOverflowKg} kg OVERFLOW (Neha reschedule needed)
              </span>
            ) : (
              <span className="text-emerald-600">Within 4 kg daily limit</span>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Capacity Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Daily Cake Demand vs. 4 kg Capacity
              </h3>
              <p className="text-xs text-slate-500">
                Blue = within 4 kg limit · Red = capacity overflow
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('baking')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              Schedule <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.dailyCapacity} margin={{ top: 12, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  domain={[0, (max) => Math.max(5, Math.ceil(max + 1))]}
                  unit=" kg"
                  tick={{ fontSize: 12, fill: '#475569' }}
                />
                <Tooltip
                  formatter={(value, name) => [
                    `${value} kg`,
                    name === 'withinCapacityKg' ? 'Within Limit' : 'Overflow',
                  ]}
                />
                <ReferenceLine
                  y={4}
                  stroke="#DC2626"
                  strokeDasharray="4 4"
                  label={{ value: '4 kg Limit', position: 'insideTopRight', fill: '#DC2626', fontSize: 11 }}
                />
                <Bar dataKey="withinCapacityKg" stackId="cake" fill="#2563EB" radius={[0, 0, 0, 0]} />
                <Bar dataKey="overflowKg" stackId="cake" fill="#DC2626" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Order Pipeline Status</h3>
              <p className="text-xs text-slate-500">
                {state.orders.length} total customer records
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              Orders <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.orderStatusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {charts.orderStatusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Customer Billing Chart + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Billing & Payment Status by Customer</h3>
              <p className="text-xs text-slate-500">
                Green = Paid · Amber = Pending
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              Billing <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.customerBilling} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="customer" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip formatter={(val, key) => [formatInr(val), key === 'amountPaid' ? 'Paid' : 'Pending']} />
                <Bar dataKey="amountPaid" stackId="bill" fill="#16A34A" name="Paid" />
                <Bar
                  dataKey="pendingAmount"
                  stackId="bill"
                  fill="#F59E0B"
                  name="Pending"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Priority Alerts</h3>
            <span className="text-xs font-semibold text-slate-500">
              {metrics.unansweredReplies} replies waiting
            </span>
          </div>
          <div className="space-y-2.5 overflow-y-auto max-h-64 pr-1">
            {bakingPlans
              .filter((p) => p.isOverCapacity)
              .map((p) => (
                <div
                  key={p.bakingDate}
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900"
                >
                  <div className="font-bold flex items-center gap-1.5 text-red-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {p.dayLabel}: +{p.overflowKg} kg Overflow
                  </div>
                  <div className="mt-1 text-red-800">{p.warnings[0]}</div>
                </div>
              ))}

            {activeOrders
              .filter((o) => o.duplicateFlagged || o.earliestValidTimeLabel)
              .map((o) => (
                <div
                  key={o.orderId}
                  className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{o.customer}</span>
                    <StatusBadge label={o.status} />
                  </div>
                  <div className="mt-1">
                    {o.earliestValidTimeLabel && `Confirm slot ≥ ${o.earliestValidTimeLabel} (24h rule). `}
                    {o.duplicateFlagged && 'Duplicate message flagged (1x counted).'}
                  </div>
                </div>
              ))}

            {uncertainOrInactiveOrders.map((o) => (
              <div
                key={o.orderId}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{o.customer}</span>
                  <StatusBadge label={o.status} />
                </div>
                <div className="mt-1 text-slate-600 truncate">{o.latestMessagePreview}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Compact Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900">Active & Pending-Capacity Orders</h3>
          <span className="text-xs text-slate-500">
            Excludes cancelled, rejected, and unconfirmed inquiries
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Items</th>
                <th className="py-2.5 px-3">Date &amp; Slot</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Order Status</th>
                <th className="py-2.5 px-3 text-right">Bill</th>
                <th className="py-2.5 px-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeOrders.map((o) => (
                <tr key={o.orderId} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{o.customer}</td>
                  <td className="py-2.5 px-3 text-slate-700">{o.itemsSummary}</td>
                  <td className="py-2.5 px-3 text-slate-700">
                    {o.deliveryDateDisplay}
                    {o.earliestValidTimeLabel && (
                      <span className="block text-[11px] text-amber-700 font-medium">
                        24h min: ≥ {o.earliestValidTimeLabel}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{o.fulfillmentSummary}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={o.status} />
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                    {formatInr(o.totalBill)}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={o.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
