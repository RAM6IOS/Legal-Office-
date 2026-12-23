import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart2,
  Bell,
  Briefcase,
  Calendar,
  CheckSquare,
  ChevronDown,
  FolderOpen,
  Gavel,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Plus,
  Scale,
  Search,
  Settings,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useLegalStore } from '../store/useLegalStore';
import type { ViewRoute } from '../types/legal';

export type ModalKey =
  | 'new-case'
  | 'new-client'
  | 'new-consultation'
  | 'new-hearing'
  | 'new-task'
  | 'upload-doc'
  | 'new-payment'
  | 'settings';

interface LayoutProps {
  children: React.ReactNode;
  onOpenModal: (key: ModalKey) => void;
}

const NAV_ITEMS: { key: ViewRoute; icon: React.ComponentType<{ className?: string }>; labelKey: string }[] = [
  { key: 'dashboard', icon: LayoutDashboard, labelKey: 'nav_dashboard' },
  { key: 'clients', icon: Users, labelKey: 'nav_clients' },
  { key: 'consultations', icon: MessageSquareText, labelKey: 'nav_consultations' },
  { key: 'cases', icon: Briefcase, labelKey: 'nav_cases' },
  { key: 'hearings', icon: Gavel, labelKey: 'nav_hearings' },
  { key: 'agenda', icon: Calendar, labelKey: 'nav_agenda' },
  { key: 'tasks', icon: CheckSquare, labelKey: 'nav_tasks' },
  { key: 'documents', icon: FolderOpen, labelKey: 'nav_documents' },
  { key: 'billing', icon: Wallet, labelKey: 'nav_billing' },
  { key: 'reports', icon: BarChart2, labelKey: 'nav_reports' },
];

export function Layout({ children, onOpenModal }: LayoutProps) {
  const {
    db,
    lang,
    setLang,
    t,
    activeView,
    setActiveView,
    openCaseByRef,
    openClientByName,
    openConsultationById,
    markAllNotificationsRead,
    markNotificationRead,
    toast,
  } = useLegalStore();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadCount = useMemo(
    () => db.notifications.filter((n) => !n.read).length,
    [db.notifications]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; label: string; sub: string; onSelect: () => void }[] = [];

    db.cases.forEach((c) => {
      if (
        c.ref.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.clientName.toLowerCase().includes(q) ||
        c.court.toLowerCase().includes(q)
      ) {
        results.push({
          id: `c-${c.id}`,
          label: `${c.ref} · ${c.clientName}`,
          sub: `${c.subject} (${c.court})`,
          onSelect: () => openCaseByRef(c.ref),
        });
      }
    });

    db.clients.forEach((cl) => {
      if (
        cl.name.toLowerCase().includes(q) ||
        cl.email.toLowerCase().includes(q) ||
        cl.phone.toLowerCase().includes(q)
      ) {
        results.push({
          id: `cl-${cl.id}`,
          label: `${cl.name}`,
          sub: `Client ${cl.type} · ${cl.phone}`,
          onSelect: () => openClientByName(cl.name),
        });
      }
    });

    db.hearings.forEach((h) => {
      if (
        h.court.toLowerCase().includes(q) ||
        h.clientName.toLowerCase().includes(q) ||
        h.caseRef.toLowerCase().includes(q)
      ) {
        results.push({
          id: `h-${h.id}`,
          label: `${h.eventType} · ${h.court}`,
          sub: `${h.clientName} · ${h.caseRef}`,
          onSelect: () => setActiveView('hearings'),
        });
      }
    });

    db.consultations.forEach((cons) => {
      if (
        cons.fullName.toLowerCase().includes(q) ||
        cons.phone.toLowerCase().includes(q) ||
        cons.reason.toLowerCase().includes(q) ||
        cons.domain.toLowerCase().includes(q)
      ) {
        results.push({
          id: `cons-${cons.id}`,
          label: `${cons.fullName} · ${cons.status}`,
          sub: `Consultation (${cons.domain}) · ${cons.reason}`,
          onSelect: () => openConsultationById(cons.id),
        });
      }
    });

    db.documents.forEach((d) => {
      if (
        d.name.toLowerCase().includes(q) ||
        d.caseRef.toLowerCase().includes(q)
      ) {
        results.push({
          id: `d-${d.id}`,
          label: d.name,
          sub: `${d.category} · ${d.caseRef}`,
          onSelect: () => setActiveView('documents'),
        });
      }
    });

    return results.slice(0, 7);
  }, [db, searchQuery, openCaseByRef, openClientByName, openConsultationById, setActiveView]);

  const primaryAction = useMemo<{ label: string; modal: ModalKey; icon: 'plus' | 'upload' }>(() => {
    switch (activeView) {
      case 'consultations':
        return { label: t('btn_new_consultation'), modal: 'new-consultation', icon: 'plus' };
      case 'hearings':
      case 'agenda':
        return { label: t('btn_new_hearing'), modal: 'new-hearing', icon: 'plus' };
      case 'tasks':
        return { label: t('btn_new_task'), modal: 'new-task', icon: 'plus' };
      case 'documents':
        return { label: t('btn_upload_doc'), modal: 'upload-doc', icon: 'upload' };
      case 'billing':
        return { label: t('btn_new_payment'), modal: 'new-payment', icon: 'plus' };
      default:
        return { label: t('btn_new_case'), modal: 'new-case', icon: 'plus' };
    }
  }, [activeView, t]);

  const initials = useMemo(() => {
    const clean = db.settings.lawyerName.replace(/^Me\.\s*/i, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    return (parts[0]?.[0] ?? 'K') + (parts[1]?.[0] ?? 'B');
  }, [db.settings.lawyerName]);

  const handleNavClick = (view: ViewRoute) => {
    setActiveView(view);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-background">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-on-background/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Persistent Left Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-40 w-64 shrink-0 min-h-screen bg-surface border-e border-outline-subtle flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:rtl:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'max-lg:-translate-x-full max-lg:rtl:translate-x-full'
        }`}
      >
        <div className="flex flex-col overflow-y-auto">
          {/* Brand Header */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-outline-subtle shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-2.5 text-start cursor-pointer"
            >
              <div className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
                <Scale className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-title text-[15px] font-semibold text-on-surface leading-tight">
                  Legal Office
                </span>
                <span className="font-label text-[12px] text-on-surface-variant leading-tight">
                  {t('brand_subtitle')}
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded text-on-surface-variant hover:bg-surface-subtle"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 flex flex-col gap-1" aria-label="Navigation principale">
            {NAV_ITEMS.map(({ key, icon: Icon, labelKey }) => {
              const isActive = activeView === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleNavClick(key)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded text-start transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-primary-container text-primary font-medium'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="font-label text-[13px] truncate">{t(labelKey)}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                onOpenModal('settings');
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors duration-150 text-start cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="font-label text-[13px] truncate">{t('nav_settings')}</span>
            </button>
          </nav>
        </div>

        {/* Bottom User Profile */}
        <div className="p-3 border-t border-outline-subtle shrink-0">
          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="w-full flex items-center gap-3 px-2 py-2 rounded bg-surface-subtle hover:bg-surface-muted/60 transition-colors text-start cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0 font-label text-[12px] font-medium">
              {initials.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-label text-[13px] font-medium text-on-surface truncate">
                {db.settings.lawyerName}
              </p>
              <p className="font-label text-[12px] text-on-surface-variant truncate">
                {db.settings.roleLabel}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-surface border-b border-outline-subtle px-4 lg:px-7 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded border border-outline-subtle text-on-surface hover:bg-surface-subtle shrink-0"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {activeView === 'reports' ? (
              <span className="font-label text-[13px] font-medium text-on-surface-variant truncate">
                Analytique du cabinet · Exercice 2026
              </span>
            ) : (
              <div ref={searchRef} className="relative flex-1 min-w-0">
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 start-3 flex items-center text-on-surface-variant pointer-events-none"
                >
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder={t('search_placeholder')}
                  className="w-full rounded border border-outline-subtle bg-surface-subtle ps-9 pe-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors"
                />
                {searchFocused && searchQuery.trim() !== '' && (
                  <div className="absolute top-full start-0 end-0 mt-1.5 bg-surface border border-outline-subtle rounded-md shadow-md z-30 p-1.5 max-h-80 overflow-y-auto">
                    {searchResults.length > 0 ? (
                      searchResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            item.onSelect();
                            setSearchQuery('');
                            setSearchFocused(false);
                          }}
                          className="w-full text-start px-3 py-2 rounded hover:bg-surface-subtle transition-colors cursor-pointer"
                        >
                          <p className="font-body text-[13px] font-medium text-on-surface truncate">
                            {item.label}
                          </p>
                          <p className="font-body text-[12px] text-on-surface-variant truncate">
                            {item.sub}
                          </p>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-2 text-[13px] text-on-surface-variant">
                        {t('search_empty')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {activeView !== 'reports' && (
              <button
                type="button"
                onClick={() => onOpenModal(primaryAction.modal)}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {primaryAction.icon === 'upload' ? (
                  <Upload className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="font-label text-[13px] font-medium hidden sm:inline">
                  {primaryAction.label}
                </span>
              </button>
            )}

            {/* FR / AR Language Switcher */}
            <div
              className="inline-flex rounded border border-outline-subtle bg-surface-subtle p-0.5 shrink-0"
              role="group"
              aria-label="Langue"
            >
              <button
                type="button"
                onClick={() => setLang('fr')}
                className={`px-2 py-1 rounded-sm font-label text-[12px] font-medium transition-colors cursor-pointer ${
                  lang === 'fr'
                    ? 'bg-surface text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2 py-1 rounded-sm font-label text-[12px] font-medium transition-colors cursor-pointer ${
                  lang === 'ar'
                    ? 'bg-surface text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                AR
              </button>
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-outline-subtle bg-surface text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors cursor-pointer"
                aria-label={t('notifications')}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-primary" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 bg-surface border border-outline-subtle rounded-md shadow-md z-30 overflow-hidden">
                  <div className="px-4 py-3 border-b border-outline-subtle flex items-center justify-between gap-2">
                    <span className="font-title text-[14px] font-medium text-on-surface">
                      {t('notifications')}
                    </span>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
                      >
                        {unreadCount} {t('unread')}
                      </button>
                    ) : (
                      <span className="font-label text-[12px] text-on-surface-variant">
                        Tout lu
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-outline-subtle max-h-72 overflow-y-auto">
                    {db.notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          if (n.targetView) setActiveView(n.targetView);
                        }}
                        className={`w-full text-start p-3.5 hover:bg-surface-subtle transition-colors cursor-pointer ${
                          n.read ? 'opacity-70' : 'bg-primary-container/20'
                        }`}
                      >
                        <p className="font-label text-[13px] font-medium text-on-surface">
                          {n.title}
                        </p>
                        <p className="font-body text-[13px] text-on-surface-variant mt-0.5">
                          {n.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded border border-outline-subtle bg-surface hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              aria-label="Profil et paramètres"
            >
              <span className="w-6 h-6 rounded-full bg-primary-container text-primary flex items-center justify-center font-label text-[11px] font-medium">
                {initials.toUpperCase()}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" />
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto flex flex-col gap-7">
          {children}
        </main>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed bottom-5 end-5 z-50 bg-on-background text-surface px-4 py-2.5 rounded shadow-md font-label text-[13px] font-medium animate-toast-in"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
