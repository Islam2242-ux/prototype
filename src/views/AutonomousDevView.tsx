import React, { useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  Loader2,
  Rocket,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { AutonomousProposal } from '../domain/types';
import { canUserPerformAction } from '../domain/platformEngine';

const CATEGORIES: AutonomousProposal['category'][] = [
  'Market Research',
  'Competitor Analysis',
  'Product Improvement',
  'Security Improvement',
  'Maintenance',
];

export const AutonomousDevView: React.FC = () => {
  const {
    proposals,
    currentRole,
    busyAction,
    runAutonomousResearch,
    reviewProposal,
  } = usePlatform();

  const [category, setCategory] = useState<AutonomousProposal['category']>('Market Research');
  const [focusTopic, setFocusTopic] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'awaiting_approval' | 'deployed'>('all');

  const canApproveCritical = canUserPerformAction(currentRole, 'approve_critical_proposal');

  const visibleProposals = proposals.filter((p) => {
    if (filterStatus === 'all') return true;
    return p.status === filterStatus;
  });

  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAutonomousResearch(category, focusTopic);
    setFocusTopic('');
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1 max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Autonomous Development Agent (Internal R&amp;D)
          </h1>
          <p className="text-sm text-slate-600">
            Menjalankan riset pasar, analisis kompetitor, evaluasi keamanan, dan rekomendasi peningkatan Platform dalam lingkungan sandbox terisolasi. Perubahan kritis tidak dapat diterapkan tanpa persetujuan manusia berwenang (PRD §6.1).
          </p>
        </div>
        <div className="text-xs text-slate-600 shrink-0">
          Peran Anda saat ini: <strong className="font-semibold text-slate-900">{currentRole}</strong>{' '}
          ({canApproveCritical ? 'Berwenang menyetujui risiko tinggi/kritis' : 'Hanya tinjau / usulkan'})
        </div>
      </section>

      {/* Trigger New Autonomous Research Cycle */}
      <form
        onSubmit={handleRunResearch}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
      >
        <div className="lg:col-span-3 space-y-1.5">
          <label htmlFor="auto-cat" className="block text-xs font-medium text-slate-700">
            Domain Evaluasi
          </label>
          <select
            id="auto-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as AutonomousProposal['category'])}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-6 space-y-1.5">
          <label htmlFor="auto-topic" className="block text-xs font-medium text-slate-700">
            Topik Fokus Riset / Audit (Opsional)
          </label>
          <input
            id="auto-topic"
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            placeholder="Contoh: Analisis celah isolasi tenant pada modul baru atau tren aplikasi UMKM"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="lg:col-span-3">
          <button
            type="submit"
            disabled={busyAction === 'autonomous_dev_agent'}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            {busyAction === 'autonomous_dev_agent' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyusun Proposal...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Jalankan Evaluasi Agent
              </>
            )}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter status proposal"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
        >
          {(
            [
              ['all', `Semua Proposal (${proposals.length})`],
              [
                'awaiting_approval',
                `Menunggu Persetujuan (${proposals.filter((p) => p.status === 'awaiting_approval').length})`,
              ],
              ['deployed', 'Sudah Diterapkan'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={filterStatus === key}
              type="button"
              onClick={() => setFilterStatus(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filterStatus === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Proposal List */}
      <div className="space-y-4">
        {visibleProposals.map((prop) => {
          const isHighRisk = prop.riskLevel === 'high' || prop.riskLevel === 'critical';
          return (
            <article
              key={prop.id}
              className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200"
            >
              <div className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="font-mono">{prop.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">{prop.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{prop.createdAt}</span>
                  </div>
                  <div className="flex items-center gap-3 font-semibold">
                    <span
                      className={
                        isHighRisk
                          ? 'text-red-700'
                          : prop.riskLevel === 'medium'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }
                    >
                      Risiko {prop.riskLevel}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={
                        prop.status === 'deployed' || prop.status === 'approved'
                          ? 'text-emerald-700'
                          : prop.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }
                    >
                      Status: {prop.status}
                    </span>
                  </div>
                </div>

                <h2 className="text-base font-bold text-slate-900">{prop.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{prop.summary}</p>
              </div>

              <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
                <div className="lg:col-span-7 space-y-2">
                  <h3 className="font-semibold text-slate-500">Temuan Analisis</h3>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {prop.findings.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                  <p className="pt-2 text-slate-800">
                    <strong className="font-semibold">Rekomendasi Tindakan:</strong>{' '}
                    {prop.recommendedAction}
                  </p>
                </div>

                <div className="lg:col-span-5 space-y-2 bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
                  <p className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                    <FlaskConical className="w-3.5 h-3.5 text-blue-700" />
                    Laporan Pengujian Sandbox Terisolasi
                  </p>
                  <p className="text-slate-600">{prop.sandboxReport}</p>
                  {prop.reviewedBy && (
                    <p className="text-slate-500 pt-1 border-t border-slate-200">
                      Ditinjau oleh <strong>{prop.reviewedBy}</strong> pada{' '}
                      <span className="font-mono tabular-nums">{prop.reviewedAt}</span>
                    </p>
                  )}
                </div>
              </div>

              {(prop.status === 'awaiting_approval' || prop.status === 'approved') && (
                <div className="px-5 py-3.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                    {isHighRisk
                      ? 'Perubahan risiko tinggi/kritis wajib persetujuan Platform Admin atau Org Owner.'
                      : 'Siap ditinjau untuk disetujui atau ditolak.'}
                  </p>
                  <div className="flex items-center gap-2">
                    {prop.status === 'awaiting_approval' && (
                      <>
                        <button
                          type="button"
                          aria-label={`Tolak proposal ${prop.title}`}
                          onClick={() => reviewProposal(prop.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak Proposal
                        </button>
                        <button
                          type="button"
                          aria-label={`Setujui proposal ${prop.title}`}
                          onClick={() => reviewProposal(prop.id, 'approved')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Setujui Proposal
                        </button>
                      </>
                    )}
                    {prop.status === 'approved' && (
                      <button
                        type="button"
                        aria-label={`Terapkan proposal ${prop.title} ke produksi`}
                        onClick={() => reviewProposal(prop.id, 'deployed')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                      >
                        <Rocket className="w-3.5 h-3.5" />
                        Terapkan ke Produksi
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
