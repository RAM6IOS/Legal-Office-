import { useMemo, useState } from 'react';
import { Search, UserPlus, X } from 'lucide-react';
import { ClientTypeBadge } from '../components/StatusBadge';
import type { ModalKey } from '../components/Layout';
import { formatDzd } from '../data/seed';
import { useLegalStore } from '../store/useLegalStore';
import type { Client, ClientType } from '../types/legal';

export function ClientsView({ onOpenModal }: { onOpenModal: (key: ModalKey) => void }) {
  const {
    db,
    t,
    selectedClientId,
    setSelectedClientId,
    openCaseByRef,
    setActiveView,
  } = useLegalStore();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Tous' | ClientType>('Tous');

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.clients.filter((c) => {
      const matchType = typeFilter === 'Tous' || c.type === typeFilter;
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q);
      return matchType && matchQ;
    });
  }, [db.clients, query, typeFilter]);

  const activeClient: Client | null = useMemo(
    () => db.clients.find((c) => c.id === selectedClientId) ?? null,
    [db.clients, selectedClientId]
  );

  const clientCaseCount = (name: string) =>
    db.cases.filter((cs) => cs.clientName === name).length;

  const activeClientCases = activeClient
    ? db.cases.filter((cs) => cs.clientName === activeClient.name)
    : [];
  const activeClientDocs = activeClient
    ? db.documents.filter((d) => d.clientName === activeClient.name)
    : [];
  const activeClientPayments = activeClient
    ? db.payments.filter((p) => p.clientName === activeClient.name)
    : [];

  const billedSum = activeClientCases.reduce((sum, cs) => sum + cs.agreedFees, 0);
  const paidSum =
    activeClientPayments
      .filter((p) => p.status === 'Payé')
      .reduce((sum, p) => sum + p.amount, 0) +
    activeClientPayments
      .filter((p) => p.status === 'Partiel')
      .reduce((sum, p) => sum + p.amount, 0);
  const dueSum = Math.max(0, billedSum - paidSum);

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] font-semibold tracking-[-0.4px] leading-8 text-on-background">
            {t('clients_title')}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant mt-1">
            {t('clients_sub')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenModal('new-client')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium whitespace-nowrap cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('btn_new_client')}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-outline-subtle rounded-md p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 start-3 flex items-center text-on-surface-variant pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer par nom, téléphone ou e-mail..."
            className="w-full rounded border border-outline-subtle bg-surface-subtle ps-9 pe-3 py-1.5 text-[13px] focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(['Tous', 'Particulier', 'Entreprise'] as const).map((tVal) => {
            const active = typeFilter === tVal;
            const label =
              tVal === 'Tous'
                ? `Tous (${db.clients.length})`
                : tVal === 'Particulier'
                  ? 'Particuliers'
                  : 'Entreprises';
            return (
              <button
                key={tVal}
                type="button"
                onClick={() => setTypeFilter(tVal)}
                className={`px-3 py-1.5 rounded font-label text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-container text-primary'
                    : 'border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clients Table */}
      <section className="bg-surface border border-outline-subtle rounded-md overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-surface-subtle border-b border-outline-subtle">
              <tr>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Nom complet
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Type de client
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Téléphone
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Adresse e-mail
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Dossiers
                </th>
                <th scope="col" className="px-5 py-3 text-start font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Date d’ajout
                </th>
                <th scope="col" className="px-5 py-3 text-end font-label text-[12px] font-medium text-on-surface-variant uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-subtle">
              {filteredClients.length > 0 ? (
                filteredClients.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedClientId(c.id)}
                    className="hover:bg-surface-subtle cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-body text-[14px] font-medium text-on-surface">
                      {c.name}
                    </td>
                    <td className="px-5 py-3.5">
                      <ClientTypeBadge type={c.type} />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {c.phone}
                    </td>
                    <td className="px-5 py-3.5 font-body text-[13px] text-on-surface-variant">
                      {c.email}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-on-surface tabular-nums">
                      {clientCaseCount(c.name)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {c.addedDate}
                    </td>
                    <td className="px-5 py-3.5 text-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedClientId(c.id);
                        }}
                        className="px-2.5 py-1 rounded border border-outline-subtle font-label text-[12px] font-medium text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                      >
                        Profil
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center font-body text-[13px] text-on-surface-variant"
                  >
                    Aucun client ne correspond à votre recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Client Profile Slide-over Drawer */}
      {activeClient && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 flex justify-end"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedClientId(null)}
        >
          <div
            className="bg-surface w-full max-w-2xl min-h-screen overflow-y-auto shadow-xl border-s border-outline-subtle flex flex-col animate-drawer-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-outline-subtle flex items-center justify-between sticky top-0 bg-surface z-10">
              <div>
                <div className="mb-1">
                  <ClientTypeBadge type={activeClient.type} />
                </div>
                <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                  {activeClient.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClientId(null)}
                className="p-2 rounded border border-outline-subtle text-on-surface-variant hover:bg-surface-subtle cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-6">
              {/* Personal & Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded bg-surface-subtle border border-outline-subtle">
                  <h3 className="font-title text-[14px] font-medium text-on-surface mb-2">
                    Informations personnelles
                  </h3>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {activeClient.identifier}
                  </p>
                  <p className="font-body text-[13px] text-on-surface-variant mt-1">
                    {activeClient.address}
                  </p>
                </div>
                <div className="p-4 rounded bg-surface-subtle border border-outline-subtle">
                  <h3 className="font-title text-[14px] font-medium text-on-surface mb-2">
                    Coordonnées
                  </h3>
                  <p className="font-mono text-[12px] text-on-surface tabular-nums">
                    {activeClient.phone}
                  </p>
                  <p className="font-body text-[13px] text-on-surface-variant mt-1">
                    {activeClient.email}
                  </p>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded border border-outline-subtle">
                  <p className="font-label text-[12px] text-on-surface-variant">Total facturé</p>
                  <p className="font-mono text-[15px] font-semibold text-on-surface tabular-nums mt-1">
                    {formatDzd(billedSum)}
                  </p>
                </div>
                <div className="p-3.5 rounded border border-outline-subtle">
                  <p className="font-label text-[12px] text-on-surface-variant">Encaissé</p>
                  <p className="font-mono text-[15px] font-semibold text-success tabular-nums mt-1">
                    {formatDzd(paidSum)}
                  </p>
                </div>
                <div className="p-3.5 rounded border border-outline-subtle">
                  <p className="font-label text-[12px] text-on-surface-variant">Reste dû</p>
                  <p className="font-mono text-[15px] font-semibold text-warning tabular-nums mt-1">
                    {formatDzd(dueSum)}
                  </p>
                </div>
              </div>

              {/* Associated Cases */}
              <div>
                <h3 className="font-title text-[15px] font-semibold text-on-surface mb-2">
                  Dossiers juridiques associés
                </h3>
                <div className="divide-y divide-outline-subtle border border-outline-subtle rounded-md overflow-hidden">
                  {activeClientCases.length > 0 ? (
                    activeClientCases.map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => {
                          setSelectedClientId(null);
                          openCaseByRef(cs.ref);
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 hover:bg-surface-subtle text-start cursor-pointer"
                      >
                        <span className="font-body text-[13px] text-on-surface">
                          <span className="font-mono text-[12px] text-primary me-1.5">{cs.ref}</span>
                          · {cs.subject} ({cs.court})
                        </span>
                        <span className="font-label text-[12px] font-medium text-primary shrink-0">
                          Ouvrir
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="px-4 py-3 font-body text-[13px] text-on-surface-variant">
                      Aucun dossier associé pour le moment.
                    </p>
                  )}
                </div>
              </div>

              {/* Previous Appointments & Documents */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-outline-subtle rounded-md p-4">
                  <h3 className="font-title text-[14px] font-medium text-on-surface mb-2">
                    Rendez-vous précédents
                  </h3>
                  {activeClient.appointments.length > 0 ? (
                    <ul className="flex flex-col gap-2 text-[13px] text-on-surface-variant">
                      {activeClient.appointments.map((apt) => (
                        <li key={apt}>{apt}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-on-surface-variant">Aucun rendez-vous passé.</p>
                  )}
                </div>
                <div className="border border-outline-subtle rounded-md p-4">
                  <h3 className="font-title text-[14px] font-medium text-on-surface mb-2">
                    Documents
                  </h3>
                  {activeClientDocs.length > 0 ? (
                    <ul className="flex flex-col gap-2 text-[13px] text-primary">
                      {activeClientDocs.map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedClientId(null);
                              setActiveView('documents');
                            }}
                            className="hover:underline text-start cursor-pointer"
                          >
                            {d.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13px] text-on-surface-variant">Aucun document lié.</p>
                  )}
                </div>
              </div>

              {/* Activity History */}
              <div>
                <h3 className="font-title text-[14px] font-medium text-on-surface mb-2">
                  Historique d’activité
                </h3>
                <div className="border-s-2 border-outline-subtle ps-4 flex flex-col gap-3 text-[13px]">
                  {activeClient.history.map((h, i) => (
                    <div key={`${h.date}-${i}`}>
                      <span className="font-medium text-on-surface font-mono text-[12px]">
                        {h.date}
                      </span>{' '}
                      <span className="text-on-surface-variant">— {h.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
