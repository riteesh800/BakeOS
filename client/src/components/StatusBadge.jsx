import React from 'react';

const BADGE_STYLES = {
  Confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  'Confirmed (Time Needed)': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Capacity Confirmation': 'bg-red-50 text-red-700 border-red-200',
  'Uncertain / Needs Clarification': 'bg-orange-50 text-orange-700 border-orange-200',
  'Inquiry / Availability Check': 'bg-sky-50 text-sky-700 border-sky-200',
  'Rejected (24h Notice)': 'bg-red-50 text-red-700 border-red-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  'FULLY PAID': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Partial Advance': 'bg-amber-50 text-amber-700 border-amber-200',
  Unpaid: 'bg-orange-50 text-orange-700 border-orange-200',
  Answered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Unanswered: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function StatusBadge({ label }) {
  const cls = BADGE_STYLES[label] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
}
