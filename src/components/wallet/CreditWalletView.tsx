import React from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, Download } from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import { exportTransactionsToCsv, getMemberWalletSummary } from '../../engine/campusgearEngine';

export const CreditWalletView: React.FC = () => {
  const { state, notify } = useCampusGear();
  const member = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const wallet = getMemberWalletSummary(member.id, state.transactions);

  const handleExport = () => {
    const csv = exportTransactionsToCsv(wallet.history);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusgear-wallet-${member.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'CSV Exported', 'Transaction history downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Credit Wallet</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Every member starts with 10 credits. Balance always equals 10 + sum of all transactions.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] self-start"
        >
          <Download className="w-4 h-4 text-blue-500" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-600/15 to-violet-600/10 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-500">
            <span>Current Balance</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="mt-2 text-3xl font-display font-bold">{wallet.balance} credits</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Earned</span>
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

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display font-bold text-base">Transaction Ledger</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase text-slate-400">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Type</th>
                <th className="py-3 px-5">Description</th>
                <th className="py-3 px-5">Rental ID</th>
                <th className="py-3 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
              {wallet.history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    No transactions yet. Starting balance: 10 credits.
                  </td>
                </tr>
              ) : (
                wallet.history.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3.5 px-5 text-xs text-slate-500">
                      {new Date(tx.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800">
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs sm:text-sm font-medium">{tx.description}</td>
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-400">{tx.rentalId}</td>
                    <td
                      className={`py-3.5 px-5 text-right font-bold ${
                        tx.amount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} cr
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
