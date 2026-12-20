import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { ModalShell } from '../components/Modals';
import { LAWYERS } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type { HearingEvent } from '../types/legal';
import { formatIsoToFr } from './DashboardView';

type CalViewMode = 'month' | 'week' | 'list';

const MONTH_NAMES = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const WEEKDAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export function HearingsAgendaView({ initialMode = 'month' }: { initialMode?: CalViewMode }) {
  const { db, t, openCaseByRef, deleteHearing, showToast } = useLegalStore();

  const [mode, setMode] = useState<CalViewMode>(initialMode);
  const [lawyerFilter, setLawyerFilter] = useState<string>('Tous');
  const [activeMonth, setActiveMonth] = useState(11); // December (0-indexed)
  const [activeYear, setActiveYear] = useState(2026);
  const [selectedEvent, setSelectedEvent] = useState<HearingEvent | null>(null);

  const filteredEvents = useMemo(() => {
    return db.hearings.filter((e) => lawyerFilter === 'Tous' || e.lawyer === lawyerFilter);
  }, [db.hearings, lawyerFilter]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(activeYear, activeMonth, 1).getDay();
    const daysInMonth = new Date(activeYear, activeMonth + 1, 0).getDate();
    const prevMonthDays = new Date(activeYear, activeMonth, 0).getDate();

    const cells: {
      iso: string;
      day: number;
      inMonth: boolean;
      isWeekend: boolean;
      isToday: boolean;
    }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = activeMonth === 0 ? 11 : activeMonth - 1;
      const py = activeMonth === 0 ? activeYear - 1 : activeYear;
      const iso = `${py}-${String(pm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d, inMonth: false, isWeekend: false, isToday: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(activeYear, activeMonth, d).getDay();
      const iso = `${activeYear}-${String(activeMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        iso,
        day: d,
        inMonth: true,
        isWeekend: dow === 5 || dow === 6, // Fri/Sat Algerian weekend
        isToday: iso === '2026-12-20',
      });
    }

    while (cells.length % 7 !== 0) {
      const d = cells.length - (firstDay + daysInMonth) + 1;
      const nm = activeMonth === 11 ? 0 : activeMonth + 1;
      const ny = activeMonth === 11 ? activeYear + 1 : activeYear;
      const iso = `${ny}-${String(nm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d, inMonth: false, isWeekend: false, isToday: false });
    }

    return cells;
  }, [activeMonth, activeYear]);

  const handlePrevMonth = () => {
    if (activeMonth === 0) {
      setActiveMonth(11);
      setActiveYear((y) => y - 1);
    } else {
      setActiveMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (activeMonth === 11) {
      setActiveMonth(0);
      setActiveYear((y) => y + 1);
    } else {
      setActiveMonth((m) => m + 1);
    }
  };

  const eventsByDay = useMemo(() => {
    const map = new Map<string, HearingEvent[]>();
    filteredEvents.forEach((ev) => {
      const arr = map.get(ev.dateIso) ?? [];
      arr.push(ev);
      map.set(ev.dateIso, arr);
    });
    return map;
  }, [filteredEvents]);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('hearings_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('hearings_sub')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={lawyerFilter}
            onChange={(e) => setLawyerFilter(e.target.value)}
            className="rounded border border-outline-subtle bg-surface px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
          >
            <option value="Tous">Tous les avocats</option>
            {LAWYERS.filter((l) => l !== 'Secrétariat').map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <div className="inline-flex rounded border border-outline-subtle bg-surface p-0.5">
            {(
              [
                ['month', 'Mensuel'],
                ['week', 'Hebdo'],
                ['list', 'Liste'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`px-2.5 py-1.5 rounded-sm font-label text-[12px] font-medium transition-colors cursor-pointer ${
                  mode === k
                    ? 'bg-primary-container text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Calendar / Agenda Area (8 cols) */}
        <div className="lg:col-span-8 bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-outline-subtle flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-title text-[15px] font-semibold text-on-surface">
                {MONTH_NAMES[activeMonth]} {activeYear}
              </h2>
              {mode === 'month' && (
                <div className="flex items-center gap-1 ms-1">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1 rounded hover:bg-surface-subtle text-on-surface-variant cursor-pointer"
                    aria-label="Mois précédent"
                  >
                    <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1 rounded hover:bg-surface-subtle text-on-surface-variant cursor-pointer"
                    aria-label="Mois suivant"
                  >
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 text-[12px] font-label">
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-primary" /> Audience
              </span>
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-error" /> Suivi en retard
              </span>
            </div>
          </div>

          {mode === 'month' && (
            <div className="p-4">
              <div className="grid grid-cols-7 gap-1 text-center font-label text-[12px] font-medium text-on-surface-variant mb-2">
                {WEEKDAYS.map((wd) => (
                  <div key={wd}>{wd}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 text-[13px]">
                {calendarCells.map((cell) => {
                  const dayEvents = eventsByDay.get(cell.iso) ?? [];
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-14 sm:min-h-20 p-1.5 rounded border flex flex-col gap-1 ${
                        cell.isToday
                          ? 'border-2 border-primary bg-primary-container/20 font-medium'
                          : cell.inMonth && !cell.isWeekend
                            ? 'border-outline-subtle bg-surface'
                            : 'border-outline-subtle bg-surface-subtle text-on-surface-variant'
                      }`}
                    >
                      <span className="tabular-nums text-[12px]">{cell.day}</span>
                      {dayEvents.map((ev) => {
                        const chipStyle = ev.overdue
                          ? 'bg-error-container text-on-error-container'
                          : ev.kind === 'conciliation'
                            ? 'bg-info-container text-on-info-container'
                            : 'bg-primary-container text-primary';
                        const dotColor = ev.overdue
                          ? 'bg-error'
                          : ev.kind === 'conciliation'
                            ? 'bg-info'
                            : 'bg-primary';
                        const shortCourt = ev.court
                          .replace(/^Tribunal de\s+/i, '')
                          .replace(/^Cour d'/i, '');
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={`flex items-center gap-1 w-full text-start px-1 py-0.5 rounded-sm font-label text-[11px] font-medium cursor-pointer hover:opacity-85 transition-opacity ${chipStyle}`}
                            title={`${ev.time} ${ev.court} — ${ev.clientName}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 sm:hidden ${dotColor}`} />
                            <span className="hidden sm:inline truncate">
                              {ev.overdue ? 'Suivi retard' : `${ev.time} ${shortCourt}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'week' && (
            <div className="p-5 flex flex-col gap-3">
              {filteredEvents.filter((e) => !e.overdue).length > 0 ? (
                filteredEvents
                  .filter((e) => !e.overdue)
                  .map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="p-3.5 rounded border border-outline-subtle flex items-center justify-between gap-3 hover:border-primary text-start transition-colors cursor-pointer"
                    >
                      <div>
                        <p className="font-mono text-[12px] font-medium text-primary tabular-nums">
                          {formatIsoToFr(ev.dateIso)} · {ev.time}
                        </p>
                        <p className="font-body text-[14px] font-medium text-on-surface mt-0.5">
                          {ev.court} — {ev.clientName}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-sm font-label text-[12px] font-medium shrink-0 ${
                          ev.kind === 'conciliation'
                            ? 'bg-info-container text-on-info-container'
                            : 'bg-primary-container text-primary'
                        }`}
                      >
                        {ev.kind === 'conciliation' ? 'Conciliation' : 'Audience'}
                      </span>
                    </button>
                  ))
              ) : (
                <p className="text-[13px] text-on-surface-variant text-center py-6">
                  Aucune audience cette semaine pour cet avocat.
                </p>
              )}
            </div>
          )}

          {mode === 'list' && (
            <div className="p-4 flex flex-col gap-2.5">
              {filteredEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  className={`p-3.5 rounded border text-start transition-colors cursor-pointer ${
                    ev.overdue
                      ? 'border-error/40 bg-error-container/20'
                      : 'border-outline-subtle hover:border-primary'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[12px] font-medium tabular-nums ${
                        ev.overdue ? 'text-error' : 'text-primary'
                      }`}
                    >
                      {formatIsoToFr(ev.dateIso)} · {ev.time}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-sm font-label text-[12px] font-medium ${
                        ev.overdue
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-info-container text-on-info-container'
                      }`}
                    >
                      {ev.overdue ? 'Suivi en retard' : 'À venir'}
                    </span>
                  </div>
                  <p className="font-body text-[14px] font-medium text-on-surface mt-1">
                    {ev.clientName}
                  </p>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {ev.court} · {ev.caseRef}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Hearings & Overdue Sidebar (4 cols) */}
        <section className="lg:col-span-4 bg-surface border border-outline-subtle rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-[15px] font-semibold text-on-surface">
            Liste des audiences à venir
          </h2>
          <div className="flex flex-col gap-3">
            {filteredEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedEvent(ev)}
                className={`p-3.5 rounded border text-start transition-colors cursor-pointer ${
                  ev.overdue
                    ? 'border-error/40 bg-error-container/20'
                    : 'border-outline-subtle hover:border-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[12px] font-medium tabular-nums ${
                      ev.overdue ? 'text-error' : 'text-primary'
                    }`}
                  >
                    {formatIsoToFr(ev.dateIso)} · {ev.time}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-sm font-label text-[12px] font-medium shrink-0 ${
                      ev.overdue
                        ? 'bg-error-container text-on-error-container'
                        : 'bg-info-container text-on-info-container'
                    }`}
                  >
                    {ev.overdue ? 'Suivi en retard' : 'À venir'}
                  </span>
                </div>
                <p className="font-body text-[14px] font-medium text-on-surface mt-1">
                  {ev.clientName}
                </p>
                <p className="font-body text-[13px] text-on-surface-variant">
                  {ev.court} · {ev.caseRef}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <ModalShell
          title={selectedEvent.eventType}
          onClose={() => setSelectedEvent(null)}
          maxWidth="max-w-md"
        >
          <div className="p-5 flex flex-col gap-4">
            <dl className="flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Date et heure</dt>
                <dd className="font-mono text-[12px] text-on-surface tabular-nums">
                  {formatIsoToFr(selectedEvent.dateIso)} · {selectedEvent.time}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Client</dt>
                <dd className="font-medium text-on-surface">{selectedEvent.clientName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Référence dossier</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => {
                      const ref = selectedEvent.caseRef;
                      setSelectedEvent(null);
                      openCaseByRef(ref);
                    }}
                    className="font-mono text-[12px] text-primary hover:underline cursor-pointer"
                  >
                    {selectedEvent.caseRef}
                  </button>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Juridiction</dt>
                <dd className="text-on-surface">{selectedEvent.court}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Avocat</dt>
                <dd className="text-on-surface">{selectedEvent.lawyer}</dd>
              </div>
            </dl>

            <div className="p-3 rounded bg-surface-subtle border border-outline">
              <p className="font-label text-[12px] font-medium text-on-surface mb-1">
                Notes internes
              </p>
              <p className="font-body text-[13px] text-on-surface-subtle">
                {selectedEvent.notes}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-subtle">
              <button
                type="button"
                onClick={() => {
                  deleteHearing(selectedEvent.id);
                  setSelectedEvent(null);
                  showToast('Audience supprimée.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-subtle text-[12px] font-medium text-error hover:bg-error-container/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Supprimer</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded bg-primary text-on-primary font-label text-[13px] font-medium cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </>
  );
}
