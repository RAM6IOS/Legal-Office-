import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18N, SEED_DATABASE, todayFr } from '../data/seed';
import type {
  CabinetSettings,
  CaseStatus,
  Client,
  DocumentItem,
  HearingEvent,
  Lang,
  LegalCase,
  LegalDatabase,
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
  toast: ToastState | null;
  showToast: (message: string) => void;
  openCaseByRef: (ref: string) => void;
  openClientByName: (name: string) => void;
  addClient: (payload: Omit<Client, 'id' | 'addedDate' | 'appointments' | 'history'>) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  deleteClient: (id: string) => void;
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
      toast,
      showToast,
      openCaseByRef,
      openClientByName,
      addClient,
      updateClient,
      deleteClient,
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
      toast,
      showToast,
      openCaseByRef,
      openClientByName,
      addClient,
      updateClient,
      deleteClient,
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
