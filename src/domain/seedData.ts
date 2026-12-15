import {
  AgentGovernanceConfig,
  AgentTask,
  AuditLogEntry,
  AutonomousProposal,
  PlatformNotification,
  ProjectApp,
  SupportTicket,
  Workspace,
} from './types';
import { MODULE_CATALOG } from './moduleCatalog';
import {
  buildDefaultConfigsForModules,
  composeNavigationFromModules,
  validateModuleSelection,
} from './platformEngine';

const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: 'ws_org_nusantara',
    name: 'Sekolah & Yayasan Nusantara',
    type: 'organization',
    ownerId: 'demo_admin',
    description:
      'Workspace kolaboratif organisasi pendidikan untuk menyusun aplikasi operasional akademik, absensi, dan transparansi anggaran.',
    members: [
      {
        id: 'mem_1',
        name: 'Alya Pratama',
        email: 'alya.pratama@nusantara.edu',
        role: 'platform_admin',
        joinedAt: '2026-10-01',
      },
      {
        id: 'mem_2',
        name: 'Dimas Wijaya',
        email: 'dimas.w@nusantara.edu',
        role: 'org_admin',
        joinedAt: '2026-10-12',
      },
      {
        id: 'mem_3',
        name: 'Nadia Kartika',
        email: 'nadia.k@nusantara.edu',
        role: 'member',
        joinedAt: '2026-11-02',
      },
    ],
    createdAt: '2026-10-01',
  },
  {
    id: 'ws_ind_pribadi',
    name: 'Produktivitas Pribadi',
    type: 'individual',
    ownerId: 'demo_admin',
    description:
      'Workspace perorangan untuk aplikasi pencatatan keuangan pribadi, jadwal belajar, dan inventaris rumah tangga.',
    members: [
      {
        id: 'mem_1',
        name: 'Alya Pratama',
        email: 'alya.pratama@nusantara.edu',
        role: 'individual',
        joinedAt: '2026-10-01',
      },
    ],
    createdAt: '2026-10-05',
  },
];

const schoolModules = [
  'mod_auth_rbac',
  'mod_attendance_org',
  'mod_task_manager',
  'mod_finance_ledger',
  'mod_notifications_center',
];

const schoolConfigs = buildDefaultConfigsForModules(schoolModules, MODULE_CATALOG);
const schoolNav = composeNavigationFromModules(schoolModules, MODULE_CATALOG);
const schoolValidation = validateModuleSelection(
  schoolModules,
  ['Android', 'iOS', 'Web'],
  MODULE_CATALOG
);

const personalModules = ['mod_auth_rbac', 'mod_finance_ledger', 'mod_notes_docs', 'mod_schedule_calendar'];
const personalConfigs = buildDefaultConfigsForModules(personalModules, MODULE_CATALOG);
const personalNav = composeNavigationFromModules(personalModules, MODULE_CATALOG);

export const INITIAL_PROJECTS: ProjectApp[] = [
  {
    id: 'proj_portal_sekolah',
    workspaceId: 'ws_org_nusantara',
    ownerId: 'demo_admin',
    name: 'Portal Operasional Sekolah',
    description:
      'Aplikasi terpadu untuk absensi staf, pembagian tugas panitia, pencatatan kas komite, dan notifikasi pengumuman lintas perangkat.',
    targetPlatforms: ['Android', 'iOS', 'Web'],
    status: 'validated',
    selectedModuleIds: schoolModules,
    moduleConfigs: schoolConfigs,
    navigationItems: schoolNav,
    uiTheme: {
      accentColor: 'cobalt',
      layoutMode: 'sidebar',
      density: 'comfortable',
      appTitle: 'Nusantara Ops',
      tagline: 'Operasional Sekolah Terpadu',
    },
    currentVersion: '1.2.0',
    versions: [
      {
        version: '1.2.0',
        createdAt: '2026-12-13 14:20',
        authorName: 'Alya Pratama',
        summary: 'Integrasi Pusat Notifikasi dan validasi lintas Android/iOS/Web.',
        selectedModuleIds: schoolModules,
        moduleConfigs: schoolConfigs,
        navigationItems: schoolNav,
        uiTheme: {
          accentColor: 'cobalt',
          layoutMode: 'sidebar',
          density: 'comfortable',
          appTitle: 'Nusantara Ops',
          tagline: 'Operasional Sekolah Terpadu',
        },
      },
      {
        version: '1.1.0',
        createdAt: '2026-12-10 09:45',
        authorName: 'Dimas Wijaya',
        summary: 'Penambahan modul Pencatatan Keuangan & Anggaran.',
        selectedModuleIds: ['mod_auth_rbac', 'mod_attendance_org', 'mod_task_manager', 'mod_finance_ledger'],
        moduleConfigs: buildDefaultConfigsForModules(
          ['mod_auth_rbac', 'mod_attendance_org', 'mod_task_manager', 'mod_finance_ledger'],
          MODULE_CATALOG
        ),
        navigationItems: composeNavigationFromModules(
          ['mod_auth_rbac', 'mod_attendance_org', 'mod_task_manager', 'mod_finance_ledger'],
          MODULE_CATALOG
        ),
        uiTheme: {
          accentColor: 'cobalt',
          layoutMode: 'sidebar',
          density: 'comfortable',
          appTitle: 'Nusantara Ops',
          tagline: 'Operasional Sekolah Terpadu',
        },
      },
    ],
    solutionBlueprint: {
      id: 'sol_portal_sekolah',
      projectId: 'proj_portal_sekolah',
      prompt:
        'Kami membutuhkan aplikasi untuk mengelola absensi harian staf sekolah, daftar tugas kegiatan, catatan kas komite, serta pengingat otomatis di Android, iOS, dan Web.',
      problemStatement:
        'Proses absensi, koordinasi panitia, dan pencatatan kas komite sekolah masih tersebar di berbagai lembar kerja terpisah tanpa kontrol hak akses.',
      userNeeds: [
        'Presensi harian staf dengan validasi waktu server',
        'Pembagian tugas kegiatan sekolah yang terpantau progresnya',
        'Buku kas komite transparan dengan persetujuan pengeluaran besar',
        'Pengingat otomatis ke seluruh anggota terkait',
      ],
      recommendedSolution:
        'Menyusun aplikasi modular 5 komponen berbasis Autentikasi & RBAC Inti yang mengintegrasikan Absensi, Manajemen Tugas, Buku Kas, dan Pusat Notifikasi.',
      alternativeSolutions: [
        {
          title: 'Paket Ringkas (Absensi + Catatan)',
          pros: 'Implementasi cepat dan kurva belajar paling rendah.',
          cons: 'Tidak mendukung pelacakan anggaran maupun persetujuan pengeluaran.',
        },
        {
          title: 'Paket Lengkap + Analitik Laporan',
          pros: 'Menyediakan dashboard tren bulanan otomatis untuk kepala sekolah.',
          cons: 'Membutuhkan konfigurasi izin laporan tambahan.',
        },
      ],
      functionalRequirements: [
        'Pengguna login dengan isolasi peran (Admin Sekolah vs Staf).',
        'Staf melakukan check-in harian dari ponsel atau browser.',
        'Bendahara mencatat arus kas dan meminta persetujuan pengeluaran di atas ambang batas.',
        'Pengingat otomatis dikirim untuk tugas mendekati tenggat.',
      ],
      nonFunctionalRequirements: [
        'Responsif di Android, iOS, dan Web browser.',
        'Audit log permanen untuk perubahan kas dan peran pengguna.',
        'Waktu muat halaman utama di bawah 2 detik.',
      ],
      recommendedModuleIds: schoolModules,
      dependencies: ['mod_auth_rbac diperlukan oleh seluruh modul operasional'],
      constraints: ['Target awal wajib kompatibel dengan Android, iOS, dan Web'],
      potentialRisks: [
        'Resistensi adaptasi pengguna jika navigasi terlalu padat.',
        'Keterlambatan persetujuan kas jika hanya satu admin yang ditunjuk.',
      ],
      proposedStructure: [
        'Beranda Ringkasan -> Absensi Harian -> Tugas & Progres -> Keuangan & Kas -> Notifikasi',
      ],
      clarifyingQuestions: [
        'Apakah wali murid memerlukan akses baca-saja untuk laporan kas komite?',
      ],
      status: 'approved',
      createdAt: '2026-12-09 10:15',
      approvedAt: '2026-12-09 10:32',
      approvedBy: 'Alya Pratama',
    },
    moduleComposition: {
      id: 'comp_portal_sekolah',
      projectId: 'proj_portal_sekolah',
      solutionId: 'sol_portal_sekolah',
      selectedModuleIds: schoolModules,
      resolvedDependencies: ['mod_auth_rbac'],
      rationale: [
        { moduleId: 'mod_auth_rbac', reason: 'Dependensi wajib untuk isolasi peran staf dan admin.' },
        { moduleId: 'mod_attendance_org', reason: 'Memenuhi kebutuhan presensi harian lintas mobile dan web.' },
        { moduleId: 'mod_task_manager', reason: 'Mengelola tugas panitia dan tenggat kegiatan.' },
        { moduleId: 'mod_finance_ledger', reason: 'Menyediakan buku kas komite dengan audit trail.' },
        { moduleId: 'mod_notifications_center', reason: 'Menyalurkan pengingat tenggat dan persetujuan.' },
      ],
      unavailableRequestedModules: [],
      moduleConfigs: schoolConfigs,
      navigationItems: schoolNav,
      uiTheme: {
        accentColor: 'cobalt',
        layoutMode: 'sidebar',
        density: 'comfortable',
        appTitle: 'Nusantara Ops',
        tagline: 'Operasional Sekolah Terpadu',
      },
      validationReport: schoolValidation,
      status: 'approved',
      createdAt: '2026-12-09 10:35',
      approvedAt: '2026-12-09 10:40',
    },
    createdAt: '2026-12-09',
    updatedAt: '2026-12-13 14:20',
  },
  {
    id: 'proj_keuangan_pribadi',
    workspaceId: 'ws_ind_pribadi',
    ownerId: 'demo_admin',
    name: 'Asisten Keuangan & Jadwal Pribadi',
    description:
      'Aplikasi produktivitas harian untuk mengatur arus kas pribadi, catatan belajar, dan kalender prioritas mingguan.',
    targetPlatforms: ['Android', 'iOS', 'Web', 'macOS'],
    status: 'building',
    selectedModuleIds: personalModules,
    moduleConfigs: personalConfigs,
    navigationItems: personalNav,
    uiTheme: {
      accentColor: 'emerald',
      layoutMode: 'tabs',
      density: 'comfortable',
      appTitle: 'Kas & Fokus',
      tagline: 'Keuangan dan Jadwal Harian',
    },
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        createdAt: '2026-12-12 18:10',
        authorName: 'Alya Pratama',
        summary: 'Versi awal komposisi modul keuangan, catatan, dan jadwal.',
        selectedModuleIds: personalModules,
        moduleConfigs: personalConfigs,
        navigationItems: personalNav,
        uiTheme: {
          accentColor: 'emerald',
          layoutMode: 'tabs',
          density: 'comfortable',
          appTitle: 'Kas & Fokus',
          tagline: 'Keuangan dan Jadwal Harian',
        },
      },
    ],
    solutionBlueprint: null,
    moduleComposition: null,
    createdAt: '2026-12-12',
    updatedAt: '2026-12-12 18:10',
  },
];

export const INITIAL_AGENT_GOVERNANCE: AgentGovernanceConfig[] = [
  {
    agentType: 'solution_agent',
    displayName: 'Solution Agent',
    autonomyLevel: 1,
    permissionScope: ['project.context.read', 'blueprint.draft.write'],
    requiresHumanApprovalFor: ['Meneruskan rancangan solusi ke Module Agent'],
  },
  {
    agentType: 'module_agent',
    displayName: 'Module Agent',
    autonomyLevel: 2,
    permissionScope: ['catalog.read', 'project.composition.draft', 'validator.run'],
    requiresHumanApprovalFor: ['Memasang modul ke proyek pengguna', 'Mengubah izin aplikasi'],
  },
  {
    agentType: 'support_agent',
    displayName: 'Support Agent',
    autonomyLevel: 1,
    permissionScope: ['docs.read', 'tickets.draft', 'escalation.create'],
    requiresHumanApprovalFor: ['Eskalasi tiket ke tim teknis', 'Akses log error sensitif'],
  },
  {
    agentType: 'autonomous_dev_agent',
    displayName: 'Autonomous Development Agent',
    autonomyLevel: 2,
    permissionScope: ['research.market', 'security.scan.read', 'sandbox.propose'],
    requiresHumanApprovalFor: [
      'Deployment perubahan ke produksi',
      'Perubahan keamanan & RBAC',
      'Publikasi modul inti baru',
    ],
  },
];

export const INITIAL_AGENT_TASKS: AgentTask[] = [
  {
    id: 'task_orch_001',
    agentType: 'solution_agent',
    projectId: 'proj_portal_sekolah',
    description: 'Analisis kebutuhan Portal Operasional Sekolah',
    inputContext: 'Permintaan aplikasi absensi, tugas, kas komite, dan notifikasi.',
    permissionScope: ['project.context.read', 'blueprint.draft.write'],
    autonomyLevel: 1,
    status: 'completed',
    progress: 100,
    outputSummary: 'Rancangan solusi terstruktur disetujui oleh Alya Pratama.',
    approvalStatus: 'approved',
    createdAt: '2026-12-09 10:15',
    updatedAt: '2026-12-09 10:32',
  },
  {
    id: 'task_orch_002',
    agentType: 'module_agent',
    projectId: 'proj_portal_sekolah',
    description: 'Komposisi & validasi kompatibilitas 5 modul',
    inputContext: 'SolutionBlueprint sol_portal_sekolah (Android, iOS, Web).',
    permissionScope: ['catalog.read', 'project.composition.draft', 'validator.run'],
    autonomyLevel: 2,
    status: 'completed',
    progress: 100,
    outputSummary: '5 modul lulus validasi dependensi dan kompatibilitas lintas platform.',
    approvalStatus: 'approved',
    createdAt: '2026-12-09 10:33',
    updatedAt: '2026-12-09 10:40',
  },
  {
    id: 'task_orch_003',
    agentType: 'autonomous_dev_agent',
    projectId: null,
    description: 'Evaluasi keamanan kontrak modul & rekomendasi isolasi izin',
    inputContext: 'Audit berkala katalog modul v2026.12',
    permissionScope: ['security.scan.read', 'sandbox.propose'],
    autonomyLevel: 2,
    status: 'awaiting_approval',
    progress: 90,
    outputSummary: 'Proposal pengetatan validasi permission lintas modul siap ditinjau Admin.',
    approvalStatus: 'pending',
    createdAt: '2026-12-14 08:15',
    updatedAt: '2026-12-14 08:40',
  },
];

export const INITIAL_PROPOSALS: AutonomousProposal[] = [
  {
    id: 'prop_sec_01',
    category: 'Security Improvement',
    title: 'Pengetatan Validasi Izin Lintas Modul pada Runtime',
    summary:
      'Mewajibkan verifikasi deklarasi requiredPermissions sebelum modul Analitik membaca data dari modul Keuangan.',
    findings: [
      'Ditemukan 2 skenario di mana modul laporan dapat meminta ringkasan tanpa memeriksa izin finance.ledger.read secara eksplisit.',
      'Pengujian di lingkungan sandbox terisolasi menunjukkan 100% tes regresi lulus tanpa penurunan performa.',
    ],
    recommendedAction:
      'Terapkan gate pemeriksaan izin berlapis pada Application Runtime dan perbarui kontrak API modul Analitik v1.4.0.',
    riskLevel: 'critical',
    sandboxTestsPassed: true,
    sandboxReport: '42/42 unit & security boundary tests passed · Latensi +0.4ms',
    status: 'awaiting_approval',
    createdAt: '2026-12-14 08:35',
  },
  {
    id: 'prop_mkt_02',
    category: 'Market Research',
    title: 'Peluang Modul Manajemen Donasi & Transparansi Lembaga Sosial',
    summary:
      'Analisis kebutuhan pengguna organisasi menunjukkan peningkatan permintaan 34% untuk pelacakan donasi dan kwitansi otomatis.',
    findings: [
      'Komunitas dan lembaga sosial sering menggabungkan modul Keuangan dengan Catatan secara manual untuk pelaporan donatur.',
      'Belum ada modul khusus kwitansi digital dan kampanye penggalangan dana di katalog saat ini.',
    ],
    recommendedAction:
      'Siapkan spesifikasi modul "Manajemen Donasi" (Draft -> Security Review) sebagai ekstensi kompatibel mod_finance_ledger.',
    riskLevel: 'medium',
    sandboxTestsPassed: true,
    sandboxReport: 'Studi kelayakan & spesifikasi kontrak selesai divalidasi.',
    status: 'awaiting_approval',
    createdAt: '2026-12-13 16:10',
  },
  {
    id: 'prop_ux_03',
    category: 'Product Improvement',
    title: 'Pratinjau Adaptif Tablet & Desktop dengan Perbandingan Versi',
    summary:
      'Menyederhanakan alur pemeriksaan responsivitas pada App Builder agar pengguna pemula lebih cepat memverifikasi navigasi.',
    findings: [
      'Pengguna organisasi menghabiskan 40% waktu di Builder untuk memeriksa tampilan mobile vs desktop.',
      'Pemulihan versi satu klik menurunkan risiko kesalahan konfigurasi modul.',
    ],
    recommendedAction:
      'Aktifkan switcher perangkat Smartphone/Tablet/Desktop dan tombol pulihkan versi langsung di App Builder.',
    riskLevel: 'low',
    sandboxTestsPassed: true,
    sandboxReport: '18/18 UI & layout regression checks passed.',
    status: 'deployed',
    createdAt: '2026-12-11 11:00',
    reviewedBy: 'Alya Pratama',
    reviewedAt: '2026-12-11 13:20',
  },
];

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'tkt_001',
    projectId: 'proj_portal_sekolah',
    title: 'Gagal memasang modul Gerbang Biometrik pada proyek produksi',
    category: 'Kompatibilitas Modul',
    userMessage: 'Mengapa modul Gerbang Biometrik muncul error validasi saat saya coba tambahkan?',
    aiResponse:
      'Solusi Terverifikasi (Dokumentasi Katalog Modul): Modul Gerbang Biometrik saat ini masih berada pada tahap Security Review (status Pending). Sesuai kebijakan lifecycle Platform, hanya modul berstatus Published & Approved yang dapat dipasang pada rancangan aplikasi produksi.',
    solutionType: 'verified',
    status: 'resolved',
    createdAt: '2026-12-12 11:05',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud_001',
    actorName: 'Alya Pratama',
    actorType: 'admin',
    action: 'Menyetujui Rancangan Solusi',
    targetType: 'project',
    targetId: 'proj_portal_sekolah',
    details: 'SolutionBlueprint sol_portal_sekolah disetujui dan diteruskan ke Module Agent.',
    riskLevel: 'medium',
    timestamp: '2026-12-09 10:32',
  },
  {
    id: 'aud_002',
    actorName: 'Module Agent',
    actorType: 'agent',
    action: 'Validasi Komposisi Modul Selesai',
    targetType: 'agent_task',
    targetId: 'task_orch_002',
    details: '5 modul lulus uji dependensi dan kompatibilitas Android, iOS, dan Web.',
    riskLevel: 'low',
    timestamp: '2026-12-09 10:40',
  },
  {
    id: 'aud_003',
    actorName: 'Autonomous Development Agent',
    actorType: 'agent',
    action: 'Mengajukan Proposal Keamanan Kritis',
    targetType: 'proposal',
    targetId: 'prop_sec_01',
    details: 'Proposal pengetatan validasi izin lintas modul menunggu persetujuan Platform Admin.',
    riskLevel: 'critical',
    timestamp: '2026-12-14 08:35',
  },
];

export const INITIAL_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'notif_1',
    title: 'Persetujuan Keamanan Kritis Menunggu',
    message:
      'Autonomous Development Agent mengajukan proposal "Pengetatan Validasi Izin Lintas Modul" yang membutuhkan persetujuan Admin.',
    type: 'approval',
    read: false,
    timestamp: '2026-12-14 08:35',
    actionTab: 'autonomous',
  },
  {
    id: 'notif_2',
    title: 'Riset Pasar Baru Tersedia',
    message: 'Proposal peluang "Modul Manajemen Donasi & Transparansi" siap ditinjau.',
    type: 'agent',
    read: false,
    timestamp: '2026-12-13 16:10',
    actionTab: 'autonomous',
  },
  {
    id: 'notif_3',
    title: 'Versi 1.2.0 Portal Operasional Sekolah Tersimpan',
    message: 'Validasi 5 modul lintas Android, iOS, dan Web selesai tanpa error.',
    type: 'validation',
    read: true,
    timestamp: '2026-12-13 14:20',
    actionTab: 'builder',
  },
];

export { INITIAL_WORKSPACES };
