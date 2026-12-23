export type Lang = 'fr' | 'ar';

export type ViewRoute =
  | 'dashboard'
  | 'clients'
  | 'consultations'
  | 'cases'
  | 'hearings'
  | 'agenda'
  | 'tasks'
  | 'documents'
  | 'billing'
  | 'reports';

export type ClientType = 'Particulier' | 'Entreprise';

export type CaseStatus = 'Nouveau' | 'En cours' | 'En attente' | 'Clôturé';

export type LegalDomain =
  | 'Droit commercial'
  | 'Droit civil'
  | 'Droit pénal'
  | 'Droit de la famille'
  | 'Droit immobilier'
  | 'Droit du travail';

export type HearingStatus = 'Confirmée' | 'Préparation' | 'Reportée';

export type TaskPriority = 'Urgent' | 'Haute' | 'Normale';

export type TaskStatus = 'À faire' | 'En cours' | 'Terminées';

export type DocumentCategory =
  | 'Pièces justificatives'
  | 'Contrats'
  | 'Correspondances'
  | 'Décisions judiciaires'
  | 'Documents administratifs'
  | 'Autres';

export type DocumentFormat = 'PDF' | 'DOCX' | 'JPG';

export type PaymentStatus = 'Payé' | 'Partiel' | 'Impayé';

export type PaymentMode = 'Virement bancaire' | 'Chèque' | 'Espèces';

export type ConsultationStatus =
  | 'Nouveau'
  | 'Contacté'
  | 'Rendez-vous planifié'
  | 'Converti en client'
  | 'Annulé';

export interface Client {
  id: string;
  name: string;
  type: ClientType;
  phone: string;
  email: string;
  addedDate: string; // DD/MM/YYYY
  address: string;
  identifier: string; // RC or CIN
  appointments: string[];
  history: { date: string; text: string }[];
}

export interface TimelineEntry {
  id: string;
  date: string;
  text: string;
  author?: string;
}

export interface LegalCase {
  id: string;
  ref: string;
  subject: string;
  clientId: string;
  clientName: string;
  domain: LegalDomain;
  court: string;
  chamber: string;
  roleNumber: string;
  lawyer: string;
  openDate: string; // DD/MM/YYYY
  nextHearing: string; // DD/MM/YYYY or '—' or 'À programmer'
  status: CaseStatus;
  agreedFees: number;
  collectedFees: number;
  internalNotes: string;
  timeline: TimelineEntry[];
}

export interface HearingEvent {
  id: string;
  dateIso: string; // YYYY-MM-DD
  time: string; // HH:MM
  clientName: string;
  caseRef: string;
  court: string;
  domain: LegalDomain;
  eventType: string;
  lawyer: string;
  notes: string;
  status: HearingStatus;
  overdue?: boolean;
  kind?: 'audience' | 'conciliation' | 'suivi';
}

export interface TaskItem {
  id: string;
  title: string;
  caseRef: string;
  assignee: string;
  dueDate: string; // DD/MM/YYYY
  dueLabel?: string;
  priority: TaskPriority;
  status: TaskStatus;
}

export interface DocumentItem {
  id: string;
  name: string;
  clientName: string;
  caseRef: string;
  addedDate: string; // DD/MM/YYYY
  format: DocumentFormat;
  category: DocumentCategory;
  addedBy: string;
  sizeLabel?: string;
  note?: string;
}

export interface PaymentItem {
  id: string;
  clientName: string;
  caseRef: string;
  description: string;
  amount: number; // numeric DZD
  date: string; // DD/MM/YYYY
  mode: PaymentMode;
  status: PaymentStatus;
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  meta: string;
  highlight?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  read: boolean;
  targetView?: ViewRoute;
}

export interface CabinetSettings {
  cabinetName: string;
  barreau: string;
  lawyerName: string;
  roleLabel: string;
  city: string;
  email: string;
  phone: string;
}

export interface ConsultationRequest {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  contactDate: string; // DD/MM/YYYY
  domain: LegalDomain;
  reason: string;
  description: string;
  appointmentDate?: string; // YYYY-MM-DD
  appointmentTime?: string; // HH:MM
  internalNotes: string;
  outcome: string;
  status: ConsultationStatus;
  assignedLawyer: string;
  convertedClientId?: string;
  convertedClientName?: string;
  linkedCaseId?: string;
  linkedCaseRef?: string;
  history: TimelineEntry[];
}

export interface LegalDatabase {
  clients: Client[];
  consultations: ConsultationRequest[];
  cases: LegalCase[];
  hearings: HearingEvent[];
  tasks: TaskItem[];
  documents: DocumentItem[];
  payments: PaymentItem[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  settings: CabinetSettings;
}
