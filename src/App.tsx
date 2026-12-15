import React, { useState } from 'react';
import {
  Bot,
  Boxes,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { NavTab } from './domain/types';
import { DashboardView } from './views/DashboardView';
import { ProjectsView } from './views/ProjectsView';
import { AgentStudioView } from './views/AgentStudioView';
import { AppBuilderView } from './views/AppBuilderView';
import { ModuleCatalogView } from './views/ModuleCatalogView';
import { SupportAgentView } from './views/SupportAgentView';
import { AutonomousDevView } from './views/AutonomousDevView';
import { WorkspaceSettingsView } from './views/WorkspaceSettingsView';
import { ErrorBoundary } from './components/ErrorBoundary';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Proyek & Aplikasi', icon: FolderKanban },
    { id: 'agents', label: 'AI Studio Agent', icon: Sparkles },
    { id: 'builder', label: 'App Builder', icon: Wrench },
    { id: 'catalog', label: 'Katalog Modul', icon: Boxes },
    { id: 'support', label: 'Support Agent', icon: LifeBuoy },
    { id: 'autonomous', label: 'Autonomous Dev', icon: Bot },
    { id: 'settings', label: 'Pengaturan & Audit', icon: Settings },
  ];

const PlatformShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    activeWorkspace,
    activeProject,
    currentUserName,
    currentRole,
    unreadNotificationCount,
    bannerMessage,
    clearBanner,
    setAgentSubTab,
  } = usePlatform();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Dashboard';

  const handleSelectNav = (id: NavTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Fixed Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap"
          >
            ModulAI
          </button>
        </div>

        <nav aria-label="Navigasi utama platform" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'settings' && unreadNotificationCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-1 text-xs">
          <p className="font-semibold text-slate-900 truncate">{currentUserName}</p>
          <p className="text-slate-500 truncate inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>{currentRole}</span>
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[80vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                ModulAI
              </span>
              <button
                type="button"
                aria-label="Tutup menu navigasi"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-600 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Navigasi mobile" className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Contextual Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 min-w-0 truncate">
              <span className="hidden sm:inline truncate">{activeWorkspace.name}</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-900 truncate">{currentNavLabel}</span>
              {activeTab === 'builder' && (
                <>
                  <span className="hidden md:inline text-slate-300">/</span>
                  <span className="hidden md:inline text-slate-600 truncate">
                    {activeProject.name}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setAgentSubTab('solution');
                setActiveTab('agents');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Buat dengan AI
            </button>
          </div>
        </header>

        {/* Action Feedback Banner */}
        {bannerMessage && (
          <div
            role="status"
            className={`px-4 sm:px-6 lg:px-8 py-2.5 text-xs flex items-center justify-between gap-4 border-b ${
              bannerMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : bannerMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            <p className="font-medium">{bannerMessage.text}</p>
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              onClick={clearBanner}
              className="text-current opacity-70 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'projects' && <ProjectsView />}
          {activeTab === 'agents' && <AgentStudioView />}
          {activeTab === 'builder' && <AppBuilderView />}
          {activeTab === 'catalog' && <ModuleCatalogView />}
          {activeTab === 'support' && <SupportAgentView />}
          {activeTab === 'autonomous' && <AutonomousDevView />}
          {activeTab === 'settings' && <WorkspaceSettingsView />}
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <PlatformProvider>
        <PlatformShell />
      </PlatformProvider>
    </ErrorBoundary>
  );
}

export default App;
