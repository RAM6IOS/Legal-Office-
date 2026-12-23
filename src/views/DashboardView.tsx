import { ArrowRight, Briefcase, CheckSquare, Gavel, MessageSquareText, Users } from 'lucide-react';
import { HearingStatusBadge, PriorityBadge } from '../components/StatusBadge';
import { formatDzd } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';

export const PRIOR_PERIOD_BILLED = 1_570_000;
export const PRIOR_PERIOD_COLLECTED = 1_150_000;

export function formatIsoToFr(dateIso: string): string {
  const parts = dateIso.split('-');
  if (parts.length !== 3) return dateIso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function DashboardView() {
  const { db, t, setActiveView, openCaseByRef, toggleTaskComplete } = useLegalStore();

  const activeCasesCount = 34 + db.cases.filter((c) => c.status !== 'Clôturé').length;
  const totalClientsCount = 119 + db.clients.length;
  const partCount = 83 + db.clients.filter((c) => c.type === 'Particulier').length;
  const entCount = 36 + db.clients.filter((c) => c.type === 'Entreprise').length;
  const upcomingHearings = db.hearings.filter((h) => !h.overdue);
  const upcomingCount = 3 + upcomingHearings.length;
  const pendingTasks = db.tasks.filter((tsk) => tsk.status !== 'Terminées');
  const pendingCount = 8 + pendingTasks.length;
  const urgentCount = pendingTasks.filter((tsk) => tsk.priority === 'Urgent' || tsk.priority === 'Haute').length + 1;

  const totalBilled =
    PRIOR_PERIOD_BILLED + db.payments.reduce((acc, p) => acc + p.amount, 0);
  const totalCollected =
    PRIOR_PERIOD_COLLECTED +
    db.payments
      .filter((p) => p.status === 'Payé')
      .reduce((acc, p) => acc + p.amount, 0);
  const totalRemaining = Math.max(0, totalBilled - totalCollected);

  const consultNewCount = db.consultations.filter((c) => c.status === 'Nouveau').length;
  const consultPendingCount = db.consultations.filter((c) => c.status === 'Contacté').length;
  const consultScheduledCount = db.consultations.filter(
    (c) => c.status === 'Rendez-vous planifié'
  ).length;
  const consultConvertedCount = db.consultations.filter(
    (c) => c.status === 'Converti en client'
  ).length;

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('dash_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('dash_subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[12px] font-medium text-on-surface-variant bg-surface border border-outline-subtle px-3 py-1.5 rounded tabular-nums">
            Dimanche 20/12/2026
          </span>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Indicateurs clés">
        <button
          type="button"
          onClick={() => setActiveView('cases')}
          className="text-start bg-surface border border-outline-subtle rounded-md p-5 shadow-sm hover:border-primary transition-colors duration-150 flex flex-col gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-label text-[13px] font-medium text-on-surface-variant">
              {t('kpi_active_cases')}
            </span>
            <Briefcase className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="font-headline text-[24px] font-semibold text-on-surface tabular-nums">
              {activeCasesCount}
            </p>
            <p className="font-body text-[13px] text-on-surface-variant mt-1">
              +{Math.max(4, db.cases.length - 1)} ouverts ce mois
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('clients')}
          className="text-start bg-surface border border-outline-subtle rounded-md p-5 shadow-sm hover:border-primary transition-colors duration-150 flex flex-col gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-label text-[13px] font-medium text-on-surface-variant">
              {t('kpi_clients')}
            </span>
            <Users className="w-4 h-4 text-on-surface-variant" />
          </div>
          <div>
            <p className="font-headline text-[24px] font-semibold text-on-surface tabular-nums">
              {totalClientsCount}
            </p>
            <p className="font-body text-[13px] text-on-surface-variant mt-1 tabular-nums">
              {partCount} particuliers · {entCount} entreprises
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('hearings')}
          className="text-start bg-surface border border-outline-subtle rounded-md p-5 shadow-sm hover:border-primary transition-colors duration-150 flex flex-col gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-label text-[13px] font-medium text-on-surface-variant">
              {t('kpi_upcoming_hearings')}
            </span>
            <Gavel className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="font-headline text-[24px] font-semibold text-on-surface tabular-nums">
              {upcomingCount}
            </p>
            <p className="font-body text-[13px] text-on-surface-variant mt-1">
              Dont 2 cette semaine
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('tasks')}
          className="text-start bg-surface border border-outline-subtle rounded-md p-5 shadow-sm hover:border-primary transition-colors duration-150 flex flex-col gap-3 cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-label text-[13px] font-medium text-on-surface-variant">
              {t('kpi_pending_tasks')}
            </span>
            <CheckSquare className="w-4 h-4 text-warning" />
          </div>
          <div>
            <p className="font-headline text-[24px] font-semibold text-on-surface tabular-nums">
              {pendingCount}
            </p>
            <p className="font-body text-[13px] text-error mt-1">
              {urgentCount} prioritaires aujourd’hui
            </p>
          </div>
        </button>
      </section>

      {/* Prochaines audiences (Full Width Table) */}
      <section className="bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-outline-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-on-surface">
              {t('upcoming_hearings_title')}
            </h2>
            <p className="font-body text-[13px] text-on-surface-variant">
              {t('upcoming_hearings_sub')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('agenda')}
            className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{t('see_full_agenda')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-subtle border-b border-outline-subtle">
              <tr>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Date et heure
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Client
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Référence du dossier
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Juridiction
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Type d’affaire
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Statut
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-subtle">
              {upcomingHearings.slice(0, 5).map((h) => (
                <tr key={h.id} className="hover:bg-surface-subtle transition-colors">
                  <td className="px-5 py-3.5 font-mono text-[12px] font-medium text-on-surface tabular-nums whitespace-nowrap">
                    {formatIsoToFr(h.dateIso)} · {h.time}
                  </td>
                  <td className="px-5 py-3.5 font-body text-[14px] text-on-surface">
                    {h.clientName}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[12px] font-medium tabular-nums">
                    <button
                      type="button"
                      onClick={() => openCaseByRef(h.caseRef)}
                      className="text-primary hover:underline cursor-pointer"
                    >
                      {h.caseRef}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 font-body text-[13px] text-on-surface-variant">
                    {h.court}
                  </td>
                  <td className="px-5 py-3.5 font-body text-[13px] text-on-surface">
                    {h.domain}
                  </td>
                  <td className="px-5 py-3.5">
                    <HearingStatusBadge status={h.status} overdue={h.overdue} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Demandes de consultation Widget */}
      <section className="bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-primary shrink-0" />
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              {t('dash_consult_title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('consultations')}
            className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{t('see_all')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setActiveView('consultations')}
            className="text-start p-3 rounded bg-surface-subtle border border-outline-subtle hover:border-primary transition-colors cursor-pointer"
          >
            <p className="font-label text-[12px] text-on-surface-variant">
              {t('dash_consult_new')}
            </p>
            <p className="font-headline text-[22px] font-semibold text-primary tabular-nums mt-0.5">
              {consultNewCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('consultations')}
            className="text-start p-3 rounded bg-surface-subtle border border-outline-subtle hover:border-primary transition-colors cursor-pointer"
          >
            <p className="font-label text-[12px] text-on-surface-variant">
              {t('dash_consult_pending')}
            </p>
            <p className="font-headline text-[22px] font-semibold text-warning tabular-nums mt-0.5">
              {consultPendingCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('consultations')}
            className="text-start p-3 rounded bg-surface-subtle border border-outline-subtle hover:border-primary transition-colors cursor-pointer"
          >
            <p className="font-label text-[12px] text-on-surface-variant">
              {t('dash_consult_scheduled')}
            </p>
            <p className="font-headline text-[22px] font-semibold text-on-surface tabular-nums mt-0.5">
              {consultScheduledCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('consultations')}
            className="text-start p-3 rounded bg-surface-subtle border border-outline-subtle hover:border-primary transition-colors cursor-pointer"
          >
            <p className="font-label text-[12px] text-on-surface-variant">
              {t('dash_consult_converted')}
            </p>
            <p className="font-headline text-[22px] font-semibold text-success tabular-nums mt-0.5">
              {consultConvertedCount}
            </p>
          </button>
        </div>
      </section>

      {/* Two-Column Lower Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tâches à effectuer (5 cols) */}
        <section className="lg:col-span-5 bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              {t('tasks_to_do')}
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('tasks')}
              className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {t('see_all')}
            </button>
          </div>
          <div className="divide-y divide-outline-subtle">
            {db.tasks.slice(0, 4).map((task) => {
              const done = task.status === 'Terminées';
              return (
                <label key={task.id} className="py-3 flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleTaskComplete(task.id)}
                    className="mt-0.5 rounded border-outline text-primary focus:ring-primary accent-primary"
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-body text-[14px] ${
                        done ? 'line-through text-on-surface-variant' : 'text-on-surface'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="font-body text-[13px] text-on-surface-variant">
                      {task.caseRef} · {task.dueLabel ?? `Échéance ${task.dueDate}`}
                    </p>
                  </div>
                  <PriorityBadge priority={task.priority} />
                </label>
              );
            })}
          </div>
        </section>

        {/* Dernières activités (4 cols) */}
        <section className="lg:col-span-4 bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            {t('recent_activity')}
          </h2>
          <ol className="relative border-s border-outline-subtle ms-2 flex flex-col gap-4 ps-4">
            {db.activities.slice(0, 4).map((act, idx) => (
              <li key={act.id} className="relative">
                <span
                  className={`absolute -start-[21px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface ${
                    idx === 0 || act.highlight ? 'bg-primary' : 'bg-outline'
                  }`}
                />
                <p className="font-body text-[13px] text-on-surface">
                  <span className="font-medium">{act.title}</span> {act.detail}
                </p>
                <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
                  {act.meta}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Activité financière (3 cols) */}
        <section className="lg:col-span-3 bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-[15px] font-semibold text-on-surface">
              {t('financial_overview')}
            </h2>
            <button
              type="button"
              onClick={() => setActiveView('billing')}
              className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {t('details')}
            </button>
          </div>
          <div className="flex flex-col gap-3">
            <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
              <p className="font-label text-[12px] text-on-surface-variant">{t('billed_fees')}</p>
              <p className="font-mono text-[15px] font-semibold text-on-surface tabular-nums mt-0.5">
                {formatDzd(totalBilled)}
              </p>
            </div>
            <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
              <p className="font-label text-[12px] text-on-surface-variant">
                {t('collected_fees')}
              </p>
              <p className="font-mono text-[15px] font-semibold text-success tabular-nums mt-0.5">
                {formatDzd(totalCollected)}
              </p>
            </div>
            <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
              <p className="font-label text-[12px] text-on-surface-variant">
                {t('remaining_fees')}
              </p>
              <p className="font-mono text-[15px] font-semibold text-warning tabular-nums mt-0.5">
                {formatDzd(totalRemaining)}
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
