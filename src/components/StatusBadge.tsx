import type {
  CaseStatus,
  ClientType,
  ConsultationStatus,
  HearingStatus,
  PaymentStatus,
  TaskPriority,
} from '../types/legal';

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const styles: Record<CaseStatus, string> = {
    Nouveau: 'bg-primary-container text-primary',
    'En cours': 'bg-info-container text-on-info-container',
    'En attente': 'bg-warning-container text-on-warning-container',
    Clôturé: 'bg-success-container text-on-success-container',
  };
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
}

export function HearingStatusBadge({ status, overdue }: { status: HearingStatus; overdue?: boolean }) {
  if (overdue) {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-sm bg-error-container text-on-error-container font-label text-label-sm whitespace-nowrap">
        Suivi en retard
      </span>
    );
  }
  const styles: Record<HearingStatus, string> = {
    Confirmée: 'bg-info-container text-on-info-container',
    Préparation: 'bg-warning-container text-on-warning-container',
    Reportée: 'bg-surface-muted text-on-surface-muted',
  };
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const styles: Record<TaskPriority, string> = {
    Urgent: 'bg-error-container text-on-error-container',
    Haute: 'bg-warning-container text-on-warning-container',
    Normale: 'bg-surface-muted text-on-surface-muted',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-sm font-label text-label-sm shrink-0 whitespace-nowrap ${styles[priority]}`}>
      {priority}
    </span>
  );
}

export function ClientTypeBadge({ type }: { type: ClientType }) {
  const style =
    type === 'Entreprise'
      ? 'bg-primary-container text-primary'
      : 'bg-surface-muted text-on-surface-muted';
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap ${style}`}>
      {type}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    Payé: 'bg-success-container text-on-success-container',
    Partiel: 'bg-warning-container text-on-warning-container',
    Impayé: 'bg-error-container text-on-error-container',
  };
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
}

export function ConsultationStatusBadge({ status }: { status: ConsultationStatus }) {
  const styles: Record<ConsultationStatus, string> = {
    Nouveau: 'bg-primary-container text-primary',
    Contacté: 'bg-warning-container text-on-warning-container',
    'Rendez-vous planifié': 'bg-info-container text-on-info-container',
    'Converti en client': 'bg-success-container text-on-success-container',
    Annulé: 'bg-surface-muted text-on-surface-muted',
  };
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
}
