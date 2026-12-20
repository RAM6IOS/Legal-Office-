import React, { useMemo, useState } from 'react';
import { ArrowLeft, FolderPlus, Lock, Plus } from 'lucide-react';
import { CaseStatusBadge } from '../components/StatusBadge';
import { ModalShell } from '../components/Modals';
import type { ModalKey } from '../components/Layout';
import { CASE_STATUSES, formatDzd, LEGAL_DOMAINS } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type { CaseStatus, LegalCase } from '../types/legal';
import { formatIsoToFr } from './DashboardView';

export function CasesView({ onOpenModal }: { onOpenModal: (key: ModalKey) => void }) {
  const {
    db,
    t,
    selectedCaseId,
    setSelectedCaseId,
    updateCaseStatus,
    updateCaseNotes,
    addCaseTimeline,
    toggleTaskComplete,
    openClientByName,
    setActiveView,
    showToast,
  } = useLegalStore();

  const [statusFilter, setStatusFilter] = useState<'Tous' | CaseStatus>('Tous');
  const [domainFilter, setDomainFilter] = useState<string>('Tous');
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityText, setActivityText] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');

  const filteredCases = useMemo(() => {
    return db.cases.filter((c) => {
      const matchSt = statusFilter === 'Tous' || c.status === statusFilter;
      const matchDom = domainFilter === 'Tous' || c.domain === domainFilter;
      return matchSt && matchDom;
    });
  }, [db.cases, statusFilter, domainFilter]);

  const activeCase: LegalCase | null = useMemo(
    () => db.cases.find((c) => c.id === selectedCaseId) ?? null,
    [db.cases, selectedCaseId]
  );

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !activityText.trim()) return;
    addCaseTimeline(activeCase.id, activityText.trim());
    setActivityText('');
    setActivityModalOpen(false);
    showToast('Activité ajoutée à la chronologie du dossier.');
  };

  if (activeCase) {
    const linkedHearings = db.hearings.filter((h) => h.caseRef === activeCase.ref);
    const linkedDocs = db.documents.filter((d) => d.caseRef === activeCase.ref);
    const linkedTasks = db.tasks.filter((tsk) => tsk.caseRef === activeCase.ref);
    const linkedPayments = db.payments.filter((p) => p.caseRef === activeCase.ref);
    const collected =
      linkedPayments.length > 0
        ? linkedPayments
            .filter((p) => p.status === 'Payé' || p.status === 'Partiel')
            .reduce((sum, p) => sum + p.amount, 0)
        : activeCase.collectedFees;
    const due = Math.max(0, activeCase.agreedFees - collected);
    const clientRecord = db.clients.find((cl) => cl.name === activeCase.clientName);

    return (
      <>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 flex-col sm:flex-row">
            <button
              type="button"
              onClick={() => setSelectedCaseId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-subtle bg-surface hover:bg-surface-subtle font-label text-[13px] font-medium cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              <span>Retour aux dossiers</span>
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[12px] font-medium text-primary">
                  {activeCase.ref}
                </span>
                <CaseStatusBadge status={activeCase.status} />
                <select
                  value={activeCase.status}
                  onChange={(e) => {
                    updateCaseStatus(activeCase.id, e.target.value as CaseStatus);
                    showToast(`Statut mis à jour : ${e.target.value}`);
                  }}
                  aria-label="Changer le statut du dossier"
                  className="text-[12px] font-label rounded border border-outline-subtle bg-surface px-2 py-0.5 focus:border-primary focus:outline-none"
                >
                  {CASE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background mt-0.5">
                {activeCase.subject}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivityModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une activité</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="bg-surface border border-outline-subtle rounded-md p-5">
                <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                  Informations générales
                </h2>
                <dl className="grid grid-cols-2 gap-y-2.5 text-[13px]">
                  <dt className="text-on-surface-variant">Domaine</dt>
                  <dd className="text-on-surface font-medium">{activeCase.domain}</dd>
                  <dt className="text-on-surface-variant">Ouverture</dt>
                  <dd className="font-mono text-[12px] tabular-nums">{activeCase.openDate}</dd>
                  <dt className="text-on-surface-variant">Avocat responsable</dt>
                  <dd className="text-on-surface">{activeCase.lawyer}</dd>
                </dl>
              </section>
              <section className="bg-surface border border-outline-subtle rounded-md p-5">
                <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                  Informations judiciaires
                </h2>
                <dl className="grid grid-cols-2 gap-y-2.5 text-[13px]">
                  <dt className="text-on-surface-variant">Juridiction</dt>
                  <dd className="text-on-surface font-medium">{activeCase.court}</dd>
                  <dt className="text-on-surface-variant">Chambre / Section</dt>
                  <dd className="text-on-surface">{activeCase.chamber}</dd>
                  <dt className="text-on-surface-variant">N° de rôle</dt>
                  <dd className="font-mono text-[12px] tabular-nums">{activeCase.roleNumber}</dd>
                </dl>
              </section>
            </div>

            {/* Chronologie du dossier */}
            <section className="bg-surface border border-outline-subtle rounded-md p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-title text-[15px] font-semibold text-on-surface">
                  Chronologie du dossier
                </h2>
                <button
                  type="button"
                  onClick={() => setActivityModalOpen(true)}
                  className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                >
                  + Ajouter une activité
                </button>
              </div>
              <ol className="border-s border-outline-subtle ms-2 ps-5 flex flex-col gap-4">
                {activeCase.timeline.map((item, idx) => (
                  <li key={item.id} className="relative">
                    <span
                      className={`absolute -start-[25px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface ${
                        idx === 0 ? 'bg-primary' : 'bg-outline'
                      }`}
                    />
                    <p className="font-body text-[13px] text-on-surface">
                      <span className="font-mono text-[12px] text-on-surface-variant">
                        {item.date}
                      </span>{' '}
                      · {item.text}
                    </p>
                    {item.author && (
                      <p className="font-label text-[12px] text-on-surface-variant mt-0.5">
                        {item.author}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            {/* Audiences & Documents */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="bg-surface border border-outline-subtle rounded-md p-5">
                <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                  Audiences et rendez-vous
                </h2>
                {linkedHearings.length > 0 ? (
                  <ul className="flex flex-col gap-2 text-[13px]">
                    {linkedHearings.map((h) => (
                      <li
                        key={h.id}
                        className="p-2.5 rounded bg-surface-subtle border border-outline-subtle"
                      >
                        <span className="font-mono text-[12px] text-primary tabular-nums">
                          {formatIsoToFr(h.dateIso)} · {h.time}
                        </span>{' '}
                        — {h.eventType}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-on-surface-variant">
                    Aucune audience programmée pour ce dossier.
                  </p>
                )}
              </section>

              <section className="bg-surface border border-outline-subtle rounded-md p-5">
                <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                  Documents associés
                </h2>
                {linkedDocs.length > 0 ? (
                  <ul className="flex flex-col gap-2 text-[13px]">
                    {linkedDocs.map((d) => (
                      <li
                        key={d.id}
                        className="flex items-center justify-between gap-2 p-2 rounded bg-surface-subtle"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveView('documents')}
                          className="text-on-surface hover:text-primary truncate cursor-pointer text-start"
                        >
                          {d.name}
                        </button>
                        <span className="font-label text-[12px] font-medium text-primary shrink-0">
                          {d.format}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-on-surface-variant">
                    Aucun document rattaché à ce dossier.
                  </p>
                )}
              </section>
            </div>
          </div>

          {/* Right 4 cols */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <section className="bg-surface border border-outline-subtle rounded-md p-5">
              <h2 className="font-title text-[15px] font-semibold text-on-surface mb-2">
                Client associé
              </h2>
              <p className="font-body text-[14px] font-medium text-on-surface">
                {activeCase.clientName}
              </p>
              <p className="font-body text-[13px] text-on-surface-variant mt-1">
                {clientRecord ? `${clientRecord.address.split(',').pop()?.trim() ?? 'Blida'} · ${clientRecord.phone}` : 'Blida'}
              </p>
              <button
                type="button"
                onClick={() => openClientByName(activeCase.clientName)}
                className="inline-block mt-3 font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
              >
                Voir le profil client →
              </button>
            </section>

            <section className="bg-surface border border-outline-subtle rounded-md p-5">
              <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                Tâches et actions
              </h2>
              {linkedTasks.length > 0 ? (
                <div className="flex flex-col gap-2.5 text-[13px]">
                  {linkedTasks.map((tsk) => {
                    const done = tsk.status === 'Terminées';
                    return (
                      <label key={tsk.id} className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleTaskComplete(tsk.id)}
                          className="mt-0.5 rounded border-outline text-primary accent-primary"
                        />
                        <span className={done ? 'line-through text-on-surface-variant' : 'text-on-surface'}>
                          {tsk.title}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13px] text-on-surface-variant">Aucune tâche liée.</p>
              )}
            </section>

            <section className="bg-surface border border-outline-subtle rounded-md p-5">
              <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                Honoraires et paiements
              </h2>
              <div className="flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Convenus</span>
                  <span className="font-mono text-[12px] tabular-nums">
                    {formatDzd(activeCase.agreedFees)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Encaissés</span>
                  <span className="font-mono text-[12px] text-success tabular-nums">
                    {formatDzd(collected)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-outline-subtle">
                  <span className="font-medium">Reste dû</span>
                  <span className="font-mono text-[12px] text-warning tabular-nums">
                    {formatDzd(due)}
                  </span>
                </div>
              </div>
            </section>

            {/* Notes internes (Visually distinct confidential block) */}
            <section className="bg-surface-subtle border border-outline rounded-md p-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-on-surface">
                  <Lock className="w-4 h-4 text-primary shrink-0" />
                  <h2 className="font-title text-[14px] font-semibold">
                    Notes internes — Confidentiel
                  </h2>
                </div>
                {!editingNotes && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotesDraft(activeCase.internalNotes);
                      setEditingNotes(true);
                    }}
                    className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    Modifier
                  </button>
                )}
              </div>
              {editingNotes ? (
                <div className="flex flex-col gap-2">
                  <textarea
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    className="w-full rounded border border-outline bg-surface px-2.5 py-2 text-[13px] focus:border-primary focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingNotes(false)}
                      className="px-2.5 py-1 rounded border border-outline-subtle bg-surface text-[12px] font-medium cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateCaseNotes(activeCase.id, notesDraft.trim());
                        setEditingNotes(false);
                        showToast('Note interne enregistrée.');
                      }}
                      className="px-2.5 py-1 rounded bg-primary text-on-primary text-[12px] font-medium cursor-pointer"
                    >
                      Enregistrer
                    </button>
                  </div>
                </div>
              ) : (
                <p className="font-body text-[13px] text-on-surface-subtle leading-relaxed">
                  {activeCase.internalNotes || 'Aucune note interne enregistrée pour ce dossier.'}
                </p>
              )}
            </section>
          </div>
        </div>

        {activityModalOpen && (
          <ModalShell
            title="Ajouter une activité"
            onClose={() => setActivityModalOpen(false)}
            maxWidth="max-w-md"
          >
            <form onSubmit={handleAddActivity} className="p-5 flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[13px] font-medium">
                  Description de l’événement
                </span>
                <input
                  type="text"
                  required
                  value={activityText}
                  onChange={(e) => setActivityText(e.target.value)}
                  placeholder="Ex. Dépôt du mémoire en réplique"
                  className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActivityModalOpen(false)}
                  className="px-4 py-2 rounded border border-outline-subtle font-label text-[13px] font-medium cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary font-label text-[13px] font-medium cursor-pointer"
                >
                  Ajouter
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('cases_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('cases_sub')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenModal('new-case')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium whitespace-nowrap cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          <span>{t('btn_new_case')}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-outline-subtle rounded-md p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['Tous', ...CASE_STATUSES] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded font-label text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-container text-primary'
                    : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="rounded border border-outline-subtle bg-surface-subtle px-3 py-1.5 text-[13px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
        >
          <option value="Tous">Tous les domaines juridiques</option>
          {LEGAL_DOMAINS.map((dom) => (
            <option key={dom} value={dom}>
              {dom}
            </option>
          ))}
        </select>
      </div>

      {/* Cases Table */}
      <section className="bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-subtle border-b border-outline-subtle">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Référence interne
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Objet du dossier
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Client
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Domaine
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Juridiction
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Ouverture
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Prochaine audience
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Statut
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-subtle">
              {filteredCases.length > 0 ? (
                filteredCases.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                    className="hover:bg-surface-subtle cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-[12px] font-medium text-primary tabular-nums whitespace-nowrap">
                      {c.ref}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[14px] font-medium text-on-surface">
                      {c.subject}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface">
                      {c.clientName}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                      {c.domain}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                      {c.court}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {c.openDate}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface tabular-nums whitespace-nowrap">
                      {c.nextHearing}
                    </td>
                    <td className="px-4 py-3.5">
                      <CaseStatusBadge status={c.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center font-body text-[13px] text-on-surface-variant"
                  >
                    Aucun dossier trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
