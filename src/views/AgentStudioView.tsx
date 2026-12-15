import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { AutonomyLevel } from '../domain/types';

const AUTONOMY_LABELS: Record<AutonomyLevel, string> = {
  0: 'L0 — Read Only',
  1: 'L1 — Recommendation',
  2: 'L2 — Assisted Execution',
  3: 'L3 — Controlled Automation',
  4: 'L4 — Restricted High Autonomy',
};

export const AgentStudioView: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    catalog,
    agentSubTab,
    setAgentSubTab,
    agentGovernance,
    agentTasks,
    busyAction,
    runSolutionAgent,
    approveSolutionBlueprint,
    requestSolutionRevision,
    rejectSolutionBlueprint,
    runModuleAgent,
    approveModuleComposition,
    rejectModuleComposition,
    updateAgentAutonomy,
  } = usePlatform();

  const defaultPromptFor = (proj: typeof activeProject) =>
    proj.solutionBlueprint?.prompt ||
    `Saya ingin mengembangkan ${proj.name}: ${proj.description}`;

  const [promptInput, setPromptInput] = useState(() => defaultPromptFor(activeProject));
  const [revisionInput, setRevisionInput] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setPromptInput(defaultPromptFor(activeProject));
    setRevisionInput('');
    setFormError('');
  }, [activeProject.id]);

  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const blueprint = activeProject.solutionBlueprint;
  const composition = activeProject.moduleComposition;

  const handleRunSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (promptInput.trim().length < 10) {
      setFormError('Jelaskan kebutuhan aplikasi minimal 10 karakter agar Solution Agent dapat menganalisis.');
      return;
    }
    setFormError('');
    await runSolutionAgent(
      activeProject.id,
      promptInput,
      blueprint?.status === 'needs_revision' ? blueprint.revisionNotes : undefined
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Project Context Selector */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Studio &amp; Agent Orchestrator
          </h1>
          <p className="text-sm text-slate-600">
            Alur terkoordinasi: Solution Agent menganalisis kebutuhan, pengguna memberi persetujuan, lalu Module Agent menyusun dan memvalidasi modul.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor="agent-project-select" className="text-xs font-medium text-slate-600">
              Proyek Aktif:
            </label>
            <select
              id="agent-project-select"
              value={activeProject.id}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (v{p.currentVersion})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Segmented Sub-Tab Navigation */}
      <div
        role="tablist"
        aria-label="Tahap orkestrasi AI Agent"
        className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
      >
        <button
          role="tab"
          aria-selected={agentSubTab === 'solution'}
          type="button"
          onClick={() => setAgentSubTab('solution')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            agentSubTab === 'solution'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          1. Solution Agent
        </button>
        <button
          role="tab"
          aria-selected={agentSubTab === 'module'}
          type="button"
          onClick={() => setAgentSubTab('module')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            agentSubTab === 'module'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          2. Module Agent
        </button>
        <button
          role="tab"
          aria-selected={agentSubTab === 'orchestrator'}
          type="button"
          onClick={() => setAgentSubTab('orchestrator')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            agentSubTab === 'orchestrator'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          3. Agent Orchestrator &amp; Otonomi
        </button>
      </div>

      {/* TAB 1: SOLUTION AGENT */}
      {agentSubTab === 'solution' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Prompt Input Column */}
          <form
            onSubmit={handleRunSolution}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Deskripsi Kebutuhan Aplikasi
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Jelaskan masalah, pengguna sasaran, dan fitur yang diinginkan. Solution Agent tidak akan meneruskan rancangan tanpa persetujuan eksplisit Anda.
              </p>
            </div>

            {formError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="solution-prompt" className="block text-xs font-medium text-slate-700">
                Kebutuhan / Permasalahan Pengguna
              </label>
              <textarea
                id="solution-prompt"
                rows={5}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Contoh: Kami komunitas pendidikan yang membutuhkan aplikasi absensi relawan, penjadwalan kelas mingguan, dan pencatatan kas kegiatan..."
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="text-xs text-slate-500">
              Target platform proyek: <span className="font-medium text-slate-700">{activeProject.targetPlatforms.join(', ')}</span>
            </div>

            <button
              type="submit"
              disabled={busyAction === 'solution_agent'}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
            >
              {busyAction === 'solution_agent' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Solution Agent sedang menganalisis...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {blueprint?.status === 'needs_revision'
                    ? 'Analisis Ulang dengan Revisi'
                    : 'Analisis Kebutuhan dengan Solution Agent'}
                </>
              )}
            </button>
          </form>

          {/* Structured Blueprint Output Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl">
            {!blueprint ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-900">
                  Belum ada Solution Blueprint untuk proyek ini
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Kirim deskripsi kebutuhan di sebelah kiri agar Solution Agent menyusun Problem Statement, alternatif solusi, kebutuhan fungsional, dan rekomendasi modul.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {/* Blueprint Status & Approval Gate */}
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">{blueprint.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{blueprint.createdAt}</span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Rancangan Solusi Terstruktur
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold">
                    {blueprint.status === 'approved' && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Disetujui oleh {blueprint.approvedBy}
                      </span>
                    )}
                    {blueprint.status === 'draft' && (
                      <span className="text-amber-700">Menunggu Persetujuan Manusia</span>
                    )}
                    {blueprint.status === 'needs_revision' && (
                      <span className="text-blue-700">Revisi Diminta</span>
                    )}
                    {blueprint.status === 'rejected' && (
                      <span className="text-red-700">Ditolak</span>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-5 text-sm">
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-slate-500">Problem Statement</h3>
                    <p className="text-slate-800 leading-relaxed">{blueprint.problemStatement}</p>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-slate-500">Solusi Direkomendasikan</h3>
                    <p className="text-slate-800 leading-relaxed">{blueprint.recommendedSolution}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500">Kebutuhan Fungsional</h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                        {blueprint.functionalRequirements.map((req, idx) => (
                          <li key={idx}>{req}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-500">
                        Kebutuhan Non-Fungsional &amp; Risiko
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                        {blueprint.nonFunctionalRequirements.map((req, idx) => (
                          <li key={idx}>{req}</li>
                        ))}
                        {blueprint.potentialRisks.map((risk, idx) => (
                          <li key={`r-${idx}`} className="text-amber-800">
                            Risiko: {risk}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {blueprint.alternativeSolutions.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <h3 className="text-xs font-semibold text-slate-500">Alternatif Solusi</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {blueprint.alternativeSolutions.map((alt, i) => (
                          <div key={i} className="space-y-1 text-xs">
                            <p className="font-semibold text-slate-900">{alt.title}</p>
                            <p className="text-emerald-800">Kelebihan: {alt.pros}</p>
                            <p className="text-slate-600">Kekurangan: {alt.cons}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {blueprint.clarifyingQuestions.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      <h3 className="text-xs font-semibold text-slate-500">
                        Informasi yang Perlu Dikonfirmasi Pengguna
                      </h3>
                      <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                        {blueprint.clarifyingQuestions.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <h3 className="text-xs font-semibold text-slate-500">
                      Modul Katalog yang Direkomendasikan ({blueprint.recommendedModuleIds.length})
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-800">
                      {blueprint.recommendedModuleIds.map((id, index) => (
                        <span key={id} className="inline-flex items-center gap-1.5">
                          {index > 0 && <span className="text-slate-300">·</span>}
                          <span className="font-medium">{catalogMap.get(id)?.name ?? id}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Human Approval & Revision Controls */}
                <div className="p-5 bg-slate-50/60 space-y-3">
                  {blueprint.status !== 'approved' && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        aria-label="Catatan revisi solusi"
                        value={revisionInput}
                        onChange={(e) => setRevisionInput(e.target.value)}
                        placeholder="Tambahkan koreksi atau revisi sebelum menyetujui..."
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          requestSolutionRevision(activeProject.id, revisionInput);
                          setRevisionInput('');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Minta Revisi
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      Persetujuan pengguna wajib sebelum rancangan diteruskan ke Module Agent.
                    </p>
                    <div className="flex items-center gap-2">
                      {blueprint.status !== 'approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => rejectSolutionBlueprint(activeProject.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 whitespace-nowrap"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => approveSolutionBlueprint(activeProject.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Setujui Rancangan Solusi
                          </button>
                        </>
                      )}
                      {blueprint.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => setAgentSubTab('module')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                        >
                          Lanjut ke Module Agent
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MODULE AGENT */}
      {agentSubTab === 'module' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Penemuan, Validasi Dependensi &amp; Komposisi Modul
              </h2>
              <p className="text-xs text-slate-600 max-w-2xl">
                Module Agent hanya menggunakan modul berstatus Published &amp; Approved dari katalog resmi, memeriksa dependensi, konflik, izin, serta kompatibilitas target platform.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction === 'module_agent' || blueprint?.status !== 'approved'}
              onClick={() => void runModuleAgent(activeProject.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {busyAction === 'module_agent' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyusun Komposisi Modul...
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4" />
                  Jalankan Module Agent
                </>
              )}
            </button>
          </section>

          {blueprint?.status !== 'approved' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Gate Persetujuan Aktif: Rancangan Solution Agent untuk proyek <strong>{activeProject.name}</strong> belum disetujui. Silakan setujui terlebih dahulu pada tab <strong>1. Solution Agent</strong>.
              </p>
            </div>
          )}

          {composition && (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-mono">
                    {composition.id} · {composition.createdAt}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900">
                    Hasil Komposisi: {composition.uiTheme.appTitle}
                  </h3>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    composition.status === 'approved'
                      ? 'text-emerald-700'
                      : composition.status === 'rejected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                  }`}
                >
                  {composition.status === 'approved'
                    ? 'Disetujui & Diterapkan'
                    : composition.status === 'rejected'
                      ? 'Ditolak'
                      : 'Menunggu Persetujuan Pemasangan'}
                </span>
              </div>

              <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <h4 className="text-xs font-semibold text-slate-500">
                    Modul Terpilih &amp; Alasan Pemilihan ({composition.selectedModuleIds.length})
                  </h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {composition.selectedModuleIds.map((modId) => {
                      const mod = catalogMap.get(modId);
                      const reason =
                        composition.rationale.find((r) => r.moduleId === modId)?.reason ||
                        'Dependensi otomatis untuk integrasi modul.';
                      return (
                        <div key={modId} className="p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-900">
                              {mod?.name ?? modId}
                            </span>
                            <span className="font-mono text-slate-500">
                              v{mod?.version ?? '1.0.0'} · {mod?.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{reason}</p>
                        </div>
                      );
                    })}
                  </div>

                  {composition.unavailableRequestedModules.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <h4 className="text-xs font-semibold text-amber-800">
                        Kebutuhan Modul yang Belum Tersedia di Katalog
                      </h4>
                      <div className="divide-y divide-amber-100 bg-amber-50/70 border border-amber-200 rounded-lg">
                        {composition.unavailableRequestedModules.map((item, i) => (
                          <div key={i} className="p-3 text-xs space-y-0.5">
                            <p className="font-semibold text-amber-950">{item.name}</p>
                            <p className="text-amber-900">{item.recommendation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <h4 className="text-xs font-semibold text-slate-500">Hasil Validasi Otomatis</h4>
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center gap-2 font-semibold">
                      {composition.validationReport.isValid ? (
                        <span className="text-emerald-700 inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          Lolos Validasi Dependensi &amp; Kompatibilitas
                        </span>
                      ) : (
                        <span className="text-red-700 inline-flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4" />
                          Ditemukan {composition.validationReport.errors.length} Error
                        </span>
                      )}
                    </div>

                    {composition.validationReport.warnings.length > 0 && (
                      <ul className="space-y-1 text-amber-800 list-disc pl-4">
                        {composition.validationReport.warnings.map((w, i) => (
                          <li key={i}>{w.message}</li>
                        ))}
                      </ul>
                    )}

                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <p className="font-semibold text-slate-700">
                        Struktur Navigasi Terbentuk ({composition.navigationItems.length} layar)
                      </p>
                      <p className="text-slate-600 font-mono">
                        {composition.navigationItems.map((n) => n.route).join(' · ')}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <p className="font-semibold text-slate-700">
                        Agregasi Hak Akses ({composition.validationReport.aggregatedPermissions.length})
                      </p>
                      <p className="text-slate-500 font-mono leading-relaxed">
                        {composition.validationReport.aggregatedPermissions.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {composition.status === 'pending_approval' && (
                <div className="p-5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-600">
                    Module Agent tidak memasang modul tanpa persetujuan pengguna.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => rejectModuleComposition(activeProject.id)}
                      className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      Tolak Komposisi
                    </button>
                    <button
                      type="button"
                      onClick={() => approveModuleComposition(activeProject.id)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                    >
                      Setujui &amp; Buka di App Builder
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AGENT ORCHESTRATOR & AUTONOMY GOVERNANCE */}
      {agentSubTab === 'orchestrator' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Tata Kelola Tingkat Otonomi AI Agent (PRD §15.1)
              </h2>
              <p className="text-xs text-slate-500">
                Konfigurasi batas izin dan tingkat otonomi (Level 0–4) setiap agent. Perubahan memerlukan peran Platform Admin atau Org Owner.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {agentGovernance.map((gov) => (
                <div
                  key={gov.agentType}
                  className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-slate-500" />
                      <h3 className="text-sm font-semibold text-slate-900">{gov.displayName}</h3>
                      <span className="text-xs font-mono text-slate-500">({gov.agentType})</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Ruang izin: <span className="font-mono">{gov.permissionScope.join(', ')}</span>
                    </p>
                    <p className="text-xs text-amber-800">
                      Wajib persetujuan manusia: {gov.requiresHumanApprovalFor.join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label
                      htmlFor={`autonomy-${gov.agentType}`}
                      className="text-xs font-medium text-slate-600"
                    >
                      Tingkat Otonomi:
                    </label>
                    <select
                      id={`autonomy-${gov.agentType}`}
                      value={gov.autonomyLevel}
                      onChange={(e) =>
                        updateAgentAutonomy(
                          gov.agentType,
                          Number(e.target.value) as AutonomyLevel
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {([0, 1, 2, 3, 4] as AutonomyLevel[]).map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {AUTONOMY_LABELS[lvl]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Antrean &amp; Riwayat Tugas Agent ({agentTasks.length})
              </h2>
              <p className="text-xs text-slate-500">
                Pemantauan eksekusi, progres, persetujuan, dan penanganan kegagalan agent.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">Task ID</th>
                    <th className="py-2.5 px-4 font-semibold">Agent</th>
                    <th className="py-2.5 px-4 font-semibold">Deskripsi &amp; Output</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Progres</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {agentTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {task.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                        {task.agentType}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <p className="font-medium text-slate-900">{task.description}</p>
                        <p className="text-slate-600 mt-0.5">{task.outputSummary}</p>
                        {task.errorInfo && (
                          <p className="text-red-700 mt-0.5">Error: {task.errorInfo}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium">
                        <span
                          className={
                            task.status === 'completed'
                              ? 'text-emerald-700'
                              : task.status === 'awaiting_approval'
                                ? 'text-amber-700'
                                : task.status === 'failed'
                                  ? 'text-red-700'
                                  : 'text-blue-700'
                          }
                        >
                          {task.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {task.progress}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
