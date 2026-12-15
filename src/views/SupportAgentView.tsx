import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  LifeBuoy,
  Loader2,
  Search,
  Send,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PLATFORM_DOCS } from '../domain/moduleCatalog';
import { searchDocumentation } from '../domain/platformEngine';

export const SupportAgentView: React.FC = () => {
  const {
    activeProject,
    tickets,
    busyAction,
    askSupportAgent,
    escalateTicket,
    resolveTicket,
  } = usePlatform();

  const [docSearch, setDocSearch] = useState('');
  const [question, setQuestion] = useState('');
  const [formError, setFormError] = useState('');

  const matchedDocs = useMemo(
    () => searchDocumentation(docSearch, PLATFORM_DOCS),
    [docSearch]
  );

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 5) {
      setFormError('Tuliskan pertanyaan atau kendala minimal 5 karakter.');
      return;
    }
    setFormError('');
    await askSupportAgent(question, activeProject.id);
    setQuestion('');
  };

  return (
    <div className="space-y-6">
      <section className="pb-5 border-b border-slate-200 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Support Agent &amp; Dokumentasi Platform
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Ajukan pertanyaan penggunaan atau laporkan kendala teknis. Support Agent membedakan secara tegas antara solusi terverifikasi dari dokumentasi resmi dan dugaan diagnostik, serta mendukung eskalasi ke tim teknis.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Troubleshooting Form + Ticket History */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleAsk}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Tanya Support Agent / Laporkan Masalah
              </h2>
              <p className="text-xs text-slate-500">
                Konteks proyek terlampir: <span className="font-medium text-slate-700">{activeProject.name}</span>
              </p>
            </div>

            {formError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="support-question" className="block text-xs font-medium text-slate-700">
                Pertanyaan atau Pesan Error
              </label>
              <textarea
                id="support-question"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Contoh: Bagaimana cara mengatasi error dependensi modul yang hilang atau memulihkan versi aplikasi sebelumnya?"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busyAction === 'support_agent'}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                {busyAction === 'support_agent' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menganalisis dokumentasi...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Kirim ke Support Agent
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Support Tickets & Escalations */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Riwayat Bantuan &amp; Tiket Eskalasi ({tickets.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {tickets.map((tkt) => (
                <div key={tkt.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="font-mono">{tkt.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tkt.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{tkt.createdAt}</span>
                    </div>
                    <span
                      className={`font-semibold ${
                        tkt.status === 'resolved'
                          ? 'text-emerald-700'
                          : tkt.status === 'escalated'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {tkt.status === 'resolved'
                        ? 'Selesai'
                        : tkt.status === 'escalated'
                          ? `Dieskalasi ke ${tkt.escalatedTo}`
                          : 'Terbuka'}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900">{tkt.userMessage}</p>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1.5 text-xs">
                    <p
                      className={`font-semibold inline-flex items-center gap-1.5 ${
                        tkt.solutionType === 'verified' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {tkt.solutionType === 'verified' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Solusi Terverifikasi (Dokumentasi Resmi)
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Hipotesis Diagnostik (Perlu Pengujian Pengguna)
                        </>
                      )}
                    </p>
                    <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                      {tkt.aiResponse}
                    </p>
                  </div>

                  {tkt.status === 'open' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => resolveTicket(tkt.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                      >
                        Masalah Teratasi
                      </button>
                      <button
                        type="button"
                        onClick={() => escalateTicket(tkt.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md"
                      >
                        <LifeBuoy className="w-3.5 h-3.5" />
                        Eskalasi ke Tim Teknis
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 Cols: Verified Platform Documentation */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-slate-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Basis Pengetahuan Terverifikasi
              </h2>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Cari dokumentasi platform"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Cari panduan dependensi, RBAC, preview..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {matchedDocs.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">
                Dokumentasi tidak ditemukan. Gunakan formulir Support Agent di sebelah kiri.
              </div>
            ) : (
              matchedDocs.map((doc) => (
                <article key={doc.id} className="p-5 space-y-2">
                  <p className="text-xs text-slate-500">
                    {doc.category} · <span className="text-emerald-700 font-medium">Terverifikasi</span>
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900">{doc.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{doc.summary}</p>
                  <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-700 pt-1">
                    {doc.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
