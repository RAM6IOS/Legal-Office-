import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PaymentStatusBadge } from '../components/StatusBadge';
import { formatDzd, PAYMENT_STATUSES } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type { PaymentStatus } from '../types/legal';
import { PRIOR_PERIOD_BILLED, PRIOR_PERIOD_COLLECTED } from './DashboardView';

export function BillingView() {
  const { db, t, openCaseByRef, updatePaymentStatus, showToast } = useLegalStore();
  const [statusFilter, setStatusFilter] = useState<'Tous' | PaymentStatus>('Tous');

  const totalBilled =
    PRIOR_PERIOD_BILLED + db.payments.reduce((acc, p) => acc + p.amount, 0);
  const totalCollected =
    PRIOR_PERIOD_COLLECTED +
    db.payments
      .filter((p) => p.status === 'Payé')
      .reduce((acc, p) => acc + p.amount, 0);
  const totalUnpaid = Math.max(0, totalBilled - totalCollected);
  const recoveryRate =
    totalBilled > 0 ? ((totalCollected / totalBilled) * 100).toFixed(1).replace('.', ',') : '0,0';
  const pendingInvoicesCount =
    2 + db.payments.filter((p) => p.status !== 'Payé').length;

  const filteredPayments = useMemo(() => {
    return db.payments.filter((p) => statusFilter === 'Tous' || p.status === statusFilter);
  }, [db.payments, statusFilter]);

  const handleExportCsv = () => {
    const header = 'Client,Dossier,Description,Montant (DZD),Date,Mode,Statut';
    const rows = filteredPayments.map((p) =>
      [p.clientName, p.caseRef, p.description, p.amount, p.date, p.mode, p.status]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'honoraires_legal_office_2026.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Export CSV généré.');
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('billing_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('billing_sub')}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded border border-outline-subtle bg-surface hover:bg-surface-subtle font-label text-[13px] font-medium text-on-surface cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t('export_csv')}</span>
        </button>
      </div>

      {/* 3 Financial KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm">
          <p className="font-label text-[13px] font-medium text-on-surface-variant">
            {t('billed_fees')}
          </p>
          <p className="font-mono text-[24px] font-semibold text-on-surface tabular-nums mt-2">
            {formatDzd(totalBilled)}
          </p>
          <p className="font-body text-[13px] text-on-surface-variant mt-1">Exercice 2026</p>
        </div>
        <div className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm">
          <p className="font-label text-[13px] font-medium text-on-surface-variant">
            {t('collected_fees')}
          </p>
          <p className="font-mono text-[24px] font-semibold text-success tabular-nums mt-2">
            {formatDzd(totalCollected)}
          </p>
          <p className="font-body text-[13px] text-on-surface-variant mt-1 tabular-nums">
            {recoveryRate} % recouvrés
          </p>
        </div>
        <div className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm">
          <p className="font-label text-[13px] font-medium text-on-surface-variant">
            {t('unpaid_fees')}
          </p>
          <p className="font-mono text-[24px] font-semibold text-warning tabular-nums mt-2">
            {formatDzd(totalUnpaid)}
          </p>
          <p className="font-body text-[13px] text-on-surface-variant mt-1">
            {pendingInvoicesCount} factures en attente
          </p>
        </div>
      </section>

      {/* Payments Table */}
      <section className="bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-outline-subtle flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            Transactions récentes
          </h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Tous' | PaymentStatus)}
            className="rounded border border-outline-subtle bg-surface-subtle px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
          >
            <option value="Tous">Tous les statuts</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-subtle border-b border-outline-subtle">
              <tr>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Client
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Dossier associé
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Description
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Montant
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Date
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Mode de paiement
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Statut
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-subtle">
              {filteredPayments.map((p) => (
                <tr key={p.id} className="hover:bg-surface-subtle transition-colors">
                  <td className="px-5 py-3.5 font-body text-[14px] font-medium text-on-surface">
                    {p.clientName}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[12px] font-medium tabular-nums">
                    <button
                      type="button"
                      onClick={() => openCaseByRef(p.caseRef)}
                      className="text-primary hover:underline cursor-pointer"
                    >
                      {p.caseRef}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 font-body text-[13px] text-on-surface-variant">
                    {p.description}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[12px] font-medium text-on-surface tabular-nums whitespace-nowrap">
                    {formatDzd(p.amount)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums">
                    {p.date}
                  </td>
                  <td className="px-5 py-3.5 font-body text-[13px] text-on-surface whitespace-nowrap">
                    {p.mode}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <PaymentStatusBadge status={p.status} />
                      <select
                        value={p.status}
                        onChange={(e) => {
                          const next = e.target.value as PaymentStatus;
                          updatePaymentStatus(p.id, next);
                          showToast(`Statut de paiement mis à jour : ${next}.`);
                        }}
                        aria-label={`Changer le statut de ${p.clientName}`}
                        className="text-[11px] font-label rounded border border-outline-subtle bg-surface px-1.5 py-0.5 text-on-surface-variant hover:border-primary focus:outline-none cursor-pointer"
                      >
                        {PAYMENT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
