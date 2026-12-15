import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { MODULE_CATALOG, PLATFORM_DOCS } from './src/domain/moduleCatalog';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY belum tersedia pada server. Silakan periksa konfigurasi Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: msg };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key Gemini tidak valid atau ditolak. Periksa API key di Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Kuota permintaan Gemini sementara tercapai. Silakan coba beberapa saat lagi.',
    };
  }
  return {
    status: 502,
    message: `Gagal memproses permintaan AI Agent: ${msg}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const publishedCatalogSummary = MODULE_CATALOG.filter(
    (m) => m.lifecycleStatus === 'Published' && m.approvalStatus === 'Approved'
  )
    .map(
      (m) =>
        `- ${m.id} (${m.name}, kategori: ${m.category}, platform: ${m.supportedPlatforms.join('/')}, dependensi: ${m.dependencies.join(',') || 'none'}): ${m.description}`
    )
    .join('\n');

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'modulai-platform' });
  });

  // 1. Solution Agent — PRD §6.2
  app.post('/api/agents/solution', async (req, res) => {
    try {
      const { prompt, projectName, targetPlatforms, revisionNotes } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 8) {
        return res
          .status(400)
          .json({ error: 'Deskripsikan kebutuhan aplikasi minimal 8 karakter agar Solution Agent dapat menganalisis.' });
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Nama Proyek: ${projectName || 'Proyek Baru'}
Target Platform: ${Array.isArray(targetPlatforms) ? targetPlatforms.join(', ') : 'Android, iOS, Web'}
Kebutuhan Pengguna: ${prompt.trim()}
${revisionNotes ? `Catatan Revisi Pengguna: ${revisionNotes}` : ''}

Katalog Modul Resmi (Published & Approved) yang tersedia saat ini:
${publishedCatalogSummary}

Analisis kebutuhan di atas dan hasilkan Solution Blueprint terstruktur dalam Bahasa Indonesia yang jelas, realistis, dan hanya merekomendasikan module ID yang benar-benar ada di katalog di atas.`,
        config: {
          systemInstruction:
            'Anda adalah Solution Agent pada ModulAI (AI-Powered Modular App Platform). Anda bertugas menganalisis kebutuhan pengguna secara objektif, mengidentifikasi hal yang belum jelas melalui clarifyingQuestions, memberikan solusi utama beserta alternatif (kelebihan dan kekurangan), serta menyusun kebutuhan fungsional, non-fungsional, risiko, dan struktur aplikasi. Jangan menganggap asumsi sebagai keputusan final.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              problemStatement: { type: Type.STRING },
              userNeeds: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedSolution: { type: Type.STRING },
              alternativeSolutions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    pros: { type: Type.STRING },
                    cons: { type: Type.STRING },
                  },
                  required: ['title', 'pros', 'cons'],
                },
              },
              functionalRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
              nonFunctionalRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedModuleIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
              constraints: { type: Type.ARRAY, items: { type: Type.STRING } },
              potentialRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
              proposedStructure: { type: Type.ARRAY, items: { type: Type.STRING } },
              clarifyingQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'problemStatement',
              'userNeeds',
              'recommendedSolution',
              'alternativeSolutions',
              'functionalRequirements',
              'nonFunctionalRequirements',
              'recommendedModuleIds',
              'dependencies',
              'constraints',
              'potentialRisks',
              'proposedStructure',
              'clarifyingQuestions',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const validIds = new Set(
        MODULE_CATALOG.filter(
          (m) => m.lifecycleStatus === 'Published' && m.approvalStatus === 'Approved'
        ).map((m) => m.id)
      );
      parsed.recommendedModuleIds = (parsed.recommendedModuleIds || []).filter((id: string) =>
        validIds.has(id)
      );
      return res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Module Agent — PRD §6.3
  app.post('/api/agents/module', async (req, res) => {
    try {
      const { solutionBlueprint, targetPlatforms } = req.body ?? {};
      if (!solutionBlueprint || !solutionBlueprint.problemStatement) {
        return res
          .status(400)
          .json({ error: 'Rancangan solusi yang telah disetujui diperlukan sebelum Module Agent berjalan.' });
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Rancangan Solusi yang Disetujui:
Problem Statement: ${solutionBlueprint.problemStatement}
Recommended Solution: ${solutionBlueprint.recommendedSolution}
Functional Requirements: ${(solutionBlueprint.functionalRequirements || []).join('; ')}
Suggested Modules: ${(solutionBlueprint.recommendedModuleIds || []).join(', ')}
Target Platforms: ${Array.isArray(targetPlatforms) ? targetPlatforms.join(', ') : 'Android, iOS, Web'}

Katalog Modul Resmi (Published & Approved):
${publishedCatalogSummary}

Pilih modul yang paling sesuai dari katalog resmi, berikan alasan teknis untuk setiap modul, identifikasi fitur yang belum tersedia di katalog (jika ada, jangan mengarang modul fiktif!), dan rekomendasikan judul aplikasi serta tema tata letak.`,
        config: {
          systemInstruction:
            'Anda adalah Module Agent pada ModulAI. Anda HANYA boleh memilih modul yang ada dalam daftar katalog resmi (Published & Approved). Jika kebutuhan membutuhkan fitur yang belum ada di katalog, laporkan di unavailableRequestedModules beserta rekomendasinya.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              selectedModuleIds: { type: Type.ARRAY, items: { type: Type.STRING } },
              rationale: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    moduleId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ['moduleId', 'reason'],
                },
              },
              unavailableRequestedModules: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    recommendation: { type: Type.STRING },
                  },
                  required: ['name', 'recommendation'],
                },
              },
              appTitle: { type: Type.STRING },
              tagline: { type: Type.STRING },
              layoutMode: { type: Type.STRING },
              accentColor: { type: Type.STRING },
            },
            required: [
              'selectedModuleIds',
              'rationale',
              'unavailableRequestedModules',
              'appTitle',
              'tagline',
              'layoutMode',
              'accentColor',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Support Agent — PRD §6.4
  app.post('/api/agents/support', async (req, res) => {
    try {
      const { question, projectContext } = req.body ?? {};
      if (!question || typeof question !== 'string' || question.trim().length < 4) {
        return res.status(400).json({ error: 'Masukkan pertanyaan atau deskripsi masalah Anda.' });
      }

      const docsContext = PLATFORM_DOCS.map(
        (d) => `[${d.category}] ${d.title}: ${d.summary} Langkah: ${d.steps.join(' | ')}`
      ).join('\n');

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Dokumentasi Resmi Platform (Terverifikasi):
${docsContext}

Konteks Proyek Aktif Pengguna:
${projectContext || 'Tidak ada proyek spesifik yang dipilih.'}

Pertanyaan / Laporan Masalah Pengguna:
${question.trim()}

Jawab dalam Bahasa Indonesia dengan jelas. Bedakan secara eksplisit apakah jawaban berasal dari dokumentasi terverifikasi ("verified") atau analisis dugaan sementara ("hypothesis"). Jika masalah di luar cakupan dokumentasi atau butuh campur tangan teknis, rekomendasikan eskalasi.`,
        config: {
          systemInstruction:
            'Anda adalah Support Agent ModulAI. Jangan pernah mengarang jawaban jika informasi tidak tersedia di dokumentasi. Selalu tandai solutionType sebagai "verified" hanya jika didukung dokumentasi resmi, atau "hypothesis" jika berupa saran diagnostik.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
              solutionType: { type: Type.STRING },
              recommendEscalation: { type: Type.BOOLEAN },
              category: { type: Type.STRING },
            },
            required: ['answer', 'steps', 'solutionType', 'recommendEscalation', 'category'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Autonomous Development Agent — PRD §6.1
  app.post('/api/agents/autonomous', async (req, res) => {
    try {
      const { category, focusTopic } = req.body ?? {};
      const validCategories = [
        'Market Research',
        'Competitor Analysis',
        'Product Improvement',
        'Security Improvement',
        'Maintenance',
      ];
      const selectedCategory = validCategories.includes(category) ? category : 'Market Research';

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Kategori Evaluasi: ${selectedCategory}
Topik Fokus: ${focusTopic || 'Peningkatan ekosistem modul dan keamanan runtime platform'}
Katalog Modul Saat Ini:
${publishedCatalogSummary}

Buat proposal pengembangan internal Platform yang terstruktur, realistis, dan siap masuk ke antrean Persetujuan Manusia (Human Approval) sebelum pengembangan/deployment.`,
        config: {
          systemInstruction:
            'Anda adalah Autonomous Development Agent internal ModulAI. Anda melakukan riset pasar, analisis kompetitor, evaluasi keamanan, dan rekomendasi peningkatan produk. Anda TIDAK boleh menerapkan perubahan langsung ke produksi; semua proposal harus menyertakan tingkat risiko (low, medium, high, critical) dan ringkasan verifikasi sandbox.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              findings: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedAction: { type: Type.STRING },
              riskLevel: { type: Type.STRING },
              sandboxReport: { type: Type.STRING },
            },
            required: [
              'title',
              'summary',
              'findings',
              'recommendedAction',
              'riskLevel',
              'sandboxReport',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        ...parsed,
        category: selectedCategory,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ModulAI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
