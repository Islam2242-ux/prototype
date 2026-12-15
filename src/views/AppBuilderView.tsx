import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Monitor,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Wrench,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { validateModuleSelection } from '../domain/platformEngine';
import { UIThemeConfig } from '../domain/types';

type PreviewDevice = 'mobile' | 'tablet' | 'desktop';
type EditorPane = 'modules' | 'config' | 'navigation' | 'theme' | 'versions';

const ACCENT_MAP: Record<
  UIThemeConfig['accentColor'],
  { primaryBg: string; primaryText: string; softBg: string; label: string }
> = {
  cobalt: {
    primaryBg: 'bg-blue-700',
    primaryText: 'text-blue-700',
    softBg: 'bg-blue-50',
    label: 'Cobalt Blue',
  },
  emerald: {
    primaryBg: 'bg-emerald-700',
    primaryText: 'text-emerald-700',
    softBg: 'bg-emerald-50',
    label: 'Emerald',
  },
  slate: {
    primaryBg: 'bg-slate-900',
    primaryText: 'text-slate-900',
    softBg: 'bg-slate-100',
    label: 'Graphite Slate',
  },
  amber: {
    primaryBg: 'bg-amber-700',
    primaryText: 'text-amber-700',
    softBg: 'bg-amber-50',
    label: 'Warm Amber',
  },
};

export const AppBuilderView: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    catalog,
    toggleProjectModule,
    autoFixProjectDependencies,
    updateModuleConfig,
    updateNavigationItems,
    updateUiTheme,
    saveApplicationVersion,
    restoreApplicationVersion,
  } = usePlatform();

  const [editorPane, setEditorPane] = useState<EditorPane>('modules');
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [previewModuleId, setPreviewModuleId] = useState<string>(
    activeProject.selectedModuleIds[0] || ''
  );
  const [versionSummary, setVersionSummary] = useState('');

  const catalogMap = useMemo(() => new Map(catalog.map((m) => [m.id, m])), [catalog]);
  const validation = useMemo(
    () =>
      validateModuleSelection(
        activeProject.selectedModuleIds,
        activeProject.targetPlatforms,
        catalog
      ),
    [activeProject.selectedModuleIds, activeProject.targetPlatforms, catalog]
  );

  const visibleNav = useMemo(
    () =>
      [...activeProject.navigationItems]
        .filter((n) => n.visible)
        .sort((a, b) => a.order - b.order),
    [activeProject.navigationItems]
  );

  const currentPreviewModId =
    visibleNav.find((n) => n.moduleId === previewModuleId)?.moduleId ||
    visibleNav[0]?.moduleId ||
    activeProject.selectedModuleIds[0] ||
    '';
  const currentPreviewModule = catalogMap.get(currentPreviewModId);
  const themeStyle = ACCENT_MAP[activeProject.uiTheme.accentColor] || ACCENT_MAP.cobalt;

  const moveNav = (index: number, delta: -1 | 1) => {
    const sorted = [...activeProject.navigationItems].sort((a, b) => a.order - b.order);
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    const swapped = [...sorted];
    const tmp = swapped[index];
    swapped[index] = swapped[target];
    swapped[target] = tmp;
    updateNavigationItems(
      activeProject.id,
      swapped.map((item, idx) => ({ ...item, order: idx }))
    );
  };

  const toggleNavVisibility = (navId: string) => {
    updateNavigationItems(
      activeProject.id,
      activeProject.navigationItems.map((n) =>
        n.id === navId ? { ...n, visible: !n.visible } : n
      )
    );
  };

  const handleSaveVersion = (e: React.FormEvent) => {
    e.preventDefault();
    saveApplicationVersion(
      activeProject.id,
      versionSummary || `Pembaruan konfigurasi (${activeProject.selectedModuleIds.length} modul)`,
      'minor'
    );
    setVersionSummary('');
  };

  return (
    <div className="space-y-6">
      {/* Top Builder Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Application Builder · Versi aktif <span className="font-mono">v{activeProject.currentVersion}</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {activeProject.name}
          </h1>
          <p className="text-xs text-slate-600">
            UI dihasilkan dari UI Schema modul yang tervalidasi. Uji responsivitas lintas perangkat sebelum menyimpan versi baru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <select
            aria-label="Pilih proyek untuk App Builder"
            value={activeProject.id}
            onChange={(e) => setActiveProjectId(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-900"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (v{p.currentVersion})
              </option>
            ))}
          </select>

          <form onSubmit={handleSaveVersion} className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Ringkasan versi aplikasi"
              value={versionSummary}
              onChange={(e) => setVersionSummary(e.target.value)}
              placeholder="Catatan perubahan versi..."
              className="w-44 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan Versi Baru
            </button>
          </form>
        </div>
      </section>

      {/* Live Structural Validation Strip */}
      <section
        aria-label="Status validasi aplikasi"
        className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
          validation.isValid
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
            : 'bg-red-50/70 border-red-200 text-red-900'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            {validation.isValid ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Validasi Struktur Lolos ({activeProject.selectedModuleIds.length} modul ·{' '}
                {validation.aggregatedPermissions.length} izin teragregasi)
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-red-700" />
                Ditemukan {validation.errors.length} Error Validasi Kompatibilitas / Dependensi
              </>
            )}
          </div>
          {!validation.isValid && (
            <ul className="list-disc pl-5 space-y-0.5 text-red-800">
              {validation.errors.map((err, i) => (
                <li key={i}>{err.message}</li>
              ))}
            </ul>
          )}
          {validation.warnings.length > 0 && (
            <p className="text-amber-800">
              Peringatan platform: {validation.warnings.map((w) => w.message).join(' · ')}
            </p>
          )}
        </div>

        {!validation.isValid && (
          <button
            type="button"
            onClick={() => autoFixProjectDependencies(activeProject.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3.5 h-3.5" />
            Perbaiki Dependensi Otomatis
          </button>
        )}
      </section>

      {/* 2-Column Split: Left Configuration Editor | Right Live Cross-Platform Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols: Editor Tabs */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div
            role="tablist"
            aria-label="Panel editor App Builder"
            className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-2 pt-2 gap-1"
          >
            {(
              [
                ['modules', 'Modul'],
                ['config', 'Konfigurasi'],
                ['navigation', 'Navigasi'],
                ['theme', 'Tema UI'],
                ['versions', `Versi (${activeProject.versions.length})`],
              ] as [EditorPane, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={editorPane === key}
                type="button"
                onClick={() => setEditorPane(key)}
                className={`px-3 py-2 text-xs font-semibold rounded-t-md border-b-2 transition-colors whitespace-nowrap ${
                  editorPane === key
                    ? 'border-blue-700 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-5 max-h-[600px] overflow-y-auto space-y-4">
            {/* Pane 1: Modules */}
            {editorPane === 'modules' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Aktifkan atau nonaktifkan modul dari katalog. Dependensi dan status persetujuan divalidasi otomatis secara real-time.
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {catalog.map((mod) => {
                    const installed = activeProject.selectedModuleIds.includes(mod.id);
                    const isPublished =
                      mod.lifecycleStatus === 'Published' && mod.approvalStatus === 'Approved';
                    return (
                      <div
                        key={mod.id}
                        className="p-3 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-semibold text-slate-900">{mod.name}</span>
                            <span className="font-mono text-slate-400">v{mod.version}</span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {mod.category} ·{' '}
                            <span className={isPublished ? 'text-emerald-700' : 'text-amber-700'}>
                              {mod.lifecycleStatus}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={installed ? `Lepas modul ${mod.name}` : `Tambah modul ${mod.name}`}
                          onClick={() => toggleProjectModule(activeProject.id, mod.id)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                            installed
                              ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {installed ? 'Terpasang' : 'Tambah'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pane 2: Module Configurations */}
            {editorPane === 'config' && (
              <div className="space-y-5">
                {activeProject.selectedModuleIds.map((modId) => {
                  const mod = catalogMap.get(modId);
                  if (!mod || mod.configSchema.length === 0) return null;
                  const currentCfg = activeProject.moduleConfigs[modId] || {};
                  return (
                    <div key={modId} className="space-y-3 pb-4 border-b border-slate-100 last:border-b-0">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{mod.name}</h3>
                        <p className="text-xs text-slate-500 font-mono">{mod.apiContract}</p>
                      </div>
                      {mod.configSchema.map((field) => {
                        const val = currentCfg[field.key] ?? field.defaultValue;
                        return (
                          <div key={field.key} className="space-y-1">
                            <label className="block text-xs font-medium text-slate-700">
                              {field.label}
                            </label>
                            {field.type === 'boolean' ? (
                              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(val)}
                                  onChange={(e) =>
                                    updateModuleConfig(
                                      activeProject.id,
                                      modId,
                                      field.key,
                                      e.target.checked
                                    )
                                  }
                                  className="rounded border-slate-300 text-blue-700"
                                />
                                {field.description}
                              </label>
                            ) : field.type === 'select' ? (
                              <select
                                value={String(val)}
                                onChange={(e) =>
                                  updateModuleConfig(
                                    activeProject.id,
                                    modId,
                                    field.key,
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                              >
                                {field.options?.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={field.type === 'number' ? 'number' : 'text'}
                                value={String(val)}
                                onChange={(e) =>
                                  updateModuleConfig(
                                    activeProject.id,
                                    modId,
                                    field.key,
                                    field.type === 'number'
                                      ? Number(e.target.value)
                                      : e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pane 3: Navigation Builder */}
            {editorPane === 'navigation' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Atur urutan layar dan visibilitas menu navigasi yang akan tampil pada pratinjau aplikasi pengguna.
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {[...activeProject.navigationItems]
                    .sort((a, b) => a.order - b.order)
                    .map((nav, idx, arr) => (
                      <div key={nav.id} className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {nav.label}
                          </p>
                          <p className="text-xs font-mono text-slate-400">{nav.route}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Geser ${nav.label} ke atas`}
                            disabled={idx === 0}
                            onClick={() => moveNav(idx, -1)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Geser ${nav.label} ke bawah`}
                            disabled={idx === arr.length - 1}
                            onClick={() => moveNav(idx, 1)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Ubah visibilitas ${nav.label}`}
                            onClick={() => toggleNavVisibility(nav.id)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
                          >
                            {nav.visible ? (
                              <Eye className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Pane 4: UI Theme Configuration */}
            {editorPane === 'theme' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="ui-app-title" className="block text-xs font-medium text-slate-700">
                    Judul Aplikasi pada Preview
                  </label>
                  <input
                    id="ui-app-title"
                    type="text"
                    value={activeProject.uiTheme.appTitle}
                    onChange={(e) => updateUiTheme(activeProject.id, { appTitle: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ui-app-tagline" className="block text-xs font-medium text-slate-700">
                    Subjudul Singkat
                  </label>
                  <input
                    id="ui-app-tagline"
                    type="text"
                    value={activeProject.uiTheme.tagline}
                    onChange={(e) => updateUiTheme(activeProject.id, { tagline: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">Warna Aksen Utama</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(ACCENT_MAP) as UIThemeConfig['accentColor'][]).map((colorKey) => (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => updateUiTheme(activeProject.id, { accentColor: colorKey })}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                          activeProject.uiTheme.accentColor === colorKey
                            ? 'border-blue-700 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {ACCENT_MAP[colorKey].label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ui-layout-mode" className="block text-xs font-medium text-slate-700">
                    Pola Tata Letak Navigasi
                  </label>
                  <select
                    id="ui-layout-mode"
                    value={activeProject.uiTheme.layoutMode}
                    onChange={(e) =>
                      updateUiTheme(activeProject.id, {
                        layoutMode: e.target.value as UIThemeConfig['layoutMode'],
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="sidebar">Sidebar Desktop / Drawer Mobile</option>
                    <option value="tabs">Top Tabs Navigasi Horizontal</option>
                    <option value="compact">Ringkas Fokus Konten</option>
                  </select>
                </div>
              </div>
            )}

            {/* Pane 5: Application Version History */}
            {editorPane === 'versions' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Setiap snapshot versi dapat ditinjau ulang dan dipulihkan kapan saja (PRD §10.4).
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {activeProject.versions.map((ver) => (
                    <div key={ver.version} className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <History className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono font-semibold text-slate-900">
                            v{ver.version}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {ver.createdAt}
                          </span>
                        </div>
                        {ver.version !== activeProject.currentVersion ? (
                          <button
                            type="button"
                            onClick={() => restoreApplicationVersion(activeProject.id, ver.version)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Pulihkan
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-emerald-700">Versi Aktif</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700">{ver.summary}</p>
                      <p className="text-xs text-slate-500">
                        Oleh {ver.authorName} · {ver.selectedModuleIds.length} modul
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right 7 Cols: Interactive Cross-Platform Application Preview */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Pratinjau Interaktif
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Uji navigasi &amp; layar setiap modul aktif.
              </p>
            </div>
            <div
              role="group"
              aria-label="Pemilih ukuran perangkat pratinjau"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0"
            >
              {(
                [
                  ['mobile', Smartphone, 'Smartphone'],
                  ['tablet', Tablet, 'Tablet'],
                  ['desktop', Monitor, 'Desktop'],
                ] as const
              ).map(([dev, Icon, label]) => (
                <button
                  key={dev}
                  type="button"
                  aria-label={`Pratinjau ${label}`}
                  onClick={() => setPreviewDevice(dev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    previewDevice === dev
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 bg-slate-100/80 flex justify-center min-h-[540px]">
            <div
              data-testid="live-app-preview"
              className={`bg-white border border-slate-300 rounded-xl overflow-hidden flex flex-col transition-all duration-200 ${
                previewDevice === 'mobile'
                  ? 'w-[340px]'
                  : previewDevice === 'tablet'
                    ? 'w-[580px]'
                    : 'w-full'
              }`}
            >
              {/* Simulated App Top Bar */}
              <div className={`${themeStyle.primaryBg} text-white px-4 py-3 flex items-center justify-between`}>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{activeProject.uiTheme.appTitle}</p>
                  <p className="text-xs text-white/80 truncate">{activeProject.uiTheme.tagline}</p>
                </div>
                <span className="text-xs font-mono text-white/80 shrink-0">
                  v{activeProject.currentVersion}
                </span>
              </div>

              {/* Preview Body: Sidebar or Top Tabs */}
              <div
                className={`flex-1 flex ${
                  previewDevice === 'mobile' || activeProject.uiTheme.layoutMode === 'tabs'
                    ? 'flex-col'
                    : 'flex-row'
                }`}
              >
                {/* Navigation inside Preview */}
                <div
                  className={`border-slate-200 bg-slate-50 ${
                    previewDevice === 'mobile' || activeProject.uiTheme.layoutMode === 'tabs'
                      ? 'border-b px-3 py-2 flex gap-1.5 overflow-x-auto'
                      : 'w-44 border-r p-2.5 space-y-1 shrink-0'
                  }`}
                >
                  {visibleNav.map((nav) => {
                    const isCurrent = nav.moduleId === currentPreviewModId;
                    return (
                      <button
                        key={nav.id}
                        type="button"
                        onClick={() => setPreviewModuleId(nav.moduleId)}
                        className={`text-left px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          previewDevice === 'mobile' || activeProject.uiTheme.layoutMode === 'tabs'
                            ? ''
                            : 'w-full block truncate'
                        } ${
                          isCurrent
                            ? `${themeStyle.softBg} ${themeStyle.primaryText} font-semibold`
                            : 'text-slate-600 hover:bg-slate-200/60'
                        }`}
                      >
                        {nav.label}
                      </button>
                    );
                  })}
                </div>

                {/* Rendered Module Screen from Validated UI Schema */}
                <div className="flex-1 p-5 space-y-5 overflow-y-auto">
                  {!currentPreviewModule ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Tambahkan minimal satu modul aktif untuk melihat pratinjau layar.
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                          <p className="text-xs font-mono text-slate-400">
                            {currentPreviewModule.uiSchema.routeSlug}
                          </p>
                          <h3 className="text-base font-bold text-slate-900">
                            {currentPreviewModule.uiSchema.screenTitle}
                          </h3>
                        </div>
                        <span className="text-xs text-slate-500">
                          Tata letak: {currentPreviewModule.uiSchema.layoutType}
                        </span>
                      </div>

                      {currentPreviewModule.uiSchema.sampleMetrics.length > 0 && (
                        <div
                          className={`grid gap-3 ${
                            previewDevice === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'
                          }`}
                        >
                          {currentPreviewModule.uiSchema.sampleMetrics.map((m, i) => (
                            <div
                              key={i}
                              className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg"
                            >
                              <p className="text-xs text-slate-500">{m.label}</p>
                              <p className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                                {m.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-600">
                          Komponen UI Terdaftar
                        </p>
                        <p className="text-xs text-slate-500">
                          {currentPreviewModule.uiSchema.primaryWidgets.join(' · ')}
                        </p>
                      </div>

                      {currentPreviewModule.uiSchema.sampleItems.length > 0 && (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {currentPreviewModule.uiSchema.sampleItems.map((item, i) => (
                            <div
                              key={i}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {item.title}
                                </p>
                                <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                              </div>
                              <span className={`text-xs font-medium shrink-0 ${themeStyle.primaryText}`}>
                                {item.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
