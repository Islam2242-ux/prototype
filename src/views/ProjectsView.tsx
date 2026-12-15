import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FolderPlus,
  Plus,
  Search,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PlatformTarget } from '../domain/types';
import { validateModuleSelection } from '../domain/platformEngine';

const ALL_PLATFORMS: PlatformTarget[] = [
  'Android',
  'iOS',
  'Web',
  'Windows',
  'macOS',
  'Linux',
];

export const ProjectsView: React.FC = () => {
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    workspaceProjects,
    catalog,
    createWorkspace,
    createProject,
    setActiveProjectId,
    setActiveTab,
    setAgentSubTab,
  } = usePlatform();

  const [searchQuery, setSearchQuery] = useState('');
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showWorkspaceForm, setShowWorkspaceForm] = useState(false);

  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projPlatforms, setProjPlatforms] = useState<PlatformTarget[]>(['Android', 'iOS', 'Web']);
  const [projError, setProjError] = useState('');

  const [wsName, setWsName] = useState('');
  const [wsType, setWsType] = useState<'individual' | 'organization'>('organization');
  const [wsDesc, setWsDesc] = useState('');

  const filteredProjects = workspaceProjects.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.status.toLowerCase().includes(q)
    );
  });

  const togglePlatform = (platform: PlatformTarget) => {
    setProjPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((x) => x !== platform) : [...prev, platform]
    );
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (projName.trim().length < 3) {
      setProjError('Nama proyek minimal 3 karakter.');
      return;
    }
    if (projPlatforms.length === 0) {
      setProjError('Pilih minimal satu target platform.');
      return;
    }
    setProjError('');
    const created = createProject(projName, projDesc, projPlatforms);
    setProjName('');
    setProjDesc('');
    setShowProjectForm(false);
    setActiveProjectId(created.id);
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (wsName.trim().length < 3) return;
    createWorkspace(wsName, wsType, wsDesc);
    setWsName('');
    setWsDesc('');
    setShowWorkspaceForm(false);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Workspace &amp; Proyek Aplikasi
          </h1>
          <p className="text-sm text-slate-600">
            Kelola ruang kerja Individual maupun Organisasi dengan isolasi data dan versi aplikasi masing-masing.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowWorkspaceForm((v) => !v);
              setShowProjectForm(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            Workspace Baru
          </button>
          <button
            type="button"
            onClick={() => {
              setShowProjectForm((v) => !v);
              setShowWorkspaceForm(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Buat Proyek Baru
          </button>
        </div>
      </section>

      {/* Workspace Switcher Bar */}
      <section aria-label="Pemilih workspace" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {workspaces.map((ws) => {
          const isSelected = ws.id === activeWorkspace.id;
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => setActiveWorkspaceId(ws.id)}
              className={`text-left p-4 rounded-xl border transition-colors ${
                isSelected
                  ? 'bg-white border-blue-700 ring-1 ring-blue-700'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {ws.type === 'organization' ? (
                    <Building2 className="w-3.5 h-3.5 text-slate-600" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  {ws.type === 'organization' ? 'Organisasi' : 'Individual'}
                </span>
                <span className="font-mono tabular-nums">{ws.members.length} anggota</span>
              </div>
              <p className="text-sm font-semibold text-slate-900">{ws.name}</p>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ws.description}</p>
            </button>
          );
        })}
      </section>

      {/* Create Workspace Inline Form */}
      {showWorkspaceForm && (
        <form
          onSubmit={handleCreateWorkspace}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Buat Workspace Baru</h2>
            <button
              type="button"
              onClick={() => setShowWorkspaceForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ws-name" className="block text-xs font-medium text-slate-700">
                Nama Workspace
              </label>
              <input
                id="ws-name"
                type="text"
                required
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                placeholder="Contoh: Komunitas Riset & Inovasi"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ws-type" className="block text-xs font-medium text-slate-700">
                Jenis Penggunaan
              </label>
              <select
                id="ws-type"
                value={wsType}
                onChange={(e) => setWsType(e.target.value as 'individual' | 'organization')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="organization">Organisasi (Sekolah / Perusahaan / Komunitas)</option>
                <option value="individual">Individual (Produktivitas Pribadi)</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ws-desc" className="block text-xs font-medium text-slate-700">
              Deskripsi Singkat
            </label>
            <input
              id="ws-desc"
              type="text"
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
              placeholder="Tujuan utama workspace dan tim yang terlibat"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowWorkspaceForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Simpan Workspace
            </button>
          </div>
        </form>
      )}

      {/* Create Project Inline Form */}
      {showProjectForm && (
        <form
          onSubmit={handleCreateProject}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Buat Proyek Aplikasi di {activeWorkspace.name}
            </h2>
            <button
              type="button"
              onClick={() => setShowProjectForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Tutup
            </button>
          </div>

          {projError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {projError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="proj-name" className="block text-xs font-medium text-slate-700">
                Nama Aplikasi / Proyek
              </label>
              <input
                id="proj-name"
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Contoh: Sistem Inventaris & Kas UMKM"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">
                Target Platform Lintas Perangkat
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                {ALL_PLATFORMS.map((plat) => {
                  const active = projPlatforms.includes(plat);
                  return (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => togglePlatform(plat)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                        active
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {plat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-desc" className="block text-xs font-medium text-slate-700">
              Deskripsi Kebutuhan Singkat
            </label>
            <textarea
              id="proj-desc"
              rows={2}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Jelaskan secara ringkas masalah yang ingin diselesaikan oleh aplikasi ini"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowProjectForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Buat Proyek
            </button>
          </div>
        </form>
      )}

      {/* Search + Project Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daftar Proyek · {activeWorkspace.name}
            </h2>
            <p className="text-xs text-slate-500">
              Menampilkan <span className="font-mono tabular-nums">{filteredProjects.length}</span> proyek aplikasi.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari proyek"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari proyek..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Tidak ada proyek yang sesuai pencarian pada workspace ini.
            </p>
            <button
              type="button"
              onClick={() => setShowProjectForm(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Buat Proyek Baru
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredProjects.map((project) => {
              const validation = validateModuleSelection(
                project.selectedModuleIds,
                project.targetPlatforms,
                catalog
              );
              return (
                <div
                  key={project.id}
                  className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums text-slate-700 font-medium">
                        v{project.currentVersion}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.selectedModuleIds.length} modul aktif</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.versions.length} riwayat versi</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.targetPlatforms.join(' / ')}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{project.name}</h3>
                    <p className="text-sm text-slate-600 max-w-2xl">{project.description}</p>
                    <div className="flex items-center gap-3 text-xs pt-1">
                      <span
                        className={`font-medium ${
                          validation.isValid ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {validation.isValid ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Validasi Lolos
                          </span>
                        ) : (
                          `${validation.errors.length} Error Validasi`
                        )}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">
                        Solution Blueprint:{' '}
                        <strong className="font-medium text-slate-700">
                          {project.solutionBlueprint?.status ?? 'Belum dibuat'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        setAgentSubTab('solution');
                        setActiveTab('agents');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Solution &amp; Module Agent
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(project.id);
                        setActiveTab('builder');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Buka App Builder
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
