import React, { useState } from 'react';
import { Check, Copy, CheckCircle2, RotateCcw } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function RepliesSection({ state, onToggleAnswered, busy }) {
  const [filter, setFilter] = useState('All');
  const [copiedKey, setCopiedKey] = useState(null);

  const visibleReplies =
    filter === 'Unanswered'
      ? state.replies.filter((r) => !r.isAnswered)
      : state.replies;

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Customer WhatsApp Replies ({state.metrics.unansweredReplies} unanswered)
          </h2>
          <p className="text-xs text-slate-500">
            Includes Neha&apos;s capacity-overflow reschedule notice, Imran&apos;s 2 kg / 5:00 PM confirmation, and Rohit&apos;s paid confirmation (no payment ask).
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
          {['All', 'Unanswered'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                filter === tab ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visibleReplies.length === 0 ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center text-sm font-medium text-emerald-800">
          All customer threads have been marked as answered!
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleReplies.map((r) => (
            <div
              key={r.messageKey}
              className={`rounded-xl border p-5 shadow-sm flex flex-col justify-between ${
                r.statusCategory === 'Pending Capacity Confirmation'
                  ? 'bg-red-50/30 border-red-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{r.customer}</span>
                      <span className="text-[11px] text-slate-400">
                        Msg #{r.latestMessageId} · {r.latestTimeDisplay}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <StatusBadge label={r.statusCategory} />
                      <StatusBadge label={r.isAnswered ? 'Answered' : 'Unanswered'} />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(r.messageKey, r.replyText)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {copiedKey === r.messageKey ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onToggleAnswered(r.messageKey)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        r.isAnswered
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-blue-600 text-white hover:bg-blue-500'
                      }`}
                    >
                      {r.isAnswered ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" /> Reopen
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Mark Sent
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-xs font-medium text-slate-500 mb-2">{r.reasonSummary}</div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-800 leading-relaxed font-medium">
                  {r.replyText}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
