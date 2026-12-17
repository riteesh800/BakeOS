import React, { useEffect, useState } from 'react';
import { PlusCircle, RotateCcw, Save } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function MessagesSection({
  state,
  onAppendMessages,
  onReplaceTranscript,
  onResetTranscript,
  busy,
}) {
  const [newMessagesText, setNewMessagesText] = useState('');
  const [messageDate, setMessageDate] = useState('2026-12-16');
  const [fullTranscript, setFullTranscript] = useState(state.rawText || '');

  useEffect(() => {
    setFullTranscript(state.rawText || '');
  }, [state.rawText]);

  const handleAppend = async (e) => {
    e.preventDefault();
    if (!newMessagesText.trim()) return;
    const ok = await onAppendMessages(newMessagesText, messageDate);
    if (ok) setNewMessagesText('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Paste New Messages */}
        <form
          onSubmit={handleAppend}
          className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Paste New WhatsApp Messages</h2>
              <p className="text-xs text-slate-500">
                Appends to local JSON store and recalculates orders, bills, schedules &amp; replies
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Message Date (used when lines do not start with a Date: header)
            </label>
            <input
              type="date"
              value={messageDate}
              onChange={(e) => setMessageDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <textarea
            rows={5}
            value={newMessagesText}
            onChange={(e) => setNewMessagesText(e.target.value)}
            placeholder={
              '18:05 Neha: Can we shift to Friday 5pm?\n18:10 Priya: 1 kg red velvet for Saturday 3pm, pickup'
            }
            className="w-full rounded-lg border border-slate-200 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            disabled={busy || !newMessagesText.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            Add &amp; Recalculate All Outputs
          </button>
        </form>

        {/* Full Transcript Editor */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Persisted Message Log</h2>
              <p className="text-xs text-slate-500">
                Stored locally in JSON (`data/messages.json` &amp; `data/orders.json`)
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onResetTranscript}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to 15 Initial Msgs
            </button>
          </div>

          <textarea
            rows={7}
            value={fullTranscript}
            onChange={(e) => setFullTranscript(e.target.value)}
            className="w-full rounded-lg border border-slate-200 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => onReplaceTranscript(fullTranscript)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 transition-colors"
          >
            <Save className="h-4 w-4" />
            Save &amp; Reprocess Transcript
          </button>
        </div>
      </div>

      {/* Parsed Messages Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">
          Parsed WhatsApp Message Audit ({state.messages.length} messages)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Date &amp; Time</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Intent</th>
                <th className="py-2.5 px-3">Message</th>
                <th className="py-2.5 px-3">Extracted Signals / Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.messages.map((m) => (
                <tr key={m.messageId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono text-slate-500">{m.messageId}</td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {m.msgDate} {m.msgTime}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{m.sender}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={m.intent.replace('_', ' ')} />
                  </td>
                  <td className="py-2.5 px-3 text-slate-800">{m.body}</td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {m.flags && m.flags.length > 0 ? m.flags.join('; ') : m.notes}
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
