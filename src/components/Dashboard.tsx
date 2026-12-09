import React from 'react';
import { NavigationTab } from '../types/optimization';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface DashboardProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  historyCount: number;
  activeProblemName: string;
  mobileMenuOpen: boolean;
  onSetMobileMenuOpen: (open: boolean) => void;
  children: React.ReactNode;
}

export const Dashboard: React.FC<DashboardProps> = ({
  activeTab,
  onSelectTab,
  historyCount,
  activeProblemName,
  mobileMenuOpen,
  onSetMobileMenuOpen,
  children,
}) => {
  return (
    <div className="dashboard-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        historyCount={historyCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => onSetMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileMenu={() => onSetMobileMenuOpen(true)}
          activeProblemName={activeProblemName}
        />

        <main className="flex-1 px-4 py-6 sm:px-7">
          <div className="mx-auto max-w-[1320px] space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
