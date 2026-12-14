import React from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, Download } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { exportLedgerToCsv, getMemberWalletSummary } from '../../engine/skillswapEngine';

export const CreditWalletView: React.FC = () => {
  const { state, notify } = useSkillSwap();
  const member = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const wallet = getMemberWalletSummary(member.id, state.ledger);

  const handleExportCsv = () => {
    const csv = exportLedgerToCsv(member.name, wallet.entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${member.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'CSV Exported', 'Your complete credit transaction history has been downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Credit Wallet</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transparent ledger-backed time credits. Balance always equals initial grant + sum of all transactions.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start"
        >
          <Download className="w-4 h-4 text-violet-500" />
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-600/15 to-blue-600/10 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-violet-600 dark:text-violet-300">
            <span>Current Balance</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="mt-2 text-3xl font-display font-bold">{wallet.balance} credits</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Earned & Granted</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-display font-bold text-emerald-500">
            +{wallet.totalEarned}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Spent</span>
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-display font-bold text-rose-500">-{wallet.totalSpent}</p>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display font-bold text-base">Transaction Ledger</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Type</th>
                <th className="py-3 px-5">Description</th>
                <th className="py-3 px-5">Related Session</th>
                <th className="py-3 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
              {wallet.entries.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                  <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(tx.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3.5 px-5">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {tx.type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-medium text-xs sm:text-sm">{tx.description}</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-400">
                    {tx.relatedBookingId || '—'}
                  </td>
                  <td
                    className={`py-3.5 px-5 text-right font-bold whitespace-nowrap ${
                      tx.amount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} cr
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
