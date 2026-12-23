import React, { useEffect, useState } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  LAWYERS,
  LEGAL_DOMAINS,
  PAYMENT_MODES,
  PAYMENT_STATUSES,
  TASK_PRIORITIES,
  todayFr,
} from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type {
  ClientType,
  DocumentCategory,
  DocumentFormat,
  LegalDomain,
  PaymentMode,
  PaymentStatus,
  TaskPriority,
} from '../types/legal';
import type { ModalKey } from './Layout';

export function ModalShell({
  title,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  title: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`bg-surface border border-outline-subtle rounded-md shadow-lg ${maxWidth} w-full overflow-hidden animate-modal-in max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-outline-subtle flex items-center justify-between shrink-0">
          <h2 className="font-headline text-[18px] font-semibold text-on-surface">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-subtle cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function GlobalModals({
  activeModal,
  onClose,
}: {
  activeModal: ModalKey | null;
  onClose: () => void;
}) {
  if (!activeModal) return null;
  switch (activeModal) {
    case 'new-case':
      return <NewCaseModal onClose={onClose} />;
    case 'new-client':
      return <NewClientModal onClose={onClose} />;
    case 'new-consultation':
      return <NewConsultationModal onClose={onClose} />;
    case 'new-hearing':
      return <NewHearingModal onClose={onClose} />;
    case 'new-task':
      return <NewTaskModal onClose={onClose} />;
    case 'upload-doc':
      return <UploadDocModal onClose={onClose} />;
    case 'new-payment':
      return <NewPaymentModal onClose={onClose} />;
    case 'settings':
      return <SettingsModal onClose={onClose} />;
    default:
      return null;
  }
}

function NewCaseModal({ onClose }: { onClose: () => void }) {
  const { db, addCase, showToast, setActiveView, setSelectedCaseId } = useLegalStore();
  const nextNum = String(db.cases.length + 42).padStart(3, '0');
  const [ref, setRef] = useState(`DOS-2026-${nextNum}`);
  const [domain, setDomain] = useState<LegalDomain>('Droit commercial');
  const [subject, setSubject] = useState('');
  const [clientName, setClientName] = useState(db.clients[0]?.name ?? 'SARL Mitidja Distribution');
  const [court, setCourt] = useState('Tribunal de Blida');
  const [lawyer, setLawyer] = useState(db.settings.lawyerName);
  const [agreedFees, setAgreedFees] = useState('150000');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedClient = db.clients.find((c) => c.name === clientName);
    const created = addCase({
      ref: ref.trim(),
      subject: subject.trim(),
      clientId: matchedClient?.id ?? `cli-ref-${Date.now()}`,
      clientName,
      domain,
      court: court.trim(),
      chamber: 'Section civile',
      roleNumber: `2026/${Math.floor(1200 + Math.random() * 800)}`,
      lawyer,
      nextHearing: 'À programmer',
      status: 'Nouveau',
      agreedFees: Number(agreedFees) || 0,
      internalNotes: '',
    });
    onClose();
    setActiveView('cases');
    setSelectedCaseId(created.id);
    showToast(`Dossier ${created.ref} créé avec succès.`);
  };

  return (
    <ModalShell title="Nouveau dossier" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Référence interne
            </span>
            <input
              type="text"
              required
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Domaine juridique
            </span>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as LegalDomain)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none bg-surface"
            >
              {LEGAL_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium text-on-surface">
            Objet du dossier
          </span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ex. Recouvrement de créance commerciale"
            className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">Client</span>
            <select
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none bg-surface"
            >
              {db.clients.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">Juridiction</span>
            <input
              type="text"
              required
              value={court}
              onChange={(e) => setCourt(e.target.value)}
              placeholder="Ex. Tribunal de Blida"
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Avocat responsable
            </span>
            <select
              value={lawyer}
              onChange={(e) => setLawyer(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none bg-surface"
            >
              {LAWYERS.filter((l) => l !== 'Secrétariat').map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Honoraires convenus (DZD)
            </span>
            <input
              type="number"
              min={0}
              step={5000}
              value={agreedFees}
              onChange={(e) => setAgreedFees(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-outline-subtle flex items-center justify-end gap-2">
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
            Créer le dossier
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function NewClientModal({ onClose }: { onClose: () => void }) {
  const { addClient, showToast } = useLegalStore();
  const [type, setType] = useState<ClientType>('Particulier');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [identifier, setIdentifier] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addClient({
      type,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim() || 'Blida, Algérie',
      identifier:
        identifier.trim() ||
        (type === 'Entreprise' ? 'RC : En cours d’enregistrement' : 'CIN : En attente'),
    });
    onClose();
    showToast('Nouveau client ajouté au répertoire.');
  };

  return (
    <ModalShell title="Nouveau client" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Type de client
            </span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ClientType)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none bg-surface"
            >
              <option value="Particulier">Particulier</option>
              <option value="Entreprise">Entreprise</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Nom complet / Raison sociale
            </span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Farid Mansouri"
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">Téléphone</span>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+213 555 00 00 00"
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Adresse e-mail
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@exemple.dz"
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Adresse (Wilaya)
            </span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex. Rue Didouche Mourad, Alger"
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              {type === 'Entreprise' ? 'N° RC' : 'N° CIN'}
            </span>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={type === 'Entreprise' ? 'RC : 16/00-...' : 'CIN : 109...'}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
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
            Enregistrer le client
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function NewConsultationModal({ onClose }: { onClose: () => void }) {
  const { db, addConsultation, openConsultationById, showToast } = useLegalStore();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [contactDate, setContactDate] = useState(todayFr());
  const [domain, setDomain] = useState<LegalDomain>('Droit civil');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [assignedLawyer, setAssignedLawyer] = useState(db.settings.lawyerName);
  const [internalNotes, setInternalNotes] = useState('');
  const [outcome, setOutcome] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addConsultation({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      contactDate: contactDate.trim() || todayFr(),
      domain,
      reason: reason.trim(),
      description: description.trim(),
      appointmentDate: appointmentDate.trim(),
      appointmentTime: appointmentTime.trim(),
      internalNotes: internalNotes.trim(),
      outcome: outcome.trim(),
      status: appointmentDate.trim() ? 'Rendez-vous planifié' : 'Nouveau',
      assignedLawyer,
    });
    onClose();
    openConsultationById(created.id);
    showToast('Nouvelle demande de consultation enregistrée.');
  };

  return (
    <ModalShell
      title="Nouvelle demande de consultation"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-5">
        {/* Section 1: Informations du demandeur */}
        <div className="flex flex-col gap-3">
          <h3 className="font-title text-[14px] font-semibold text-on-surface border-b border-outline-subtle pb-1.5">
            Informations du client / prospect
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Nom complet <span className="text-error">*</span>
              </span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex. Yacine Brahimi"
                className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Téléphone <span className="text-error">*</span>
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+213 550 00 00 00"
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                E-mail <span className="text-on-surface-variant font-normal">(optionnel)</span>
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@exemple.dz"
                className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Adresse <span className="text-on-surface-variant font-normal">(optionnel)</span>
              </span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ex. Boufarik, Blida"
                className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Section 2: Détails de la consultation */}
        <div className="flex flex-col gap-3">
          <h3 className="font-title text-[14px] font-semibold text-on-surface border-b border-outline-subtle pb-1.5">
            Détails de la consultation
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Date de contact
              </span>
              <input
                type="text"
                required
                value={contactDate}
                onChange={(e) => setContactDate(e.target.value)}
                placeholder="JJ/MM/AAAA"
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Domaine juridique
              </span>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as LegalDomain)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {LEGAL_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Avocat référent
              </span>
              <select
                value={assignedLawyer}
                onChange={(e) => setAssignedLawyer(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {LAWYERS.filter((l) => l !== 'Secrétariat').map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Motif de consultation <span className="text-error">*</span>
            </span>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex. Contestation de partage successoral"
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Description de la demande
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Résumé des faits et de l’objet de la consultation..."
              className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Date de rendez-vous souhaitée
              </span>
              <input
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">
                Heure souhaitée
              </span>
              <input
                type="time"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Notes internes de l’avocat
            </span>
            <textarea
              rows={2}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Pièces à demander, points de vigilance (confidentiel)..."
              className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Issue / conclusion de la consultation
            </span>
            <input
              type="text"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="Ex. En attente de premier contact téléphonique"
              className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
        </div>

        <p className="font-body text-[12px] text-on-surface-variant bg-surface-subtle border border-outline-subtle rounded px-3 py-2">
          Aucun dossier juridique n’est créé automatiquement à l’enregistrement d’une demande. La
          conversion en client et l’ouverture éventuelle d’un dossier s’effectuent depuis la fiche
          détaillée.
        </p>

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
            Enregistrer la demande
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function NewHearingModal({ onClose }: { onClose: () => void }) {
  const { db, addHearing, showToast } = useLegalStore();
  const [dateIso, setDateIso] = useState('2026-12-29');
  const [time, setTime] = useState('09:00');
  const [caseRef, setCaseRef] = useState(db.cases[0]?.ref ?? 'DOS-2026-041');
  const [clientName, setClientName] = useState(db.cases[0]?.clientName ?? 'SARL Mitidja Distribution');
  const [court, setCourt] = useState(db.cases[0]?.court ?? 'Tribunal de Blida');
  const [eventType, setEventType] = useState('Audience de plaidoirie');
  const [lawyer, setLawyer] = useState(db.settings.lawyerName);
  const [notes, setNotes] = useState('');

  const handleCaseChange = (nextRef: string) => {
    setCaseRef(nextRef);
    const c = db.cases.find((item) => item.ref === nextRef);
    if (c) {
      setClientName(c.clientName);
      setCourt(c.court);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = db.cases.find((item) => item.ref === caseRef);
    addHearing({
      dateIso,
      time,
      clientName: clientName.trim(),
      caseRef: caseRef.trim(),
      court: court.trim(),
      domain: c?.domain ?? 'Droit commercial',
      eventType: eventType.trim(),
      lawyer,
      notes: notes.trim() || 'Nouvelle audience programmée.',
      status: 'Confirmée',
      kind: eventType.toLowerCase().includes('concili') ? 'conciliation' : 'audience',
    });
    onClose();
    showToast("Audience ajoutée à l'agenda.");
  };

  return (
    <ModalShell title="Programmer une audience / RDV" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Date</span>
            <input
              type="date"
              required
              value={dateIso}
              onChange={(e) => setDateIso(e.target.value)}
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
          <span className="font-label text-[13px] font-medium">Dossier associé</span>
          <select
            value={caseRef}
            onChange={(e) => handleCaseChange(e.target.value)}
            className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] bg-surface focus:border-primary focus:outline-none"
          >
            {db.cases.map((c) => (
              <option key={c.id} value={c.ref}>
                {c.ref} — {c.clientName}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Client</span>
          <input
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Ex. Kamel Benali"
            className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Juridiction</span>
            <input
              type="text"
              required
              value={court}
              onChange={(e) => setCourt(e.target.value)}
              placeholder="Ex. Tribunal de Blida"
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Avocat</span>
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
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Type d’événement</span>
          <input
            type="text"
            required
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Notes internes</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Pièces à apporter, instructions..."
            className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2 border-t border-outline-subtle">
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
            Enregistrer
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function NewTaskModal({ onClose }: { onClose: () => void }) {
  const { db, addTask, showToast } = useLegalStore();
  const [title, setTitle] = useState('');
  const [caseRef, setCaseRef] = useState(db.cases[0]?.ref ?? 'DOS-2026-041');
  const [priority, setPriority] = useState<TaskPriority>('Urgent');
  const [assignee, setAssignee] = useState(db.settings.lawyerName);
  const [dueDate, setDueDate] = useState('23/12/2026');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addTask({
      title: title.trim(),
      caseRef: caseRef.trim(),
      priority,
      assignee,
      dueDate: dueDate.trim(),
      status: 'À faire',
    });
    onClose();
    showToast('Nouvelle tâche ajoutée.');
  };

  return (
    <ModalShell title="Nouvelle tâche" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Titre de la tâche</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. Rédiger assignation en référé"
            className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Dossier associé</span>
            <select
              value={caseRef}
              onChange={(e) => setCaseRef(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] bg-surface focus:border-primary focus:outline-none"
            >
              {db.cases.map((c) => (
                <option key={c.id} value={c.ref}>
                  {c.ref}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Priorité</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] bg-surface focus:border-primary focus:outline-none"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Assigné à</span>
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] bg-surface focus:border-primary focus:outline-none"
            >
              {LAWYERS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Échéance</span>
            <input
              type="text"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              placeholder="23/12/2026"
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
            />
          </label>
        </div>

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
            Créer la tâche
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function UploadDocModal({ onClose }: { onClose: () => void }) {
  const { db, addDocument, showToast } = useLegalStore();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Pièces justificatives');
  const [caseRef, setCaseRef] = useState(db.cases[0]?.ref ?? 'DOS-2026-041');
  const [format, setFormat] = useState<DocumentFormat>('PDF');
  const [sizeLabel, setSizeLabel] = useState('1,1 Mo');
  const [note, setNote] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setName(file.name);
    const ext = file.name.split('.').pop()?.toUpperCase();
    if (ext === 'DOCX' || ext === 'DOC') setFormat('DOCX');
    else if (ext === 'JPG' || ext === 'JPEG' || ext === 'PNG') setFormat('JPG');
    else setFormat('PDF');
    const kb = Math.max(1, Math.round(file.size / 1024));
    setSizeLabel(kb > 1024 ? `${(kb / 1024).toFixed(1).replace('.', ',')} Mo` : `${kb} Ko`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedCase = db.cases.find((c) => c.ref === caseRef);
    addDocument({
      name: name.trim(),
      clientName: matchedCase?.clientName ?? 'SARL Mitidja Distribution',
      caseRef,
      format,
      category,
      addedBy: db.settings.lawyerName,
      sizeLabel,
      note: note.trim() || 'Pièce importée dans la bibliothèque du cabinet.',
    });
    onClose();
    showToast('Document importé avec succès.');
  };

  return (
    <ModalShell title="Importer un document" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3">
        <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded border border-dashed border-outline bg-surface-subtle hover:border-primary transition-colors cursor-pointer">
          <Upload className="w-5 h-5 text-primary" />
          <span className="font-label text-[13px] font-medium text-on-surface">
            Sélectionner un fichier local
          </span>
          <span className="font-body text-[12px] text-on-surface-variant">
            PDF, DOCX ou JPG
          </span>
          <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden" onChange={handleFileChange} />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Nom du fichier</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Jugement_Tribunal_Blida.pdf"
            className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Catégorie</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              className="rounded border border-outline-subtle px-3 py-2 text-[13px] bg-surface focus:border-primary focus:outline-none"
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Format</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as DocumentFormat)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] bg-surface focus:border-primary focus:outline-none"
            >
              <option value="PDF">PDF</option>
              <option value="DOCX">DOCX</option>
              <option value="JPG">JPG</option>
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Dossier associé</span>
          <select
            value={caseRef}
            onChange={(e) => setCaseRef(e.target.value)}
            className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] bg-surface focus:border-primary focus:outline-none"
          >
            {db.cases.map((c) => (
              <option key={c.id} value={c.ref}>
                {c.ref} — {c.clientName}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Observation</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Commentaire rapide (optionnel)"
            className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
          />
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
            Importer
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function NewPaymentModal({ onClose }: { onClose: () => void }) {
  const { db, addPayment, showToast } = useLegalStore();
  const [caseRef, setCaseRef] = useState(db.cases[0]?.ref ?? 'DOS-2026-041');
  const [clientName, setClientName] = useState(db.cases[0]?.clientName ?? 'SARL Mitidja Distribution');
  const [amount, setAmount] = useState('100000');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<PaymentMode>('Virement bancaire');
  const [status, setStatus] = useState<PaymentStatus>('Payé');

  const handleCaseChange = (nextRef: string) => {
    setCaseRef(nextRef);
    const c = db.cases.find((item) => item.ref === nextRef);
    if (c) setClientName(c.clientName);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(String(amount).replace(/[^\d]/g, '')) || 0;
    addPayment({
      clientName: clientName.trim(),
      caseRef,
      description: description.trim(),
      amount: numericAmount,
      mode,
      status,
    });
    onClose();
    showToast('Transaction enregistrée.');
  };

  return (
    <ModalShell title="Nouvel honoraire / Paiement" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Dossier associé</span>
          <select
            value={caseRef}
            onChange={(e) => handleCaseChange(e.target.value)}
            className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] bg-surface focus:border-primary focus:outline-none"
          >
            {db.cases.map((c) => (
              <option key={c.id} value={c.ref}>
                {c.ref} — {c.clientName}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Client</span>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Montant (DZD)</span>
            <input
              type="number"
              required
              min={1000}
              step={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-[13px] font-medium">Description</span>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex. Solde honoraires plaidoirie"
            className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Mode</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as PaymentMode)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] bg-surface focus:border-primary focus:outline-none"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium">Statut</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PaymentStatus)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] bg-surface focus:border-primary focus:outline-none"
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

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
            Enregistrer
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  const { db, updateSettings, resetDemoData, showToast } = useLegalStore();
  const [cabinetName, setCabinetName] = useState(db.settings.cabinetName);
  const [lawyerName, setLawyerName] = useState(db.settings.lawyerName);
  const [barreau, setBarreau] = useState(db.settings.barreau);
  const [phone, setPhone] = useState(db.settings.phone);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ cabinetName, lawyerName, barreau, phone });
    showToast('Paramètres du cabinet mis à jour.');
    onClose();
  };

  return (
    <ModalShell title="Paramètres du cabinet" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSave} className="p-5 flex flex-col gap-4">
        <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
          <p className="font-label text-[13px] font-medium text-on-surface">
            {db.settings.cabinetName}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant mt-0.5">
            {db.settings.barreau} · Legal Office (BITA Agency)
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Nom du cabinet
            </span>
            <input
              type="text"
              value={cabinetName}
              onChange={(e) => setCabinetName(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-on-surface">
              Avocat principal
            </span>
            <input
              type="text"
              value={lawyerName}
              onChange={(e) => setLawyerName(e.target.value)}
              className="rounded border border-outline-subtle px-3 py-2 text-[14px] focus:border-primary focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">Barreau</span>
              <input
                type="text"
                value={barreau}
                onChange={(e) => setBarreau(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 text-[13px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[13px] font-medium text-on-surface">Téléphone</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded border border-outline-subtle px-3 py-2 font-mono text-[12px] focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        </div>

        <div className="p-3 rounded bg-surface-subtle border border-outline-subtle">
          <p className="font-label text-[13px] font-medium text-on-surface">
            Contrôle d’accès &amp; confidentialité
          </p>
          <p className="font-body text-[12px] text-on-surface-variant mt-0.5 leading-relaxed">
            Rôle actif : Associé gérant. Les notes internes sont restreintes aux avocats du cabinet.
            Les modifications sont enregistrées localement dans votre navigateur.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-subtle">
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-subtle text-[12px] font-medium text-on-surface-variant hover:text-error hover:border-error/40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-outline-subtle font-label text-[13px] font-medium hover:bg-surface-subtle cursor-pointer"
            >
              Fermer
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
