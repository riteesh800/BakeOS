import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  CreditCard,
  CalendarClock,
  MessageSquareReply,
  MessageSquareText,
  CakeSlice,
  PlusCircle,
  AlertTriangle,
} from 'lucide-react';
import { formatInr } from '../utils/formatters';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Order Management', icon: ClipboardList },
  { id: 'billing', label: 'Billing & Payments', icon: CreditCard },
  { id: 'baking', label: 'Baking Schedule', icon: CalendarClock },
  { id: 'replies', label: 'Customer Replies', icon: MessageSquareReply },
  { id: 'messages', label: 'WhatsApp Messages', icon: MessageSquareText },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  metrics,
  onOpenPasteModal,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-full shrink-0 overflow-hidden bg-[#0A1931] text-white flex flex-col border-r border-[#173461] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-5 border-b border-[#173461]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
              <CakeSlice className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white">Solopreneur OS</div>
              <div className="text-xs text-blue-200/80">Meera&apos;s Bakery · BLR</div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-4">
          <button
            type="button"
            onClick={() => {
              onOpenPasteModal();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold py-2.5 px-3 transition-colors shadow-sm"
          >
            <PlusCircle className="h-4 w-4" />
            Paste WhatsApp Msg
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto overscroll-contain">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'replies' && metrics?.unansweredReplies > 0
                ? metrics.unansweredReplies
                : item.id === 'baking' && metrics?.thursdayOverflowKg > 0
                ? `!`
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-[#13294B] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-blue-300'}`} />
                  {item.label}
                </span>
                {badge !== null && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                      badge === '!'
                        ? 'bg-red-500 text-white'
                        : active
                        ? 'bg-blue-800 text-blue-100'
                        : 'bg-[#173461] text-blue-200'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {metrics && (
          <div className="shrink-0 p-4 m-3 rounded-xl bg-[#0F2547] border border-[#1E3A68] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-blue-200/80">Active Order Value</span>
              <span className="font-bold text-white">{formatInr(metrics.activeOrderValue)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-blue-200/80">Thu Cake Demand</span>
              <span
                className={`font-bold ${
                  metrics.thursdayOverflowKg > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {metrics.thursdayCakeDemandKg} / {metrics.thursdayCapacityKg} kg
              </span>
            </div>
            {metrics.thursdayOverflowKg > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-red-300 bg-red-950/60 border border-red-800/60 rounded-lg px-2 py-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                <span>+{metrics.thursdayOverflowKg} kg Thu capacity overflow</span>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
