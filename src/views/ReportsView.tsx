import { useState } from 'react';
import { Download } from 'lucide-react';
import { formatDzd, LEGAL_DOMAINS } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import { PRIOR_PERIOD_BILLED, PRIOR_PERIOD_COLLECTED } from './DashboardView';

const BASE_MONTHLY = [
  { label: 'Juil', baseCount: 6, heightPx: 60 },
  { label: 'Août', baseCount: 4, heightPx: 45 },
  { label: 'Sept', baseCount: 9, heightPx: 90 },
  { label: 'Oct', baseCount: 11, heightPx: 110 },
  { label: 'Nov', baseCount: 9, heightPx: 95 },
  { label: 'Déc', baseCount: 13, heightPx: 125 },
];

export function ReportsView() {
  const { db, t, showToast } = useLegalStore();
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const statusCounts = {
    'En cours': 22 + db.cases.filter((c) => c.status === 'En cours').length,
    'En attente': 8 + db.cases.filter((c) => c.status === 'En attente').length,
    Nouveau: 4 + db.cases.filter((c) => c.status === 'Nouveau').length,
    Clôturé: 15 + db.cases.filter((c) => c.status === 'Clôturé').length,
  };

  const maxStatus = Math.max(44, ...Object.values(statusCounts));

  const domainBase: Record<string, number> = {
    'Droit commercial': 13,
    'Droit immobilier': 10,
    'Droit du travail': 8,
    'Droit de la famille': 7,
    'Droit civil': 7,
    'Droit pénal': 4,
  };

  const domainStats = LEGAL_DOMAINS.map((dom) => ({
    domain: dom,
    count: (domainBase[dom] ?? 0) + db.cases.filter((c) => c.domain === dom).length,
  })).sort((a, b) => b.count - a.count);

  const totalBilled =
    PRIOR_PERIOD_BILLED + db.payments.reduce((acc, p) => acc + p.amount, 0);
  const totalCollected =
    PRIOR_PERIOD_COLLECTED +
    db.payments
      .filter((p) => p.status === 'Payé')
      .reduce((acc, p) => acc + p.amount, 0);
  const recoveryRate =
    totalBilled > 0 ? ((totalCollected / totalBilled) * 100).toFixed(1).replace('.', ',') : '0,0';

  const partClients = 83 + db.clients.filter((c) => c.type === 'Particulier').length;
  const entClients = 36 + db.clients.filter((c) => c.type === 'Entreprise').length;
  const totalClients = partClients + entClients;
  const partPct = totalClients > 0 ? Math.round((partClients / totalClients) * 100) : 0;
  const entPct = 100 - partPct;

  const extraCases = Math.max(0, db.cases.length - 5);

  const handleExportReport = () => {
    const lines = [
      'Rapport Analytique — Legal Office (Exercice 2026)',
      '',
      'Dossiers par statut',
      ...Object.entries(statusCounts).map(([k, v]) => `${k},${v}`),
      '',
      'Dossiers par domaine juridique',
      ...domainStats.map((d) => `${d.domain},${d.count}`),
      '',
      `Taux de recouvrement,${recoveryRate} %`,
      `Total encaissé,${formatDzd(totalCollected)}`,
      `Clients Particuliers,${partClients} (${partPct} %)`,
      `Clients Entreprises,${entClients} (${entPct} %)`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rapport_legal_office_2026.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Rapport exporté au format CSV.');
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('reports_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('reports_sub')}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportReport}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded border border-outline-subtle bg-surface hover:bg-surface-subtle font-label text-[13px] font-medium text-on-surface cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t('export_csv')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dossiers par statut */}
        <section className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            Nombre de dossiers par statut
          </h2>
          <div className="flex flex-col gap-3">
            {(
              [
                ['En cours', statusCounts['En cours'], 'bg-primary'],
                ['En attente', statusCounts['En attente'], 'bg-warning'],
                ['Nouveau', statusCounts.Nouveau, 'bg-info'],
                ['Clôturé', statusCounts.Clôturé, 'bg-success'],
              ] as const
            ).map(([label, val, color]) => {
              const pct = Math.min(100, Math.round((val / maxStatus) * 100));
              return (
                <div key={label}>
                  <div className="flex justify-between text-[13px] mb-1">
                    <span className="text-on-surface">{label}</span>
                    <span className="font-mono text-[12px] tabular-nums">{val}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className={`h-2.5 rounded-full ${color} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dossiers par domaine juridique */}
        <section className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            Dossiers par domaine juridique
          </h2>
          <div className="grid grid-cols-2 gap-3 text-[13px]">
            {domainStats.map((item) => (
              <div
                key={item.domain}
                className="p-3 rounded bg-surface-subtle border border-outline-subtle flex justify-between items-center gap-2"
              >
                <span className="text-on-surface truncate">{item.domain}</span>
                <span className="font-mono text-[12px] font-medium text-primary tabular-nums shrink-0">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Activité mensuelle */}
        <section className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            Activité mensuelle des dossiers (S2 2026)
          </h2>
          <div className="h-44 flex items-end justify-between gap-3 pt-6 border-b border-outline-subtle pb-2">
            {BASE_MONTHLY.map((m, i) => {
              const isDec = i === BASE_MONTHLY.length - 1;
              const val = isDec ? m.baseCount + extraCases : m.baseCount;
              const h = isDec ? Math.min(136, m.heightPx + extraCases * 5) : m.heightPx;
              const isHovered = hoveredMonth === m.label;
              return (
                <div
                  key={m.label}
                  className="flex-1 flex flex-col items-center gap-1.5 relative"
                  onMouseEnter={() => setHoveredMonth(m.label)}
                  onMouseLeave={() => setHoveredMonth(null)}
                >
                  {isHovered && (
                    <span className="absolute -top-6 px-1.5 py-0.5 rounded bg-on-background text-surface font-mono text-[11px] tabular-nums whitespace-nowrap">
                      {val} dossiers
                    </span>
                  )}
                  <div
                    className={`w-full max-w-10 rounded-t transition-colors duration-150 ${
                      isDec || isHovered ? 'bg-primary' : 'bg-primary-container'
                    }`}
                    style={{ height: `${h}px` }}
                  />
                  <span
                    className={`font-mono text-[12px] ${
                      isDec ? 'text-on-surface font-medium' : 'text-on-surface-variant'
                    }`}
                  >
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Synthèse paiements & clientèle */}
        <section className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
              Synthèse paiements &amp; clientèle
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded bg-surface-subtle border border-outline-subtle">
                <p className="font-label text-[12px] text-on-surface-variant">
                  Taux de recouvrement
                </p>
                <p className="font-mono text-[18px] font-semibold text-success tabular-nums mt-1">
                  {recoveryRate} %
                </p>
              </div>
              <div className="p-3.5 rounded bg-surface-subtle border border-outline-subtle">
                <p className="font-label text-[12px] text-on-surface-variant">
                  Total encaissé
                </p>
                <p className="font-mono text-[18px] font-semibold text-on-surface tabular-nums mt-1">
                  {formatDzd(totalCollected)}
                </p>
              </div>
              <div className="p-3.5 rounded bg-surface-subtle border border-outline-subtle">
                <p className="font-label text-[12px] text-on-surface-variant">
                  Clients Particuliers
                </p>
                <p className="font-mono text-[18px] font-semibold text-on-surface tabular-nums mt-1">
                  {partClients} ({partPct} %)
                </p>
              </div>
              <div className="p-3.5 rounded bg-surface-subtle border border-outline-subtle">
                <p className="font-label text-[12px] text-on-surface-variant">
                  Clients Entreprises
                </p>
                <p className="font-mono text-[18px] font-semibold text-primary tabular-nums mt-1">
                  {entClients} ({entPct} %)
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
