import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { validateModuleSelection } from '../domain/platformEngine';

export const DashboardView: React.FC = () => {
  const {
    activeWorkspace,
    workspaceProjects,
    projects,
    catalog,
    agentTasks,
    proposals,
    auditLogs,
    setActiveProjectId,
    setActiveTab,
    setAgentSubTab,
  } = usePlatform();

  const publishedModulesCount = catalog.filter(
    (m) => m.lifecycleStatus === 'Published' && m.approvalStatus === 'Approved'
  ).length;
  const pendingApprovalsCount =
    proposals.filter((p) => p.status === 'awaiting_approval').length +
    projects.filter((p) => p.solutionBlueprint?.status === 'draft').length +
    projects.filter((p) => p.moduleComposition?.status === 'pending_approval').length;

  const pendingProposals = proposals.filter((p) => p.status === 'awaiting_approval');
  const recentLogs = auditLogs.slice(0, 5);
  const recentTasks = agentTasks.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Primary Header Row */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            Workspace aktif · {activeWorkspace.type === 'organization' ? 'Organisasi' : 'Individual'} · {activeWorkspace.name}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Ringkasan Ekosistem Aplikasi Modular
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Kelola proyek lintas platform, tinjau rekomendasi AI Agent sebelum diterapkan, dan pantau integritas modul dari satu ruang kerja terpadu.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('projects')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Layers className="w-4 h-4 text-slate-600" />
            Kelola Proyek &amp; Workspace
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip — Flat Surface with Hairline Dividers */}
      <section
        aria-label="Ringkasan metrik platform"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Proyek di Workspace</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {workspaceProjects.length}
          </p>
          <p className="text-xs text-slate-500">
            Total semua workspace: <span className="font-mono tabular-nums">{projects.length}</span>
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Modul Siap Produksi</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {publishedModulesCount}
            <span className="text-sm font-normal text-slate-400"> / {catalog.length}</span>
          </p>
          <p className="text-xs text-emerald-700">Published &amp; Approved</p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Menunggu Persetujuan Manusia</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {pendingApprovalsCount}
          </p>
          <p className="text-xs text-amber-700">Gate persetujuan aktif</p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Jejak Audit Tercatat</p>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {auditLogs.length}
          </p>
          <p className="text-xs text-slate-500">Aktivitas pengguna &amp; AI Agent</p>
        </div>
      </section>

      {/* Main 2-Column Workspace Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Recent Projects & Agent Tasks */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Proyek Terbaru</h2>
                <p className="text-xs text-slate-500">
                  Klik proyek untuk membuka App Builder atau melanjutkannya di AI Studio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('projects')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Lihat semua proyek
              </button>
            </div>

            {workspaceProjects.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  Belum ada proyek pada workspace {activeWorkspace.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('projects')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Buat Proyek Pertama
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {workspaceProjects.map((project) => {
                  const validation = validateModuleSelection(
                    project.selectedModuleIds,
                    project.targetPlatforms,
                    catalog
                  );
                  return (
                    <div
                      key={project.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">v{project.currentVersion}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.selectedModuleIds.length} modul</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.targetPlatforms.join(', ')}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 truncate">
                          {project.name}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-1">{project.description}</p>
                        <div className="flex items-center gap-2 text-xs pt-0.5">
                          {validation.isValid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Struktur tervalidasi
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              {validation.errors.length} perlu perbaikan
                            </span>
                          )}
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-slate-500 font-mono tabular-nums">
                            Diperbarui {project.updatedAt}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProjectId(project.id);
                            setActiveTab('builder');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          App Builder
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProjectId(project.id);
                            setAgentSubTab('solution');
                            setActiveTab('agents');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap"
                        >
                          AI Studio
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* AI Agent Pipeline Activity */}
          <section className="bg-white border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Status Pekerjaan AI Agent Orchestrator
                </h2>
                <p className="text-xs text-slate-500">
                  Koordinasi tugas asinkron lintas Solution, Module, Support, dan Autonomous Dev Agent.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAgentSubTab('orchestrator');
                  setActiveTab('agents');
                }}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Kelola Orchestrator
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {recentTasks.map((task) => (
                <div key={task.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{task.agentType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Otonomi L{task.autonomyLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{task.updatedAt}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{task.description}</p>
                    <p className="text-xs text-slate-600">{task.outputSummary}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`text-xs font-semibold ${
                        task.status === 'completed'
                          ? 'text-emerald-700'
                          : task.status === 'awaiting_approval'
                            ? 'text-amber-700'
                            : task.status === 'failed'
                              ? 'text-red-700'
                              : 'text-blue-700'
                      }`}
                    >
                      {task.status === 'completed'
                        ? 'Selesai'
                        : task.status === 'awaiting_approval'
                          ? 'Menunggu Persetujuan'
                          : task.status === 'failed'
                            ? 'Gagal'
                            : 'Berjalan'}
                    </span>
                    <p className="text-xs font-mono tabular-nums text-slate-400">
                      {task.progress}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 Cols: Pending Human Approvals & Recent Audit Log */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Antrean Persetujuan Manusia
                </h2>
                <p className="text-xs text-slate-500">
                  Perubahan berisiko tinggi wajib disetujui pihak berwenang sebelum diterapkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('autonomous')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Tinjau semua
              </button>
            </div>
            {pendingProposals.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                Tidak ada proposal yang menunggu persetujuan saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingProposals.map((prop) => (
                  <div key={prop.id} className="px-5 py-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">{prop.category}</span>
                      <span
                        className={`font-semibold ${
                          prop.riskLevel === 'critical' || prop.riskLevel === 'high'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        Risiko {prop.riskLevel}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{prop.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{prop.summary}</p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab('autonomous')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
                      >
                        Buka peninjauan &amp; persetujuan
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Aktivitas Audit Terbaru</h2>
                <p className="text-xs text-slate-500">Catatan tindakan penting pengguna &amp; agent.</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Audit Log
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800">{log.actorName}</span>
                    <span className="font-mono tabular-nums text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-900">{log.action}</p>
                  <p className="text-xs text-slate-500 line-clamp-2">{log.details}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900">Jelajahi Katalog Modul</h3>
              <p className="text-xs text-slate-600">
                Periksa dependensi, kontrak API, izin keamanan, dan kompatibilitas lintas platform.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              Katalog
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
