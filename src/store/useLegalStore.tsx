import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18N, SEED_DATABASE, todayFr } from '../data/seed';
import type {
  CabinetSettings,
  CaseStatus,
  Client,
  ClientType,
  ConsultationRequest,
  ConsultationStatus,
  DocumentItem,
  HearingEvent,
  Lang,
  LegalCase,
  LegalDatabase,
  LegalDomain,
  PaymentItem,
  PaymentStatus,
  TaskItem,
  TaskStatus,
  ViewRoute,
} from '../types/legal';

const STORAGE_KEY = 'legal_office_state_v1';
const LANG_KEY = 'legal_office_lang_v1';

interface ToastState {
  id: number;
  message: string;
}

export interface ConvertConsultationPayload {
  consultationId: string;
  clientMode: 'new' | 'existing';
  existingClientId?: string;
  newClient?: {
    name: string;
    type: ClientType;
    phone: string;
    email: string;
    address: string;
    identifier: string;
  };
  caseMode: 'none' | 'new' | 'existing';
  existingCaseId?: string;
  newCase?: {
    ref: string;
    subject: string;
    domain: LegalDomain;
    court: string;
    chamber?: string;
    lawyer: string;
    agreedFees: number;
  };
}

export interface LinkCaseToConsultationPayload {
  consultationId: string;
  caseMode: 'new' | 'existing';
  existingCaseId?: string;
  newCase?: {
    ref: string;
    subject: string;
    domain: LegalDomain;
    court: string;
    chamber?: string;
    lawyer: string;
    agreedFees: number;
  };
}

interface LegalContextValue {
  db: LegalDatabase;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, fallback?: string) => string;
  activeView: ViewRoute;
  setActiveView: (view: ViewRoute) => void;
  selectedCaseId: string | null;
  setSelectedCaseId: (id: string | null) => void;
  selectedClientId: string | null;
  setSelectedClientId: (id: string | null) => void;
  selectedConsultationId: string | null;
  setSelectedConsultationId: (id: string | null) => void;
  toast: ToastState | null;
  showToast: (message: string) => void;
  openCaseByRef: (ref: string) => void;
  openClientByName: (name: string) => void;
  openConsultationById: (id: string) => void;
  addClient: (payload: Omit<Client, 'id' | 'addedDate' | 'appointments' | 'history'>) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  addConsultation: (
    payload: Omit<
      ConsultationRequest,
      | 'id'
      | 'history'
      | 'convertedClientId'
      | 'convertedClientName'
      | 'linkedCaseId'
      | 'linkedCaseRef'
    >
  ) => ConsultationRequest;
  updateConsultationStatus: (id: string, status: ConsultationStatus) => void;
  scheduleConsultation: (
    id: string,
    appointmentDate: string,
    appointmentTime: string,
    lawyer?: string
  ) => void;
  updateConsultationNotes: (id: string, internalNotes: string, outcome?: string) => void;
  addConsultationHistory: (id: string, text: string) => void;
  convertConsultationToClient: (
    payload: ConvertConsultationPayload
  ) => { client: Client | null; legalCase: LegalCase | null };
  linkCaseToConsultation: (payload: LinkCaseToConsultationPayload) => LegalCase | null;
  deleteConsultation: (id: string) => void;
  addCase: (
    payload: Omit<LegalCase, 'id' | 'openDate' | 'timeline' | 'collectedFees'> & {
      collectedFees?: number;
    }
  ) => LegalCase;
  updateCaseStatus: (id: string, status: CaseStatus) => void;
  updateCaseNotes: (id: string, internalNotes: string) => void;
  addCaseTimeline: (caseId: string, text: string) => void;
  addHearing: (payload: Omit<HearingEvent, 'id'>) => HearingEvent;
  deleteHearing: (id: string) => void;
  addTask: (payload: Omit<TaskItem, 'id'>) => TaskItem;
  advanceTask: (id: string) => void;
  moveTask: (id: string, status: TaskStatus) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  addDocument: (payload: Omit<DocumentItem, 'id' | 'addedDate'>) => DocumentItem;
  deleteDocument: (id: string) => void;
  addPayment: (payload: Omit<PaymentItem, 'id' | 'date'>) => PaymentItem;
  updatePaymentStatus: (id: string, status: PaymentStatus) => void;
  deletePayment: (id: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  updateSettings: (patch: Partial<CabinetSettings>) => void;
  resetDemoData: () => void;
}

const LegalContext = createContext<LegalContextValue | null>(null);

function loadInitialDb(): LegalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_DATABASE;
    const parsed = JSON.parse(raw) as Partial<LegalDatabase>;
    if (!parsed || !Array.isArray(parsed.cases) || !Array.isArray(parsed.clients)) {
      return SEED_DATABASE;
    }
    return {
      ...SEED_DATABASE,
      ...parsed,
      consultations: Array.isArray(parsed.consultations)
        ? parsed.consultations
        : SEED_DATABASE.consultations,
      settings: { ...SEED_DATABASE.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return SEED_DATABASE;
  }
}

function loadInitialLang(): Lang {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    return raw === 'ar' ? 'ar' : 'fr';
  } catch {
    return 'fr';
  }
}

function viewFromHash(): ViewRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  const valid: ViewRoute[] = [
    'dashboard',
    'clients',
    'consultations',
    'cases',
    'hearings',
    'agenda',
    'tasks',
    'documents',
    'billing',
    'reports',
  ];
  return valid.includes(hash as ViewRoute) ? (hash as ViewRoute) : 'dashboard';
}

export function LegalProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<LegalDatabase>(loadInitialDb);
  const [lang, setLangState] = useState<Lang>(loadInitialLang);
  const [activeView, setActiveViewState] = useState<ViewRoute>(viewFromHash);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedConsultationId, setSelectedConsultationId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveViewState(viewFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActiveView = useCallback((view: ViewRoute) => {
    setActiveViewState(view);
    if (view !== 'cases') {
      setSelectedCaseId(null);
    }
    if (view !== 'clients') {
      setSelectedClientId(null);
    }
    if (view !== 'consultations') {
      setSelectedConsultationId(null);
    }
    if (window.location.hash !== `#/${view}`) {
      window.history.pushState(null, '', `#/${view}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return I18N[lang][key] ?? I18N.fr[key] ?? fallback ?? key;
    },
    [lang]
  );

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3000);
  }, []);

  const openCaseByRef = useCallback(
    (ref: string) => {
      const match = db.cases.find((c) => c.ref.toLowerCase() === ref.toLowerCase());
      setActiveViewState('cases');
      window.history.pushState(null, '', '#/cases');
      setSelectedCaseId(match ? match.id : null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [db.cases]
  );

  const openClientByName = useCallback(
    (name: string) => {
      const match = db.clients.find((c) => c.name.toLowerCase() === name.toLowerCase());
      setActiveViewState('clients');
      window.history.pushState(null, '', '#/clients');
      setSelectedClientId(match ? match.id : null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [db.clients]
  );

  const openConsultationById = useCallback((id: string) => {
    setActiveViewState('consultations');
    window.history.pushState(null, '', '#/consultations');
    setSelectedConsultationId(id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const addClient = useCallback(
    (payload: Omit<Client, 'id' | 'addedDate' | 'appointments' | 'history'>) => {
      const client: Client = {
        ...payload,
        id: `cli-${Date.now()}`,
        addedDate: todayFr(),
        appointments: [],
        history: [{ date: todayFr(), text: 'Fiche client créée' }],
      };
      setDb((prev) => ({
        ...prev,
        clients: [client, ...prev.clients],
        activities: [
          {
            id: `act-${Date.now()}`,
            title: 'Nouveau client ajouté',
            detail: `: ${client.name}`,
            meta: `À l'instant · ${prev.settings.lawyerName}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      }));
      return client;
    },
    []
  );

  const updateClient = useCallback((id: string, patch: Partial<Client>) => {
    setDb((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteClient = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
    setSelectedClientId((prev) => (prev === id ? null : prev));
  }, []);

  const addConsultation = useCallback(
    (
      payload: Omit<
        ConsultationRequest,
        | 'id'
        | 'history'
        | 'convertedClientId'
        | 'convertedClientName'
        | 'linkedCaseId'
        | 'linkedCaseRef'
      >
    ) => {
      const formatDate = (iso?: string) => {
        if (!iso) return '';
        const parts = iso.split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
      };
      const initialHistory = [
        {
          id: `ch-${Date.now()}`,
          date: todayFr(),
          text: payload.appointmentDate
            ? `Demande enregistrée — RDV souhaité le ${formatDate(payload.appointmentDate)}${payload.appointmentTime ? ` à ${payload.appointmentTime}` : ''}`
            : 'Demande de consultation enregistrée',
          author: payload.assignedLawyer || 'Secrétariat',
        },
      ];
      const consultation: ConsultationRequest = {
        ...payload,
        id: `cons-${Date.now()}`,
        history: initialHistory,
      };
      setDb((prev) => ({
        ...prev,
        consultations: [consultation, ...prev.consultations],
        activities: [
          {
            id: `act-${Date.now()}`,
            title: 'Nouvelle consultation',
            detail: `: ${consultation.fullName} · ${consultation.domain}`,
            meta: `À l'instant · ${consultation.assignedLawyer || prev.settings.lawyerName}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      }));
      return consultation;
    },
    []
  );

  const updateConsultationStatus = useCallback((id: string, status: ConsultationStatus) => {
    setDb((prev) => {
      const target = prev.consultations.find((c) => c.id === id);
      if (!target || target.status === status) return prev;
      return {
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === id
            ? {
                ...c,
                status,
                history: [
                  {
                    id: `ch-${Date.now()}`,
                    date: todayFr(),
                    text: `Statut modifié → ${status}`,
                    author: prev.settings.lawyerName,
                  },
                  ...c.history,
                ],
              }
            : c
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            title: 'Consultation mise à jour',
            detail: `: ${target.fullName} → ${status}`,
            meta: `À l'instant · ${prev.settings.lawyerName}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      };
    });
  }, []);

  const scheduleConsultation = useCallback(
    (id: string, appointmentDate: string, appointmentTime: string, lawyer?: string) => {
      const parts = appointmentDate.split('-');
      const frDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : appointmentDate;
      setDb((prev) => {
        const target = prev.consultations.find((c) => c.id === id);
        if (!target) return prev;
        const nextLawyer = lawyer || target.assignedLawyer || prev.settings.lawyerName;
        const nextStatus: ConsultationStatus =
          target.status === 'Converti en client' || target.status === 'Annulé'
            ? target.status
            : 'Rendez-vous planifié';
        return {
          ...prev,
          consultations: prev.consultations.map((c) =>
            c.id === id
              ? {
                  ...c,
                  appointmentDate,
                  appointmentTime,
                  assignedLawyer: nextLawyer,
                  status: nextStatus,
                  history: [
                    {
                      id: `ch-${Date.now()}`,
                      date: todayFr(),
                      text: `Rendez-vous planifié le ${frDate}${appointmentTime ? ` à ${appointmentTime}` : ''} avec ${nextLawyer}`,
                      author: prev.settings.lawyerName,
                    },
                    ...c.history,
                  ],
                }
              : c
          ),
          activities: [
            {
              id: `act-${Date.now()}`,
              title: 'Consultation planifiée',
              detail: `: ${target.fullName} · ${frDate}${appointmentTime ? ` ${appointmentTime}` : ''}`,
              meta: `À l'instant · ${nextLawyer}`,
              highlight: true,
            },
            ...prev.activities.map((a) => ({ ...a, highlight: false })),
          ].slice(0, 8),
        };
      });
    },
    []
  );

  const updateConsultationNotes = useCallback(
    (id: string, internalNotes: string, outcome?: string) => {
      setDb((prev) => ({
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === id
            ? {
                ...c,
                internalNotes,
                outcome: outcome !== undefined ? outcome : c.outcome,
                history: [
                  {
                    id: `ch-${Date.now()}`,
                    date: todayFr(),
                    text: 'Notes internes / conclusion mises à jour',
                    author: prev.settings.lawyerName,
                  },
                  ...c.history,
                ],
              }
            : c
        ),
      }));
    },
    []
  );

  const addConsultationHistory = useCallback((id: string, text: string) => {
    setDb((prev) => ({
      ...prev,
      consultations: prev.consultations.map((c) =>
        c.id === id
          ? {
              ...c,
              history: [
                {
                  id: `ch-${Date.now()}`,
                  date: todayFr(),
                  text,
                  author: prev.settings.lawyerName,
                },
                ...c.history,
              ],
            }
          : c
      ),
    }));
  }, []);

  const convertConsultationToClient = useCallback(
    (payload: ConvertConsultationPayload) => {
      const target = db.consultations.find((c) => c.id === payload.consultationId);
      if (!target) return { client: null, legalCase: null };

      const now = Date.now();
      const appointmentNote = `${target.contactDate} · Consultation : ${target.reason}`;
      let resultingClient: Client | null = null;
      let isNewClient = false;

      if (payload.clientMode === 'existing' && payload.existingClientId) {
        const existing = db.clients.find((cl) => cl.id === payload.existingClientId);
        if (existing) {
          resultingClient = {
            ...existing,
            appointments: [appointmentNote, ...existing.appointments],
            history: [
              {
                date: todayFr(),
                text: `Consultation rattachée : ${target.reason} (${target.domain})`,
              },
              ...existing.history,
            ],
          };
        }
      }

      if (!resultingClient && payload.newClient) {
        isNewClient = true;
        resultingClient = {
          id: `cli-${now}`,
          name: payload.newClient.name.trim(),
          type: payload.newClient.type,
          phone: payload.newClient.phone.trim(),
          email: payload.newClient.email.trim(),
          address: payload.newClient.address.trim() || 'Blida, Algérie',
          identifier:
            payload.newClient.identifier.trim() ||
            (payload.newClient.type === 'Entreprise'
              ? 'RC : En cours d’enregistrement'
              : 'CIN : En attente'),
          addedDate: todayFr(),
          appointments: [appointmentNote],
          history: [
            {
              date: todayFr(),
              text: `Converti depuis une demande de consultation du ${target.contactDate} (${target.reason})`,
            },
          ],
        };
      }

      if (!resultingClient) return { client: null, legalCase: null };

      let resultingCase: LegalCase | null = null;
      let isNewCase = false;

      if (payload.caseMode === 'new' && payload.newCase) {
        isNewCase = true;
        const summaryParts = [
          `Origine : Demande de consultation du ${target.contactDate}.`,
          target.description ? `Exposé : ${target.description}` : '',
          target.internalNotes ? `Notes : ${target.internalNotes}` : '',
        ].filter(Boolean);
        resultingCase = {
          id: `case-${now + 1}`,
          ref: payload.newCase.ref.trim(),
          subject: payload.newCase.subject.trim(),
          clientId: resultingClient.id,
          clientName: resultingClient.name,
          domain: payload.newCase.domain,
          court: payload.newCase.court.trim(),
          chamber: payload.newCase.chamber?.trim() || 'Section civile',
          roleNumber: `2026/${Math.floor(1200 + Math.random() * 800)}`,
          lawyer: payload.newCase.lawyer,
          openDate: todayFr(),
          nextHearing: 'À programmer',
          status: 'Nouveau',
          agreedFees: payload.newCase.agreedFees || 0,
          collectedFees: 0,
          internalNotes: summaryParts.join('\n'),
          timeline: [
            {
              id: `tl-${now + 1}`,
              date: todayFr(),
              text: `Ouverture du dossier suite à la consultation du ${target.contactDate} (${target.reason})`,
              author: payload.newCase.lawyer,
            },
          ],
        };
        resultingClient = {
          ...resultingClient,
          history: [
            {
              date: todayFr(),
              text: `Dossier ${resultingCase.ref} ouvert suite à la consultation`,
            },
            ...resultingClient.history,
          ],
        };
      } else if (payload.caseMode === 'existing' && payload.existingCaseId) {
        const existingCase = db.cases.find((cs) => cs.id === payload.existingCaseId);
        if (existingCase) {
          resultingCase = {
            ...existingCase,
            timeline: [
              {
                id: `tl-${now + 1}`,
                date: todayFr(),
                text: `Consultation liée (${target.contactDate}) : ${target.reason}`,
                author: db.settings.lawyerName,
              },
              ...existingCase.timeline,
            ],
          };
        }
      }

      const historyMsg = resultingCase
        ? `${isNewClient ? 'Converti en client' : 'Associé au client existant'} (${resultingClient.name}) et ${isNewCase ? 'nouveau dossier créé' : 'lié au dossier'} ${resultingCase.ref}`
        : `${isNewClient ? 'Converti en client' : 'Associé au client existant'} (${resultingClient.name}) — aucun dossier créé`;

      const finalClient = resultingClient;
      const finalCase = resultingCase;

      setDb((prev) => ({
        ...prev,
        clients: isNewClient
          ? [finalClient, ...prev.clients]
          : prev.clients.map((cl) => (cl.id === finalClient.id ? finalClient : cl)),
        cases: finalCase
          ? isNewCase
            ? [finalCase, ...prev.cases]
            : prev.cases.map((cs) => (cs.id === finalCase.id ? finalCase : cs))
          : prev.cases,
        consultations: prev.consultations.map((c) =>
          c.id === target.id
            ? {
                ...c,
                status: 'Converti en client',
                convertedClientId: finalClient.id,
                convertedClientName: finalClient.name,
                linkedCaseId: finalCase?.id ?? c.linkedCaseId,
                linkedCaseRef: finalCase?.ref ?? c.linkedCaseRef,
                outcome:
                  finalCase
                    ? `Converti en client (${finalClient.name}) · Dossier ${finalCase.ref}.`
                    : `Converti en client (${finalClient.name}).`,
                history: [
                  {
                    id: `ch-${now + 2}`,
                    date: todayFr(),
                    text: historyMsg,
                    author: prev.settings.lawyerName,
                  },
                  ...c.history,
                ],
              }
            : c
        ),
        activities: [
          {
            id: `act-${now + 3}`,
            title: 'Consultation convertie',
            detail: `: ${finalClient.name}${finalCase ? ` · ${finalCase.ref}` : ''}`,
            meta: `À l'instant · ${prev.settings.lawyerName}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      }));

      return { client: finalClient, legalCase: finalCase };
    },
    [db.cases, db.clients, db.consultations, db.settings.lawyerName]
  );

  const linkCaseToConsultation = useCallback(
    (payload: LinkCaseToConsultationPayload) => {
      const target = db.consultations.find((c) => c.id === payload.consultationId);
      if (!target || !target.convertedClientId) return null;
      const client = db.clients.find((cl) => cl.id === target.convertedClientId);
      const now = Date.now();
      let resultingCase: LegalCase | null = null;
      let isNewCase = false;

      if (payload.caseMode === 'new' && payload.newCase) {
        isNewCase = true;
        const summaryParts = [
          `Origine : Demande de consultation du ${target.contactDate}.`,
          target.description ? `Exposé : ${target.description}` : '',
          target.internalNotes ? `Notes : ${target.internalNotes}` : '',
        ].filter(Boolean);
        resultingCase = {
          id: `case-${now}`,
          ref: payload.newCase.ref.trim(),
          subject: payload.newCase.subject.trim(),
          clientId: target.convertedClientId,
          clientName: client?.name ?? target.convertedClientName ?? target.fullName,
          domain: payload.newCase.domain,
          court: payload.newCase.court.trim(),
          chamber: payload.newCase.chamber?.trim() || 'Section civile',
          roleNumber: `2026/${Math.floor(1200 + Math.random() * 800)}`,
          lawyer: payload.newCase.lawyer,
          openDate: todayFr(),
          nextHearing: 'À programmer',
          status: 'Nouveau',
          agreedFees: payload.newCase.agreedFees || 0,
          collectedFees: 0,
          internalNotes: summaryParts.join('\n'),
          timeline: [
            {
              id: `tl-${now}`,
              date: todayFr(),
              text: `Ouverture du dossier suite à la consultation du ${target.contactDate} (${target.reason})`,
              author: payload.newCase.lawyer,
            },
          ],
        };
      } else if (payload.caseMode === 'existing' && payload.existingCaseId) {
        const existing = db.cases.find((cs) => cs.id === payload.existingCaseId);
        if (existing) {
          resultingCase = {
            ...existing,
            timeline: [
              {
                id: `tl-${now}`,
                date: todayFr(),
                text: `Consultation liée (${target.contactDate}) : ${target.reason}`,
                author: db.settings.lawyerName,
              },
              ...existing.timeline,
            ],
          };
        }
      }

      if (!resultingCase) return null;
      const finalCase = resultingCase;

      setDb((prev) => ({
        ...prev,
        cases: isNewCase
          ? [finalCase, ...prev.cases]
          : prev.cases.map((cs) => (cs.id === finalCase.id ? finalCase : cs)),
        consultations: prev.consultations.map((c) =>
          c.id === target.id
            ? {
                ...c,
                linkedCaseId: finalCase.id,
                linkedCaseRef: finalCase.ref,
                history: [
                  {
                    id: `ch-${now + 1}`,
                    date: todayFr(),
                    text: `${isNewCase ? 'Nouveau dossier créé et lié' : 'Dossier existant lié'} : ${finalCase.ref}`,
                    author: prev.settings.lawyerName,
                  },
                  ...c.history,
                ],
              }
            : c
        ),
        activities: [
          {
            id: `act-${now + 2}`,
            title: isNewCase ? 'Nouveau dossier créé' : 'Dossier lié',
            detail: `: ${finalCase.ref} · ${target.fullName}`,
            meta: `À l'instant · ${prev.settings.lawyerName}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      }));

      return finalCase;
    },
    [db.cases, db.clients, db.consultations, db.settings.lawyerName]
  );

  const deleteConsultation = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      consultations: prev.consultations.filter((c) => c.id !== id),
    }));
    setSelectedConsultationId((prev) => (prev === id ? null : prev));
  }, []);

  const addCase = useCallback(
    (
      payload: Omit<LegalCase, 'id' | 'openDate' | 'timeline' | 'collectedFees'> & {
        collectedFees?: number;
      }
    ) => {
      const newCase: LegalCase = {
        ...payload,
        id: `case-${Date.now()}`,
        openDate: todayFr(),
        collectedFees: payload.collectedFees ?? 0,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: todayFr(),
            text: 'Ouverture du dossier',
            author: payload.lawyer,
          },
        ],
      };
      setDb((prev) => ({
        ...prev,
        cases: [newCase, ...prev.cases],
        activities: [
          {
            id: `act-${Date.now()}`,
            title: 'Nouveau dossier créé',
            detail: `: ${newCase.ref} · ${newCase.clientName}`,
            meta: `À l'instant · ${newCase.lawyer}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      }));
      return newCase;
    },
    []
  );

  const updateCaseStatus = useCallback((id: string, status: CaseStatus) => {
    setDb((prev) => {
      const target = prev.cases.find((c) => c.id === id);
      if (!target) return prev;
      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === id
            ? {
                ...c,
                status,
                timeline: [
                  {
                    id: `tl-${Date.now()}`,
                    date: todayFr(),
                    text: `Statut modifié → ${status}`,
                    author: prev.settings.lawyerName,
                  },
                  ...c.timeline,
                ],
              }
            : c
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            title: 'Statut modifié',
            detail: `: ${target.ref} → ${status}`,
            meta: `À l'instant · ${prev.settings.lawyerName}`,
            highlight: true,
          },
          ...prev.activities.map((a) => ({ ...a, highlight: false })),
        ].slice(0, 8),
      };
    });
  }, []);

  const updateCaseNotes = useCallback((id: string, internalNotes: string) => {
    setDb((prev) => ({
      ...prev,
      cases: prev.cases.map((c) => (c.id === id ? { ...c, internalNotes } : c)),
    }));
  }, []);

  const addCaseTimeline = useCallback((caseId: string, text: string) => {
    setDb((prev) => ({
      ...prev,
      cases: prev.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              timeline: [
                {
                  id: `tl-${Date.now()}`,
                  date: todayFr(),
                  text,
                  author: prev.settings.lawyerName,
                },
                ...c.timeline,
              ],
            }
          : c
      ),
    }));
  }, []);

  const addHearing = useCallback((payload: Omit<HearingEvent, 'id'>) => {
    const hearing: HearingEvent = {
      ...payload,
      id: `hr-${Date.now()}`,
    };
    setDb((prev) => ({
      ...prev,
      hearings: [hearing, ...prev.hearings],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Audience programmée',
          detail: `au ${hearing.court} (${hearing.caseRef})`,
          meta: `À l'instant · ${hearing.lawyer}`,
          highlight: true,
        },
        ...prev.activities.map((a) => ({ ...a, highlight: false })),
      ].slice(0, 8),
    }));
    return hearing;
  }, []);

  const deleteHearing = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      hearings: prev.hearings.filter((h) => h.id !== id),
    }));
  }, []);

  const addTask = useCallback((payload: Omit<TaskItem, 'id'>) => {
    const task: TaskItem = {
      ...payload,
      id: `tsk-${Date.now()}`,
      dueLabel: `Échéance ${payload.dueDate}`,
    };
    setDb((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks],
    }));
    return task;
  }, []);

  const advanceTask = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== id) return task;
        const nextStatus: TaskStatus =
          task.status === 'À faire' ? 'En cours' : 'Terminées';
        return { ...task, status: nextStatus };
      }),
    }));
  }, []);

  const moveTask = useCallback((id: string, status: TaskStatus) => {
    setDb((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === id ? { ...task, status } : task)),
    }));
  }, []);

  const toggleTaskComplete = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== id) return task;
        const nextStatus: TaskStatus = task.status === 'Terminées' ? 'À faire' : 'Terminées';
        return { ...task, status: nextStatus };
      }),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== id),
    }));
  }, []);

  const addDocument = useCallback((payload: Omit<DocumentItem, 'id' | 'addedDate'>) => {
    const doc: DocumentItem = {
      ...payload,
      id: `doc-${Date.now()}`,
      addedDate: todayFr(),
    };
    setDb((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Document ajouté',
          detail: `au dossier ${doc.caseRef}`,
          meta: `À l'instant · ${doc.addedBy}`,
          highlight: true,
        },
        ...prev.activities.map((a) => ({ ...a, highlight: false })),
      ].slice(0, 8),
    }));
    return doc;
  }, []);

  const deleteDocument = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  }, []);

  const addPayment = useCallback((payload: Omit<PaymentItem, 'id' | 'date'>) => {
    const payment: PaymentItem = {
      ...payload,
      id: `pay-${Date.now()}`,
      date: todayFr(),
    };
    setDb((prev) => ({
      ...prev,
      payments: [payment, ...prev.payments],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: 'Paiement enregistré',
          detail: `: ${payment.clientName} · ${payment.status}`,
          meta: `À l'instant · ${prev.settings.lawyerName}`,
          highlight: true,
        },
        ...prev.activities.map((a) => ({ ...a, highlight: false })),
      ].slice(0, 8),
    }));
    return payment;
  }, []);

  const updatePaymentStatus = useCallback((id: string, status: PaymentStatus) => {
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  }, []);

  const deletePayment = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<CabinetSettings>) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setDb(SEED_DATABASE);
    setSelectedCaseId(null);
    setSelectedClientId(null);
    setSelectedConsultationId(null);
    showToast('Données de démonstration réinitialisées.');
  }, [showToast]);

  const value = useMemo<LegalContextValue>(
    () => ({
      db,
      lang,
      setLang,
      t,
      activeView,
      setActiveView,
      selectedCaseId,
      setSelectedCaseId,
      selectedClientId,
      setSelectedClientId,
      selectedConsultationId,
      setSelectedConsultationId,
      toast,
      showToast,
      openCaseByRef,
      openClientByName,
      openConsultationById,
      addClient,
      updateClient,
      deleteClient,
      addConsultation,
      updateConsultationStatus,
      scheduleConsultation,
      updateConsultationNotes,
      addConsultationHistory,
      convertConsultationToClient,
      linkCaseToConsultation,
      deleteConsultation,
      addCase,
      updateCaseStatus,
      updateCaseNotes,
      addCaseTimeline,
      addHearing,
      deleteHearing,
      addTask,
      advanceTask,
      moveTask,
      toggleTaskComplete,
      deleteTask,
      addDocument,
      deleteDocument,
      addPayment,
      updatePaymentStatus,
      deletePayment,
      markAllNotificationsRead,
      markNotificationRead,
      updateSettings,
      resetDemoData,
    }),
    [
      db,
      lang,
      setLang,
      t,
      activeView,
      setActiveView,
      selectedCaseId,
      selectedClientId,
      selectedConsultationId,
      toast,
      showToast,
      openCaseByRef,
      openClientByName,
      openConsultationById,
      addClient,
      updateClient,
      deleteClient,
      addConsultation,
      updateConsultationStatus,
      scheduleConsultation,
      updateConsultationNotes,
      addConsultationHistory,
      convertConsultationToClient,
      linkCaseToConsultation,
      deleteConsultation,
      addCase,
      updateCaseStatus,
      updateCaseNotes,
      addCaseTimeline,
      addHearing,
      deleteHearing,
      addTask,
      advanceTask,
      moveTask,
      toggleTaskComplete,
      deleteTask,
      addDocument,
      deleteDocument,
      addPayment,
      updatePaymentStatus,
      deletePayment,
      markAllNotificationsRead,
      markNotificationRead,
      updateSettings,
      resetDemoData,
    ]
  );

  return <LegalContext.Provider value={value}>{children}</LegalContext.Provider>;
}

export function useLegalStore(): LegalContextValue {
  const ctx = useContext(LegalContext);
  if (!ctx) throw new Error('useLegalStore must be used within LegalProvider');
  return ctx;
}
