import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ModuleCategory } from '../domain/types';

const CATEGORIES: ('Semua' | ModuleCategory)[] = [
  'Semua',
  'Auth & Keamanan',
  'Produktivitas',
  'Keuangan',
  'Organisasi & Tim',
  'Data & Inventaris',
  'Komunikasi',
  'Analitik & Laporan',
];

export const ModuleCatalogView: React.FC = () => {
  const { catalog, activeProject, toggleProjectModule, setActiveTab } = usePlatform();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Semua' | ModuleCategory>('Semua');
  const [selectedId, setSelectedId] = useState<string>(catalog[0]?.id ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((m) => {
      const catOk = category === 'Semua' || m.category === category;
      const queryOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [catalog, search, category]);

  const selectedModule =
    filtered.find((m) => m.id === selectedId) || filtered[0] || catalog[0];
  const isInstalled = selectedModule
    ? activeProject.selectedModuleIds.includes(selectedModule.id)
    : false;
  const catalogMap = useMemo(() => new Map(catalog.map((m) => [m.id, m])), [catalog]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Katalog Modul Modular
          </h1>
          <p className="text-sm text-slate-600">
            Seluruh modul dilengkapi metadata versi, dependensi, kompatibilitas lintas platform, kontrak API, dan status siklus persetujuan (PRD §9).
          </p>
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Cari modul di katalog"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau ID modul..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </section>

      {/* Interactive Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter kategori modul"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            role="tab"
            aria-selected={category === cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              category === cat
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Module List */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tidak ada modul yang sesuai kriteria pencarian.
            </div>
          ) : (
            filtered.map((mod) => {
              const installed = activeProject.selectedModuleIds.includes(mod.id);
              const isSelected = selectedModule?.id === mod.id;
              const isApproved =
                mod.lifecycleStatus === 'Published' && mod.approvalStatus === 'Approved';
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedId(mod.id)}
                  className={`w-full text-left px-5 py-4 transition-colors block ${
                    isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span>
                      {mod.category} · <span className="font-mono">v{mod.version}</span>
                    </span>
                    <span
                      className={`font-semibold ${
                        isApproved ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {mod.lifecycleStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold text-slate-900">{mod.name}</h2>
                    {installed && (
                      <span className="text-xs font-medium text-blue-700 shrink-0">
                        Aktif di proyek
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{mod.description}</p>
                </button>
              );
            })
          )}
        </section>

        {/* Right 6 Cols: Detailed Module Metadata Inspector */}
        {selectedModule && (
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono">{selectedModule.id}</span>
                <span>
                  {selectedModule.publisher} ·{' '}
                  <span className="font-mono">v{selectedModule.version}</span>
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{selectedModule.name}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedModule.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs font-semibold">
                  {selectedModule.lifecycleStatus === 'Published' &&
                  selectedModule.approvalStatus === 'Approved' ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <ShieldCheck className="w-4 h-4" />
                      Status: Published &amp; Approved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-amber-700">
                      <ShieldAlert className="w-4 h-4" />
                      Status: {selectedModule.lifecycleStatus} ({selectedModule.approvalStatus})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleProjectModule(activeProject.id, selectedModule.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap ${
                      isInstalled
                        ? 'text-red-700 bg-red-50 hover:bg-red-100'
                        : 'text-white bg-blue-700 hover:bg-blue-800'
                    }`}
                  >
                    {isInstalled ? (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        Lepas dari {activeProject.name}
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Pasang ke {activeProject.name}
                      </>
                    )}
                  </button>
                  {isInstalled && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('builder')}
                      className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                    >
                      Buka Builder
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-500">Platform Didukung</p>
                  <p className="text-slate-900 font-medium">
                    {selectedModule.supportedPlatforms.join(' · ')}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-slate-500">Dependensi Modul</p>
                  <p className="text-slate-900">
                    {selectedModule.dependencies.length > 0
                      ? selectedModule.dependencies
                          .map((d) => catalogMap.get(d)?.name ?? d)
                          .join(', ')
                      : 'Tidak ada dependensi eksternal'}
                  </p>
                </div>
              </div>

              {selectedModule.conflictsWith.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-red-700">Konflik Kompatibilitas</p>
                  <p className="text-red-800">
                    Tidak kompatibel dengan:{' '}
                    {selectedModule.conflictsWith
                      .map((c) => catalogMap.get(c)?.name ?? c)
                      .join(', ')}
                  </p>
                </div>
              )}

              <div className="space-y-1">
                <p className="font-semibold text-slate-500">Kontrak API &amp; Skema Data</p>
                <p className="font-mono text-slate-800">{selectedModule.apiContract}</p>
                <p className="text-slate-600">
                  Input: <span className="font-mono">{selectedModule.inputSchema.join(', ')}</span>
                </p>
                <p className="text-slate-600">
                  Output: <span className="font-mono">{selectedModule.outputSchema.join(', ')}</span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-slate-500">Izin Diperlukan &amp; Keamanan</p>
                <p className="font-mono text-slate-700">
                  {selectedModule.requiredPermissions.join(', ')}
                </p>
                <p className="text-slate-600 pt-0.5">{selectedModule.securityNote}</p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <p className="font-semibold text-slate-500">Riwayat Perubahan (Changelog)</p>
                {selectedModule.changelog.map((c, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <p>
                      <span className="font-mono font-semibold text-slate-800">v{c.version}</span> (
                      <span className="font-mono tabular-nums">{c.date}</span>): {c.notes}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
