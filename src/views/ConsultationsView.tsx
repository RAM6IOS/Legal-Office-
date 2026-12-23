import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { ModalKey } from '../components/Layout';
import { ModalShell } from '../components/Modals';
import { ConsultationStatusBadge } from '../components/StatusBadge';
import { CONSULTATION_STATUSES, LAWYERS, LEGAL_DOMAINS } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type {
  ClientType,
  ConsultationRequest,
  ConsultationStatus,
  LegalDomain,
} from '../types/legal';
import { formatIsoToFr } from './DashboardView';

export function ConsultationsView({ onOpenModal }: { onOpenModal: (key: ModalKey) => void }) {
  const {
    db,
    t,
    selectedConsultationId,
    setSelectedConsultationId,
    updateConsultationStatus,
    scheduleConsultation,
    updateConsultationNotes,
    addConsultationHistory,
    openClientByName,
    openCaseByRef,
    showToast,
  } = useLegalStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tous' | ConsultationStatus>('Tous');
  const [domainFilter, setDomainFilter] = useState<string>('Tous');

  const [scheduleTarget, setScheduleTarget] = useState<ConsultationRequest | null>(null);
  const [convertTarget, setConvertTarget] = useState<ConsultationRequest | null>(null);
  const [linkCaseTarget, setLinkCaseTarget] = useState<ConsultationRequest | null>(null);

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityText, setActivityText] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [outcomeDraft, setOutcomeDraft] = useState('');

  const filteredConsultations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.consultations.filter((item) => {
      const matchStatus = statusFilter === 'Tous' || item.status === statusFilter;
      const matchDomain = domainFilter === 'Tous' || item.domain === domainFilter;
      const matchQuery =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        (item.email ?? '').toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q);
      return matchStatus && matchDomain && matchQuery;
    });
  }, [db.consultations, searchQuery, statusFilter, domainFilter]);

  const activeConsultation: ConsultationRequest | null = useMemo(
    () => db.consultations.find((c) => c.id === selectedConsultationId) ?? null,
    [db.consultations, selectedConsultationId]
  );

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConsultation || !activityText.trim()) return;
    addConsultationHistory(activeConsultation.id, activityText.trim());
    setActivityText('');
    setActivityModalOpen(false);
    showToast('Activité ajoutée à l’historique.');
  };

  if (activeConsultation) {
    const linkedClient = activeConsultation.convertedClientId
      ? db.clients.find((cl) => cl.id === activeConsultation.convertedClientId)
      : null;
    const linkedCase = activeConsultation.linkedCaseRef
      ? db.cases.find((cs) => cs.ref === activeConsultation.linkedCaseRef)
      : null;

    const appointmentDisplay = activeConsultation.appointmentDate
      ? `${formatIsoToFr(activeConsultation.appointmentDate)}${
          activeConsultation.appointmentTime ? ` · ${activeConsultation.appointmentTime}` : ''
        }`
      : 'Non planifié';

    return (
      <>
        {/* Detail Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 flex-col sm:flex-row min-w-0">
            <button
              type="button"
              onClick={() => {
                setSelectedConsultationId(null);
                setEditingNotes(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-subtle bg-surface hover:bg-surface-subtle font-label text-[13px] font-medium cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              <span>Retour aux demandes</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <ConsultationStatusBadge status={activeConsultation.status} />
                <select
                  value={activeConsultation.status}
                  onChange={(e) => {
                    updateConsultationStatus(
                      activeConsultation.id,
                      e.target.value as ConsultationStatus
                    );
                    showToast(`Statut mis à jour : ${e.target.value}`);
                  }}
                  aria-label="Changer le statut de la consultation"
                  className="text-[12px] font-label rounded border border-outline-subtle bg-surface px-2 py-0.5 focus:border-primary focus:outline-none"
                >
                  {CONSULTATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <span className="font-label text-[12px] text-on-surface-variant">
                  {activeConsultation.domain}
                </span>
              </div>
              <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background mt-0.5">
                {activeConsultation.fullName}
              </h1>
              <p className="font-body text-[14px] text-on-surface-variant">
                {activeConsultation.reason}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeConsultation.status !== 'Annulé' && (
              <button
                type="button"
                onClick={() => setScheduleTarget(activeConsultation)}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded border border-outline-subtle bg-surface hover:bg-surface-subtle font-label text-[13px] font-medium text-on-surface cursor-pointer"
              >
                <CalendarClock className="w-4 h-4 text-primary" />
                <span>Planifier un RDV</span>
              </button>
            )}
            {activeConsultation.status !== 'Converti en client' &&
              activeConsultation.status !== 'Annulé' && (
                <button
                  type="button"
                  onClick={() => setConvertTarget(activeConsultation)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Convertir en client</span>
                </button>
              )}
          </div>
        </div>

        {/* Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Contact Information */}
              <section className="bg-surface border border-outline-subtle rounded-md p-5">
                <h2 className="font-title text-[15px] font-semibold text-on-surface mb-3">
                  Informations de contact
                </h2>
                <dl className="flex flex-col gap-2.5 text-[13px]">
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <dd className="font-mono text-[12px] text-on-surface tabular-nums">
                      {activeConsultation.phone}
                    </dd>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <dd className="text-on-surface">
                      {activeConsultation.email || 'Non renseigné'}
                    </dd>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <dd className="text-on-surface">
                      {activeConsultation.address || 'Non renseignée'}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Appointment Information */}
              <section className="bg-surface border border-outline-subtle rounded-md p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-title text-[15px] font-semibold text-on-surface">
                      Rendez-vous
                    </h2>
                    {activeConsultation.status !== 'Annulé' && (
                      <button
                        type="button"
                        onClick={() => setScheduleTarget(activeConsultation)}
                        className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                      >
                        {activeConsultation.appointmentDate ? 'Modifier' : 'Planifier'}
                      </button>
                    )}
                  </div>
                  <dl className="grid grid-cols-2 gap-y-2.5 text-[13px]">
                    <dt className="text-on-surface-variant">Date &amp; heure</dt>
                    <dd className="font-mono text-[12px] font-medium text-on-surface tabular-nums">
                      {appointmentDisplay}
                    </dd>
                    <dt className="text-on-surface-variant">Avocat référent</dt>
                    <dd className="text-on-surface">{activeConsultation.assignedLawyer}</dd>
                    <dt className="text-on-surface-variant">Date de contact</dt>
                    <dd className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {activeConsultation.contactDate}
                    </dd>
                  </dl>
                </div>
              </section>
            </div>

            {/* Consultation Details */}
            <section className="bg-surface border border-outline-subtle rounded-md p-5 flex flex-col gap-4">
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                Détails de la consultation
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                <div>
                  <p className="font-label text-[12px] text-on-surface-variant">
                    Domaine juridique
                  </p>
                  <p className="text-on-surface font-medium mt-0.5">{activeConsultation.domain}</p>
                </div>
                <div>
                  <p className="font-label text-[12px] text-on-surface-variant">
                    Motif de consultation
                  </p>
                  <p className="text-on-surface font-medium mt-0.5">{activeConsultation.reason}</p>
                </div>
              </div>
              <div>
                <p className="font-label text-[12px] text-on-surface-variant">
                  Description de la demande
                </p>
                <p className="font-body text-[14px] text-on-surface leading-relaxed mt-1">
                  {activeConsultation.description || 'Aucune description détaillée renseignée.'}
                </p>
              </div>
              <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
                <p className="font-label text-[12px] text-on-surface-variant">
                  Issue / conclusion de la consultation
                </p>
                <p className="font-body text-[13px] text-on-surface mt-0.5">
                  {activeConsultation.outcome || 'En attente de conclusion.'}
                </p>
              </div>
            </section>

            {/* Activity History */}
            <section className="bg-surface border border-outline-subtle rounded-md p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-title text-[15px] font-semibold text-on-surface">
                  Historique d’activité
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
                {activeConsultation.history.map((item, idx) => (
                  <li key={item.id} className="relative">
                    <span
                      className={`absolute -start-[25px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface ${
                        idx === 0 ? 'bg-primary' : 'bg-outline'
                      }`}
                    />
                    <p className="font-body text-[13px] text-on-surface">
                      <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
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
          </div>

          {/* Right 4 cols */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Statut & Conversion Card */}
            <section className="bg-surface border border-outline-subtle rounded-md p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-[15px] font-semibold text-on-surface">
                  Statut &amp; conversion
                </h2>
                <ConsultationStatusBadge status={activeConsultation.status} />
              </div>

              {activeConsultation.convertedClientName ? (
                <div className="flex flex-col gap-3">
                  <div className="p-3 rounded bg-success-container/50 border border-outline-subtle flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-on-success-container shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-label text-[12px] text-on-surface-variant">
                        Client associé
                      </p>
                      <button
                        type="button"
                        onClick={() => openClientByName(activeConsultation.convertedClientName!)}
                        className="font-body text-[14px] font-medium text-primary hover:underline cursor-pointer text-start"
                      >
                        {activeConsultation.convertedClientName}
                      </button>
                      {linkedClient && (
                        <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                          {linkedClient.type} · {linkedClient.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {activeConsultation.linkedCaseRef ? (
                    <div className="p-3 rounded bg-surface-subtle border border-outline-subtle flex items-start gap-2.5">
                      <Briefcase className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-label text-[12px] text-on-surface-variant">
                          Dossier juridique lié
                        </p>
                        <button
                          type="button"
                          onClick={() => openCaseByRef(activeConsultation.linkedCaseRef!)}
                          className="font-mono text-[12px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          {activeConsultation.linkedCaseRef}
                        </button>
                        {linkedCase && (
                          <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                            {linkedCase.subject}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded bg-surface-subtle border border-outline-subtle flex flex-col gap-2">
                      <p className="font-body text-[12px] text-on-surface-variant">
                        Aucun dossier juridique n’est encore associé à cette consultation.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLinkCaseTarget(activeConsultation)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-outline-subtle bg-surface hover:bg-surface-muted/40 font-label text-[12px] font-medium text-primary cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Créer ou lier un dossier</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : activeConsultation.status === 'Annulé' ? (
                <p className="font-body text-[13px] text-on-surface-variant">
                  Cette demande a été annulée. Vous pouvez réactiver son statut si le demandeur
                  reprend contact.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="font-body text-[13px] text-on-surface-variant leading-relaxed">
                    Convertissez cette demande pour créer un nouveau client ou la rattacher à une
                    fiche existante. L’ouverture d’un dossier juridique reste optionnelle.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConvertTarget(activeConsultation)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Convertir en client</span>
                  </button>
                </div>
              )}
            </section>

            {/* Notes internes (Confidential block matching CasesView) */}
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
                      setNotesDraft(activeConsultation.internalNotes);
                      setOutcomeDraft(activeConsultation.outcome);
                      setEditingNotes(true);
                    }}
                    className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    Modifier
                  </button>
                )}
              </div>
              {editingNotes ? (
                <div className="flex flex-col gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] text-on-surface-variant">
                      Notes de l’avocat
                    </span>
                    <textarea
                      rows={3}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      className="w-full rounded border border-outline bg-surface px-2.5 py-2 text-[13px] focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] text-on-surface-variant">
                      Issue / conclusion
                    </span>
                    <input
                      type="text"
                      value={outcomeDraft}
                      onChange={(e) => setOutcomeDraft(e.target.value)}
                      className="w-full rounded border border-outline bg-surface px-2.5 py-1.5 text-[13px] focus:border-primary focus:outline-none"
                    />
                  </label>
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
                        updateConsultationNotes(
                          activeConsultation.id,
                          notesDraft.trim(),
                          outcomeDraft.trim()
                        );
                        setEditingNotes(false);
                        showToast('Notes internes enregistrées.');
                      }}
                      className="px-2.5 py-1 rounded bg-primary text-on-primary text-[12px] font-medium cursor-pointer"
                    >
                      Enregistrer
                    </button>
                  </div>
                </div>
              ) : (
                <p className="font-body text-[13px] text-on-surface-subtle leading-relaxed">
                  {activeConsultation.internalNotes ||
                    'Aucune note interne enregistrée pour cette demande.'}
                </p>
              )}
            </section>
          </div>
        </div>

        {/* Add Activity Modal */}
        {activityModalOpen && (
          <ModalShell
            title="Ajouter une activité"
            onClose={() => setActivityModalOpen(false)}
            maxWidth="max-w-md"
          >
            <form onSubmit={handleAddActivity} className="p-5 flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[13px] font-medium">
                  Description de l’action
                </span>
                <input
                  type="text"
                  required
                  value={activityText}
                  onChange={(e) => setActivityText(e.target.value)}
                  placeholder="Ex. Rappel téléphonique effectué — pièces reçues"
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

        {/* Schedule Modal */}
        {scheduleTarget && (
          <ScheduleConsultationModal
            consultation={scheduleTarget}
            onClose={() => setScheduleTarget(null)}
            onSave={(date, time, lawyer) => {
              scheduleConsultation(scheduleTarget.id, date, time, lawyer);
              setScheduleTarget(null);
              showToast('Rendez-vous de consultation planifié.');
            }}
          />
        )}

        {/* Convert Modal */}
        {convertTarget && (
          <ConvertConsultationModal
            consultation={convertTarget}
            onClose={() => setConvertTarget(null)}
          />
        )}

        {/* Link/Create Case Modal (post-conversion) */}
        {linkCaseTarget && (
          <LinkCaseModal
            consultation={linkCaseTarget}
            onClose={() => setLinkCaseTarget(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('consultations_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('consultations_sub')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenModal('new-consultation')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium whitespace-nowrap cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('btn_new_consultation')}</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-surface border border-outline-subtle rounded-md p-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 start-3 flex items-center text-on-surface-variant pointer-events-none"
            >
              <Search className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, téléphone, motif..."
              className="w-full rounded border border-outline-subtle bg-surface-subtle ps-9 pe-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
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

        <div className="flex flex-wrap items-center gap-2">
          {(['Tous', ...CONSULTATION_STATUSES] as const).map((st) => {
            const active = statusFilter === st;
            const count =
              st === 'Tous'
                ? db.consultations.length
                : db.consultations.filter((c) => c.status === st).length;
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
                {st} <span className="font-mono text-[11px] opacity-80 ms-1">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Consultations Table */}
      <section className="bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-subtle border-b border-outline-subtle">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Nom complet
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Téléphone
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Date de contact
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Domaine juridique
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Motif de consultation
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Date du rendez-vous
                </th>
                <th scope="col" className="px-4 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Statut
                </th>
                <th scope="col" className="px-4 py-3 text-end font-label text-[12px] font-medium text-on-surface-variant uppercase whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-subtle">
              {filteredConsultations.length > 0 ? (
                filteredConsultations.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedConsultationId(item.id)}
                    className="hover:bg-surface-subtle cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 font-body text-[14px] font-medium text-on-surface whitespace-nowrap">
                      {item.fullName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {item.phone}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {item.contactDate}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                      {item.domain}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface min-w-[200px]">
                      {item.reason}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface tabular-nums whitespace-nowrap">
                      {item.appointmentDate
                        ? `${formatIsoToFr(item.appointmentDate)}${
                            item.appointmentTime ? ` · ${item.appointmentTime}` : ''
                          }`
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <ConsultationStatusBadge status={item.status} />
                    </td>
                    <td
                      className="px-4 py-3.5 text-end whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedConsultationId(item.id)}
                          className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          Détails
                        </button>
                        {item.status !== 'Converti en client' && item.status !== 'Annulé' && (
                          <button
                            type="button"
                            onClick={() => setConvertTarget(item)}
                            className="px-2.5 py-1 rounded border border-outline-subtle bg-surface hover:bg-primary-container hover:text-primary hover:border-primary/40 font-label text-[12px] font-medium text-on-surface transition-colors cursor-pointer"
                          >
                            Convertir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center font-body text-[13px] text-on-surface-variant"
                  >
                    Aucune demande de consultation trouvée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {convertTarget && (
        <ConvertConsultationModal
          consultation={convertTarget}
          onClose={() => setConvertTarget(null)}
        />
      )}
    </>
  );
}

function ScheduleConsultationModal({
  consultation,
  onClose,
  onSave,
}: {
  consultation: ConsultationRequest;
  onClose: () => void;
  onSave: (date: string, time: string, lawyer: string) => void;
}) {
  const [date, setDate] = useState(consultation.appointmentDate || '2026-12-24');
  const [time, setTime] = useState(consultation.appointmentTime || '10:30');
  const [lawyer, setLawyer] = useState(consultation.assignedLawyer);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    onSave(date, time, lawyer);
  };

  return (
    <ModalShell title="Planifier un rendez-vous" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
        <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
          <p className="font-label text-[13px] font-medium text-on-surface">
            {consultation.fullName}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
            {consultation.reason} · {consultation.domain}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Date</span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Heure</span>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Avocat référent</span>
          <select
            value={lawyer}
            onChange={(e) => setLawyer(e.target.value)}
            className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
          >
            {LAWYERS.filter((l) => l !== 'Secrétariat').map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <div className="flex justify-end gap-2 pt-3 border-t border-outline-subtle">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-outline-subtle font-label text-[13px] font-medium hover:bg-surface-subtle cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
          >
            Confirmer le RDV
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ConvertConsultationModal({
  consultation,
  onClose,
}: {
  consultation: ConsultationRequest;
  onClose: () => void;
}) {
  const { db, convertConsultationToClient, openCaseByRef, openClientByName, showToast } =
    useLegalStore();

  const matchingClient = db.clients.find(
    (cl) =>
      cl.name.toLowerCase() === consultation.fullName.toLowerCase() ||
      cl.phone.replace(/\s+/g, '') === consultation.phone.replace(/\s+/g, '')
  );

  const [clientMode, setClientMode] = useState<'new' | 'existing'>(
    matchingClient ? 'existing' : 'new'
  );
  const [existingClientId, setExistingClientId] = useState(
    matchingClient?.id ?? db.clients[0]?.id ?? ''
  );
  const [clientName, setClientName] = useState(consultation.fullName);
  const [clientType, setClientType] = useState<ClientType>(
    /^(SARL|EURL|SPA|SNC)\b/i.test(consultation.fullName.trim()) ? 'Entreprise' : 'Particulier'
  );
  const [clientPhone, setClientPhone] = useState(consultation.phone);
  const [clientEmail, setClientEmail] = useState(consultation.email ?? '');
  const [clientAddress, setClientAddress] = useState(consultation.address ?? '');
  const [clientIdentifier, setClientIdentifier] = useState('');

  // Explicit opt-in: default to 'none' so no legal case is automatically created
  const [caseMode, setCaseMode] = useState<'none' | 'new' | 'existing'>('none');
  const nextRef = `DOS-2026-${String(db.cases.length + 42).padStart(3, '0')}`;
  const [caseRef, setCaseRef] = useState(nextRef);
  const [caseSubject, setCaseSubject] = useState(consultation.reason);
  const [caseDomain, setCaseDomain] = useState<LegalDomain>(consultation.domain);
  const [caseCourt, setCaseCourt] = useState('Tribunal de Blida');
  const [caseLawyer, setCaseLawyer] = useState(consultation.assignedLawyer);
  const [caseFees, setCaseFees] = useState('120000');
  const clientCases = useMemo(() => {
    if (clientMode !== 'existing') return [];
    return db.cases.filter((cs) => cs.clientId === existingClientId);
  }, [clientMode, db.cases, existingClientId]);
  const [existingCaseId, setExistingCaseId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedExistingCaseId =
      caseMode === 'existing' ? existingCaseId || clientCases[0]?.id || '' : '';

    const result = convertConsultationToClient({
      consultationId: consultation.id,
      clientMode,
      existingClientId: clientMode === 'existing' ? existingClientId : undefined,
      newClient:
        clientMode === 'new'
          ? {
              name: clientName,
              type: clientType,
              phone: clientPhone,
              email: clientEmail,
              address: clientAddress,
              identifier: clientIdentifier,
            }
          : undefined,
      caseMode: caseMode === 'existing' && !resolvedExistingCaseId ? 'none' : caseMode,
      existingCaseId: resolvedExistingCaseId || undefined,
      newCase:
        caseMode === 'new'
          ? {
              ref: caseRef,
              subject: caseSubject,
              domain: caseDomain,
              court: caseCourt,
              lawyer: caseLawyer,
              agreedFees: Number(caseFees) || 0,
            }
          : undefined,
    });

    onClose();
    if (result.legalCase) {
      showToast(
        `Converti en client (${result.client?.name}) avec dossier ${result.legalCase.ref}.`
      );
      openCaseByRef(result.legalCase.ref);
    } else if (result.client) {
      showToast(`Demande convertie en client (${result.client.name}).`);
      openClientByName(result.client.name);
    }
  };

  return (
    <ModalShell title="Convertir en client" onClose={onClose} maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-5">
        {/* Preserved consultation summary */}
        <div className="p-3.5 rounded bg-surface-subtle border border-outline-subtle">
          <p className="font-label text-[12px] text-on-surface-variant">
            Informations de consultation conservées
          </p>
          <p className="font-body text-[14px] font-medium text-on-surface mt-0.5">
            {consultation.fullName} · {consultation.domain}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
            Contact du {consultation.contactDate} — {consultation.reason}
          </p>
        </div>

        {/* Step 1: Client choice */}
        <div className="flex flex-col gap-3">
          <h3 className="font-title text-[14px] font-semibold text-on-surface">
            1. Fiche client
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setClientMode('new');
                if (caseMode === 'existing') setCaseMode('none');
              }}
              className={`p-3 rounded border text-start transition-colors cursor-pointer ${
                clientMode === 'new'
                  ? 'border-primary bg-primary-container/40'
                  : 'border-outline-subtle bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="font-label text-[13px] font-medium text-on-surface">
                Créer un nouveau client
              </p>
              <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                Pré-rempli avec les coordonnées de la demande.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setClientMode('existing')}
              className={`p-3 rounded border text-start transition-colors cursor-pointer ${
                clientMode === 'existing'
                  ? 'border-primary bg-primary-container/40'
                  : 'border-outline-subtle bg-surface hover:bg-surface-subtle'
              }`}
            >
              <p className="font-label text-[13px] font-medium text-on-surface">
                Associer à un client existant
              </p>
              <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
                Ajoute cette consultation à son historique.
              </p>
            </button>
          </div>

          {clientMode === 'new' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Nom complet / Raison sociale</span>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Type de client</span>
                <select
                  value={clientType}
                  onChange={(e) => setClientType(e.target.value as ClientType)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
                >
                  <option value="Particulier">Particulier</option>
                  <option value="Entreprise">Entreprise</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Téléphone</span>
                <input
                  type="tel"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">E-mail</span>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client@exemple.dz"
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Adresse</span>
                <input
                  type="text"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">
                  {clientType === 'Entreprise' ? 'N° RC (optionnel)' : 'N° CIN (optionnel)'}
                </span>
                <input
                  type="text"
                  value={clientIdentifier}
                  onChange={(e) => setClientIdentifier(e.target.value)}
                  placeholder={clientType === 'Entreprise' ? 'RC : ...' : 'CIN : ...'}
                  className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          ) : (
            <label className="flex flex-col gap-1 pt-1">
              <span className="font-label text-[12px] font-medium">Client existant</span>
              <select
                value={existingClientId}
                onChange={(e) => setExistingClientId(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
              >
                {db.clients.map((cl) => (
                  <option key={cl.id} value={cl.id}>
                    {cl.name} ({cl.type}) — {cl.phone}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Step 2: Optional Case Creation / Link */}
        <div className="flex flex-col gap-3 border-t border-outline-subtle pt-4">
          <div>
            <h3 className="font-title text-[14px] font-semibold text-on-surface">
              2. Dossier juridique <span className="text-on-surface-variant font-normal">(optionnel)</span>
            </h3>
            <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
              Aucun dossier n’est ouvert automatiquement. Choisissez une option si vous souhaitez en
              créer ou en associer un dès maintenant.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCaseMode('none')}
              className={`px-3 py-1.5 rounded font-label text-[13px] font-medium transition-colors cursor-pointer ${
                caseMode === 'none'
                  ? 'bg-primary-container text-primary'
                  : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
              }`}
            >
              Aucun dossier pour l’instant
            </button>
            <button
              type="button"
              onClick={() => setCaseMode('new')}
              className={`px-3 py-1.5 rounded font-label text-[13px] font-medium transition-colors cursor-pointer ${
                caseMode === 'new'
                  ? 'bg-primary-container text-primary'
                  : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
              }`}
            >
              Créer un nouveau dossier
            </button>
            {clientMode === 'existing' && clientCases.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCaseMode('existing');
                  setExistingCaseId(clientCases[0]?.id ?? '');
                }}
                className={`px-3 py-1.5 rounded font-label text-[13px] font-medium transition-colors cursor-pointer ${
                  caseMode === 'existing'
                    ? 'bg-primary-container text-primary'
                    : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
                }`}
              >
                Lier un dossier existant
              </button>
            )}
          </div>

          {caseMode === 'new' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Référence du dossier</span>
                <input
                  type="text"
                  required
                  value={caseRef}
                  onChange={(e) => setCaseRef(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Domaine juridique</span>
                <select
                  value={caseDomain}
                  onChange={(e) => setCaseDomain(e.target.value as LegalDomain)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
                >
                  {LEGAL_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-[12px] font-medium">Objet du dossier</span>
                <input
                  type="text"
                  required
                  value={caseSubject}
                  onChange={(e) => setCaseSubject(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Juridiction</span>
                <input
                  type="text"
                  required
                  value={caseCourt}
                  onChange={(e) => setCaseCourt(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Avocat responsable</span>
                <select
                  value={caseLawyer}
                  onChange={(e) => setCaseLawyer(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
                >
                  {LAWYERS.filter((l) => l !== 'Secrétariat').map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium">Honoraires convenus (DZD)</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={caseFees}
                  onChange={(e) => setCaseFees(e.target.value)}
                  className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          )}

          {caseMode === 'existing' && clientCases.length > 0 && (
            <label className="flex flex-col gap-1 pt-1">
              <span className="font-label text-[12px] font-medium">Dossier existant du client</span>
              <select
                value={existingCaseId || clientCases[0]?.id || ''}
                onChange={(e) => setExistingCaseId(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
              >
                {clientCases.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    {cs.ref} — {cs.subject}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="pt-3 border-t border-outline-subtle flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-outline-subtle font-label text-[13px] font-medium text-on-surface hover:bg-surface-subtle cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
          >
            {caseMode === 'new'
              ? 'Convertir et créer le dossier'
              : caseMode === 'existing'
              ? 'Convertir et lier le dossier'
              : 'Confirmer la conversion'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function LinkCaseModal({
  consultation,
  onClose,
}: {
  consultation: ConsultationRequest;
  onClose: () => void;
}) {
  const { db, linkCaseToConsultation, openCaseByRef, showToast } = useLegalStore();
  const clientCases = db.cases.filter((cs) => cs.clientId === consultation.convertedClientId);
  const [caseMode, setCaseMode] = useState<'new' | 'existing'>(
    clientCases.length > 0 ? 'existing' : 'new'
  );
  const [existingCaseId, setExistingCaseId] = useState(clientCases[0]?.id ?? '');
  const [caseRef, setCaseRef] = useState(`DOS-2026-${String(db.cases.length + 42).padStart(3, '0')}`);
  const [caseSubject, setCaseSubject] = useState(consultation.reason);
  const [caseDomain, setCaseDomain] = useState<LegalDomain>(consultation.domain);
  const [caseCourt, setCaseCourt] = useState('Tribunal de Blida');
  const [caseLawyer, setCaseLawyer] = useState(consultation.assignedLawyer);
  const [caseFees, setCaseFees] = useState('120000');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const linked = linkCaseToConsultation({
      consultationId: consultation.id,
      caseMode,
      existingCaseId: caseMode === 'existing' ? existingCaseId : undefined,
      newCase:
        caseMode === 'new'
          ? {
              ref: caseRef,
              subject: caseSubject,
              domain: caseDomain,
              court: caseCourt,
              lawyer: caseLawyer,
              agreedFees: Number(caseFees) || 0,
            }
          : undefined,
    });
    onClose();
    if (linked) {
      showToast(`Dossier ${linked.ref} lié à la consultation.`);
      openCaseByRef(linked.ref);
    }
  };

  return (
    <ModalShell title="Créer ou lier un dossier" onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCaseMode('new')}
            className={`px-3 py-1.5 rounded font-label text-[13px] font-medium cursor-pointer ${
              caseMode === 'new'
                ? 'bg-primary-container text-primary'
                : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
            }`}
          >
            Créer un nouveau dossier
          </button>
          {clientCases.length > 0 && (
            <button
              type="button"
              onClick={() => setCaseMode('existing')}
              className={`px-3 py-1.5 rounded font-label text-[13px] font-medium cursor-pointer ${
                caseMode === 'existing'
                  ? 'bg-primary-container text-primary'
                  : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
              }`}
            >
              Lier un dossier existant
            </button>
          )}
        </div>

        {caseMode === 'new' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">Référence</span>
              <input
                type="text"
                required
                value={caseRef}
                onChange={(e) => setCaseRef(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">Domaine</span>
              <select
                value={caseDomain}
                onChange={(e) => setCaseDomain(e.target.value as LegalDomain)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
              >
                {LEGAL_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-[12px] font-medium">Objet</span>
              <input
                type="text"
                required
                value={caseSubject}
                onChange={(e) => setCaseSubject(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">Juridiction</span>
              <input
                type="text"
                required
                value={caseCourt}
                onChange={(e) => setCaseCourt(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">Avocat responsable</span>
              <select
                value={caseLawyer}
                onChange={(e) => setCaseLawyer(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
              >
                {LAWYERS.filter((l) => l !== 'Secrétariat').map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium">Honoraires convenus (DZD)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={caseFees}
                onChange={(e) => setCaseFees(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium">Dossier existant</span>
            <select
              value={existingCaseId}
              onChange={(e) => setExistingCaseId(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
            >
              {clientCases.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.ref} — {cs.subject}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="pt-3 border-t border-outline-subtle flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-outline-subtle font-label text-[13px] font-medium hover:bg-surface-subtle cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
          >
            {caseMode === 'new' ? 'Créer et lier' : 'Lier le dossier'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
