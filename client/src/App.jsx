import React, { useCallback, useEffect, useState } from 'react';
import { Menu, PlusCircle, RefreshCw, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import OverviewSection from './components/OverviewSection';
import OrdersSection from './components/OrdersSection';
import BillingSection from './components/BillingSection';
import BakingSection from './components/BakingSection';
import RepliesSection from './components/RepliesSection';
import MessagesSection from './components/MessagesSection';

const TAB_TITLES = {
  overview: {
    title: 'Operations Overview',
    subtitle: 'Real-time orders, billing, 4 kg/day capacity & WhatsApp reply summary',
  },
  orders: {
    title: 'Order Management',
    subtitle: 'Confirmed & pending-capacity orders separated from uncertain/inactive items',
  },
  billing: {
    title: 'Billing & Payments',
    subtitle: 'Automated itemized invoices, discounts, delivery fees & pending balances',
  },
  baking: {
    title: 'Baking Schedule',
    subtitle: 'Daily production load, 4 kg/day capacity limit & 24-hour advance notice checks',
  },
  replies: {
    title: 'Customer Replies',
    subtitle: 'Actionable WhatsApp reply drafts for unanswered customer threads',
  },
  messages: {
    title: 'WhatsApp Messages',
    subtitle: 'Paste new WhatsApp messages and manage persisted JSON transcripts',
  },
};

export default function App() {
  const [state, setState] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [modalText, setModalText] = useState('');
  const [modalDate, setModalDate] = useState('2026-12-16');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const fetchState = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load bakery dashboard state');
      const data = await res.json();
      setState(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const handleAppendMessages = async (newText, messageDate) => {
    try {
      setBusy(true);
      setError(null);
      const res = await fetch('/api/messages/append', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newText, messageDate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add messages');
      setState(data);
      showToast('Messages processed & all 4 outputs recalculated.');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleReplaceTranscript = async (rawText) => {
    try {
      setBusy(true);
      setError(null);
      const res = await fetch('/api/messages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText, defaultDate: state?.defaultDate || '2026-12-16' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save transcript');
      setState(data);
      showToast('Transcript saved & recalculated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetTranscript = async () => {
    try {
      setBusy(true);
      setError(null);
      const res = await fetch('/api/messages/reset', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset transcript');
      setState(data);
      showToast('Reset to the 15 initial assignment messages.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAnswered = async (messageKey) => {
    try {
      setBusy(true);
      const res = await fetch('/api/replies/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update reply status');
      setState(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const meta = TAB_TITLES[activeTab] || TAB_TITLES.overview;

  return (
    <div className="h-screen overflow-hidden flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        metrics={state?.metrics}
        onOpenPasteModal={() => setPasteModalOpen(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top White SaaS Header */}
        <header className="shrink-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-slate-900 truncate">{meta.title}</h1>
              <p className="text-xs text-slate-500 truncate">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {toast && (
              <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={fetchState}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setPasteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-2 shadow-sm"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Add Messages</span>
            </button>
          </div>
        </header>

        {/* Isolated Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="max-w-7xl w-full mx-auto">
            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            {loading || !state ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                Loading bakery management dashboard...
              </div>
            ) : (
              <>
                {activeTab === 'overview' && <OverviewSection state={state} onNavigate={setActiveTab} />}
                {activeTab === 'orders' && <OrdersSection state={state} />}
                {activeTab === 'billing' && <BillingSection state={state} />}
                {activeTab === 'baking' && <BakingSection state={state} />}
                {activeTab === 'replies' && (
                  <RepliesSection
                    state={state}
                    onToggleAnswered={handleToggleAnswered}
                    busy={busy}
                  />
                )}
                {activeTab === 'messages' && (
                  <MessagesSection
                    state={state}
                    onAppendMessages={handleAppendMessages}
                    onReplaceTranscript={handleReplaceTranscript}
                    onResetTranscript={handleResetTranscript}
                    busy={busy}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Quick Paste WhatsApp Messages Modal */}
      {pasteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add New WhatsApp Messages</h3>
                <p className="text-xs text-slate-500">
                  All orders, bills, baking plans, and replies recalculate automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Date (for lines without a Date: header)
              </label>
              <input
                type="date"
                value={modalDate}
                onChange={(e) => setModalDate(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <textarea
              rows={5}
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              placeholder={
                'Examples:\n18:05 Neha: Friday 4pm works for me!\n18:10 Priya: 1 kg red velvet for Saturday 5pm, pickup'
              }
              className="w-full rounded-lg border border-slate-200 p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !modalText.trim()}
                onClick={async () => {
                  const ok = await handleAppendMessages(modalText, modalDate);
                  if (ok) {
                    setModalText('');
                    setPasteModalOpen(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold"
              >
                Process Messages
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
