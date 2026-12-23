/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Layout, type ModalKey } from './components/Layout';
import { GlobalModals } from './components/Modals';
import { LegalProvider, useLegalStore } from './store/useLegalStore';
import { BillingView } from './views/BillingView';
import { CasesView } from './views/CasesView';
import { ClientsView } from './views/ClientsView';
import { ConsultationsView } from './views/ConsultationsView';
import { DashboardView } from './views/DashboardView';
import { DocumentsView } from './views/DocumentsView';
import { HearingsAgendaView } from './views/HearingsAgendaView';
import { ReportsView } from './views/ReportsView';
import { TasksView } from './views/TasksView';

function LegalAppShell() {
  const { activeView } = useLegalStore();
  const [activeModal, setActiveModal] = useState<ModalKey | null>(null);

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'clients':
        return <ClientsView onOpenModal={setActiveModal} />;
      case 'consultations':
        return <ConsultationsView onOpenModal={setActiveModal} />;
      case 'cases':
        return <CasesView onOpenModal={setActiveModal} />;
      case 'hearings':
        return <HearingsAgendaView key="hearings" initialMode="month" />;
      case 'agenda':
        return <HearingsAgendaView key="agenda" initialMode="week" />;
      case 'tasks':
        return <TasksView onOpenModal={setActiveModal} />;
      case 'documents':
        return <DocumentsView />;
      case 'billing':
        return <BillingView />;
      case 'reports':
        return <ReportsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <Layout onOpenModal={setActiveModal}>
      {renderView()}
      <GlobalModals activeModal={activeModal} onClose={() => setActiveModal(null)} />
    </Layout>
  );
}

export default function App() {
  return (
    <LegalProvider>
      <LegalAppShell />
    </LegalProvider>
  );
}
