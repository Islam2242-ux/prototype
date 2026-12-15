import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  appendAuditLogToFirestore,
  loadUserCloudSummary,
  saveProjectToFirestore,
  saveProposalToFirestore,
  saveTicketToFirestore,
  saveWorkspaceToFirestore,
  syncUserProfileToFirestore,
} from '../lib/firestoreSync';
import {
  AgentGovernanceConfig,
  AgentTask,
  AgentType,
  AuditLogEntry,
  AutonomyLevel,
  AutonomousProposal,
  ModuleCompositionPlan,
  ModuleMetadata,
  NavTab,
  NavigationItem,
  PlatformNotification,
  PlatformTarget,
  ProjectApp,
  SolutionBlueprint,
  SupportTicket,
  UIThemeConfig,
  UserRole,
  Workspace,
} from '../domain/types';
import { MODULE_CATALOG } from '../domain/moduleCatalog';
import {
  INITIAL_AGENT_GOVERNANCE,
  INITIAL_AGENT_TASKS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_PROPOSALS,
  INITIAL_TICKETS,
  INITIAL_WORKSPACES,
} from '../domain/seedData';
import {
  buildDefaultConfigsForModules,
  canUserPerformAction,
  composeNavigationFromModules,
  incrementSemver,
  resolveDependenciesWithAutoAdd,
  validateModuleSelection,
} from '../domain/platformEngine';
import {
  invokeAutonomousAgent,
  invokeModuleAgent,
  invokeSolutionAgent,
  invokeSupportAgent,
} from '../lib/agentApi';

const STORAGE_KEY = 'modulai_platform_state_v1';

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

interface StoredState {
  workspaces: Workspace[];
  projects: ProjectApp[];
  agentGovernance: AgentGovernanceConfig[];
  agentTasks: AgentTask[];
  proposals: AutonomousProposal[];
  tickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  notifications: PlatformNotification[];
  activeWorkspaceId: string;
  activeProjectId: string;
  currentRole: UserRole;
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.workspaces && parsed.projects && parsed.projects.length > 0) {
        return {
          workspaces: parsed.workspaces,
          projects: parsed.projects,
          agentGovernance: parsed.agentGovernance ?? INITIAL_AGENT_GOVERNANCE,
          agentTasks: parsed.agentTasks ?? INITIAL_AGENT_TASKS,
          proposals: parsed.proposals ?? INITIAL_PROPOSALS,
          tickets: parsed.tickets ?? INITIAL_TICKETS,
          auditLogs: parsed.auditLogs ?? INITIAL_AUDIT_LOGS,
          notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
          activeWorkspaceId: parsed.activeWorkspaceId ?? parsed.workspaces[0].id,
          activeProjectId: parsed.activeProjectId ?? parsed.projects[0].id,
          currentRole: parsed.currentRole ?? 'platform_admin',
        };
      }
    }
  } catch {
    // fallback to seed data
  }
  return {
    workspaces: INITIAL_WORKSPACES,
    projects: INITIAL_PROJECTS,
    agentGovernance: INITIAL_AGENT_GOVERNANCE,
    agentTasks: INITIAL_AGENT_TASKS,
    proposals: INITIAL_PROPOSALS,
    tickets: INITIAL_TICKETS,
    auditLogs: INITIAL_AUDIT_LOGS,
    notifications: INITIAL_NOTIFICATIONS,
    activeWorkspaceId: INITIAL_WORKSPACES[0].id,
    activeProjectId: INITIAL_PROJECTS[0].id,
    currentRole: 'platform_admin',
  };
}

interface PlatformContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  cloudStatus: string;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  currentUserName: string;
  currentUserEmail: string;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;

  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  agentSubTab: 'solution' | 'module' | 'orchestrator';
  setAgentSubTab: (sub: 'solution' | 'module' | 'orchestrator') => void;

  catalog: ModuleMetadata[];
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  setActiveWorkspaceId: (id: string) => void;
  projects: ProjectApp[];
  workspaceProjects: ProjectApp[];
  activeProject: ProjectApp;
  setActiveProjectId: (id: string) => void;

  agentGovernance: AgentGovernanceConfig[];
  agentTasks: AgentTask[];
  proposals: AutonomousProposal[];
  tickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  notifications: PlatformNotification[];
  unreadNotificationCount: number;

  busyAction: string | null;
  bannerMessage: { type: 'success' | 'error' | 'info'; text: string } | null;
  clearBanner: () => void;

  createWorkspace: (name: string, type: 'individual' | 'organization', description: string) => void;
  addWorkspaceMember: (name: string, email: string, role: UserRole) => void;
  createProject: (name: string, description: string, targetPlatforms: PlatformTarget[]) => ProjectApp;
  updateProjectMeta: (
    projectId: string,
    updates: { name?: string; description?: string; targetPlatforms?: PlatformTarget[] }
  ) => void;

  runSolutionAgent: (projectId: string, prompt: string, revisionNotes?: string) => Promise<void>;
  approveSolutionBlueprint: (projectId: string) => void;
  requestSolutionRevision: (projectId: string, notes: string) => void;
  rejectSolutionBlueprint: (projectId: string) => void;

  runModuleAgent: (projectId: string) => Promise<void>;
  approveModuleComposition: (projectId: string) => void;
  rejectModuleComposition: (projectId: string) => void;

  toggleProjectModule: (projectId: string, moduleId: string) => void;
  autoFixProjectDependencies: (projectId: string) => void;
  updateModuleConfig: (
    projectId: string,
    moduleId: string,
    key: string,
    value: string | boolean | number
  ) => void;
  updateNavigationItems: (projectId: string, items: NavigationItem[]) => void;
  updateUiTheme: (projectId: string, partial: Partial<UIThemeConfig>) => void;
  saveApplicationVersion: (
    projectId: string,
    summary: string,
    bump?: 'patch' | 'minor' | 'major'
  ) => void;
  restoreApplicationVersion: (projectId: string, version: string) => void;

  askSupportAgent: (question: string, projectId: string | null) => Promise<void>;
  escalateTicket: (ticketId: string) => void;
  resolveTicket: (ticketId: string) => void;

  runAutonomousResearch: (
    category: AutonomousProposal['category'],
    focusTopic: string
  ) => Promise<void>;
  reviewProposal: (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'deployed'
  ) => void;
  updateAgentAutonomy: (agentType: AgentType, level: AutonomyLevel) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StoredState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [agentSubTab, setAgentSubTab] = useState<'solution' | 'module' | 'orchestrator'>('solution');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('Mode Demo Lokal (Siap Sinkron Cloud)');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setCloudStatus(`Tersambung ke Firebase (${user.email})`);
        try {
          await syncUserProfileToFirestore();
          const summary = await loadUserCloudSummary();
          if (summary) {
            setCloudStatus(
              `Tersinkronisasi Firebase · ${summary.projectCount} proyek, ${summary.auditCount} audit`
            );
          }
        } catch {
          setCloudStatus('Tersambung ke Firebase Auth');
        }
      } else {
        setCloudStatus('Mode Demo Lokal (Masuk Google untuk sinkron Firestore)');
      }
    });
    return unsub;
  }, []);

  const currentUserName = firebaseUser?.displayName || 'Alya Pratama';
  const currentUserEmail = firebaseUser?.email || 'alya.pratama@nusantara.edu';

  const activeWorkspace = useMemo(
    () =>
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) || state.workspaces[0],
    [state.workspaces, state.activeWorkspaceId]
  );

  const workspaceProjects = useMemo(
    () => state.projects.filter((p) => p.workspaceId === activeWorkspace.id),
    [state.projects, activeWorkspace.id]
  );

  const activeProject = useMemo(
    () =>
      state.projects.find((p) => p.id === state.activeProjectId) ||
      workspaceProjects[0] ||
      state.projects[0],
    [state.projects, state.activeProjectId, workspaceProjects]
  );

  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const notify = (type: 'success' | 'error' | 'info', text: string) => {
    setBannerMessage({ type, text });
  };

  const pushAudit = (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'>,
    prevLogs?: AuditLogEntry[]
  ): AuditLogEntry => {
    const full: AuditLogEntry = {
      ...entry,
      id: makeId('aud'),
      timestamp: nowTimestamp(),
    };
    if (firebaseUser) {
      void appendAuditLogToFirestore(full).catch(() => {});
    }
    if (!prevLogs) {
      setState((prev) => ({
        ...prev,
        auditLogs: [full, ...prev.auditLogs].slice(0, 100),
      }));
    }
    return full;
  };

  const signInWithGoogle = async () => {
    try {
      setBusyAction('auth');
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserProfileToFirestore();
      notify('success', `Masuk berhasil sebagai ${cred.user.displayName || cred.user.email}.`);
      pushAudit({
        actorName: cred.user.displayName || cred.user.email || 'Pengguna',
        actorType: 'user',
        action: 'Autentikasi Google Sign-In Berhasil',
        targetType: 'security',
        targetId: cred.user.uid,
        details: 'Sesi Firebase terverifikasi dan sinkronisasi Firestore aktif.',
        riskLevel: 'low',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      notify('error', `Autentikasi gagal: ${msg}`);
    } finally {
      setBusyAction(null);
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      notify('info', 'Anda telah keluar dari sesi Firebase. Kembali ke mode demo lokal.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal keluar dari sesi.');
    }
  };

  const setCurrentRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, currentRole: role }));
    pushAudit({
      actorName: currentUserName,
      actorType: role === 'platform_admin' ? 'admin' : 'user',
      action: `Mengubah Peran Aktif ke ${role}`,
      targetType: 'security',
      targetId: activeWorkspace.id,
      details: `Simulasi/pengaturan RBAC peran aktif menjadi ${role}.`,
      riskLevel: 'medium',
    });
    notify('info', `Peran RBAC aktif diubah menjadi ${role}.`);
  };

  const setActiveWorkspaceId = (id: string) => {
    setState((prev) => {
      const wsProjects = prev.projects.filter((p) => p.workspaceId === id);
      return {
        ...prev,
        activeWorkspaceId: id,
        activeProjectId: wsProjects[0]?.id ?? prev.activeProjectId,
      };
    });
  };

  const setActiveProjectId = (id: string) => {
    setState((prev) => ({ ...prev, activeProjectId: id }));
  };

  const createWorkspace = (
    name: string,
    type: 'individual' | 'organization',
    description: string
  ) => {
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      notify('error', 'Nama workspace minimal 3 karakter.');
      return;
    }
    const ws: Workspace = {
      id: makeId('ws'),
      name: cleanName,
      type,
      ownerId: firebaseUser?.uid || 'demo_admin',
      description: description.trim() || 'Workspace pengembangan aplikasi modular.',
      members: [
        {
          id: makeId('mem'),
          name: currentUserName,
          email: currentUserEmail,
          role: type === 'organization' ? 'org_owner' : 'individual',
          joinedAt: nowTimestamp().slice(0, 10),
        },
      ],
      createdAt: nowTimestamp().slice(0, 10),
    };
    const audit = pushAudit(
      {
        actorName: currentUserName,
        actorType: 'user',
        action: 'Membuat Workspace Baru',
        targetType: 'workspace',
        targetId: ws.id,
        details: `Workspace ${ws.type} "${ws.name}" dibuat.`,
        riskLevel: 'low',
      },
      state.auditLogs
    );
    setState((prev) => ({
      ...prev,
      workspaces: [ws, ...prev.workspaces],
      activeWorkspaceId: ws.id,
      auditLogs: [audit, ...prev.auditLogs],
    }));
    if (firebaseUser) void saveWorkspaceToFirestore(ws).catch(() => {});
    notify('success', `Workspace "${ws.name}" berhasil dibuat.`);
  };

  const addWorkspaceMember = (name: string, email: string, role: UserRole) => {
    if (!canUserPerformAction(state.currentRole, 'manage_org_members')) {
      notify('error', 'Akses ditolak (RBAC): Hanya Org Owner, Org Admin, atau Platform Admin yang dapat menambah anggota.');
      return;
    }
    if (!name.trim() || !email.includes('@')) {
      notify('error', 'Masukkan nama dan alamat email anggota yang valid.');
      return;
    }
    const member = {
      id: makeId('mem'),
      name: name.trim(),
      email: email.trim(),
      role,
      joinedAt: nowTimestamp().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((ws) =>
        ws.id === activeWorkspace.id
          ? { ...ws, members: [...ws.members, member] }
          : ws
      ),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'admin',
      action: 'Menambahkan Anggota Workspace',
      targetType: 'workspace',
      targetId: activeWorkspace.id,
      details: `${member.name} (${member.email}) ditambahkan dengan peran ${role}.`,
      riskLevel: 'medium',
    });
    notify('success', `Anggota "${member.name}" berhasil ditambahkan ke ${activeWorkspace.name}.`);
  };

  const createProject = (
    name: string,
    description: string,
    targetPlatforms: PlatformTarget[]
  ): ProjectApp => {
    const baseModules = ['mod_auth_rbac'];
    const baseConfigs = buildDefaultConfigsForModules(baseModules, MODULE_CATALOG);
    const baseNav = composeNavigationFromModules(baseModules, MODULE_CATALOG);
    const cleanName = name.trim() || 'Aplikasi Modular Baru';
    const platforms: PlatformTarget[] =
      targetPlatforms.length > 0 ? targetPlatforms : ['Android', 'iOS', 'Web'];
    const ts = nowTimestamp();
    const proj: ProjectApp = {
      id: makeId('proj'),
      workspaceId: activeWorkspace.id,
      ownerId: firebaseUser?.uid || 'demo_admin',
      name: cleanName,
      description:
        description.trim() || 'Proyek aplikasi modular baru menunggu analisis Solution Agent.',
      targetPlatforms: platforms,
      status: 'discovery',
      selectedModuleIds: baseModules,
      moduleConfigs: baseConfigs,
      navigationItems: baseNav,
      uiTheme: {
        accentColor: 'cobalt',
        layoutMode: 'sidebar',
        density: 'comfortable',
        appTitle: cleanName,
        tagline: 'Disusun di ModulAI Platform',
      },
      currentVersion: '0.1.0',
      versions: [
        {
          version: '0.1.0',
          createdAt: ts,
          authorName: currentUserName,
          summary: 'Inisialisasi proyek dengan fondasi Autentikasi & RBAC Inti.',
          selectedModuleIds: baseModules,
          moduleConfigs: baseConfigs,
          navigationItems: baseNav,
          uiTheme: {
            accentColor: 'cobalt',
            layoutMode: 'sidebar',
            density: 'comfortable',
            appTitle: cleanName,
            tagline: 'Disusun di ModulAI Platform',
          },
        },
      ],
      solutionBlueprint: null,
      moduleComposition: null,
      createdAt: ts.slice(0, 10),
      updatedAt: ts,
    };

    const audit = pushAudit(
      {
        actorName: currentUserName,
        actorType: 'user',
        action: 'Membuat Proyek Aplikasi',
        targetType: 'project',
        targetId: proj.id,
        details: `Proyek "${proj.name}" dibuat pada workspace "${activeWorkspace.name}".`,
        riskLevel: 'low',
      },
      state.auditLogs
    );

    setState((prev) => ({
      ...prev,
      projects: [proj, ...prev.projects],
      activeProjectId: proj.id,
      auditLogs: [audit, ...prev.auditLogs],
    }));
    if (firebaseUser) void saveProjectToFirestore(proj).catch(() => {});
    notify('success', `Proyek "${proj.name}" berhasil dibuat. Lanjutkan ke Solution Agent.`);
    return proj;
  };

  const updateProjectMeta = (
    projectId: string,
    updates: { name?: string; description?: string; targetPlatforms?: PlatformTarget[] }
  ) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const next: ProjectApp = {
          ...p,
          ...updates,
          updatedAt: nowTimestamp(),
        };
        if (firebaseUser) void saveProjectToFirestore(next).catch(() => {});
        return next;
      }),
    }));
    notify('success', 'Informasi proyek berhasil diperbarui.');
  };

  const runSolutionAgent = async (
    projectId: string,
    prompt: string,
    revisionNotes?: string
  ) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return;
    const taskId = makeId('task');
    const startedAt = nowTimestamp();
    const runningTask: AgentTask = {
      id: taskId,
      agentType: 'solution_agent',
      projectId,
      description: `Analisis kebutuhan untuk "${project.name}"`,
      inputContext: prompt.slice(0, 200),
      permissionScope: ['project.context.read', 'blueprint.draft.write'],
      autonomyLevel:
        state.agentGovernance.find((g) => g.agentType === 'solution_agent')?.autonomyLevel ?? 1,
      status: 'running',
      progress: 35,
      outputSummary: 'Solution Agent sedang memetakan kebutuhan fungsional dan modul...',
      approvalStatus: 'pending',
      createdAt: startedAt,
      updatedAt: startedAt,
    };

    setBusyAction('solution_agent');
    setState((prev) => ({
      ...prev,
      agentTasks: [runningTask, ...prev.agentTasks],
    }));

    try {
      const result = await invokeSolutionAgent({
        prompt,
        projectName: project.name,
        targetPlatforms: project.targetPlatforms,
        revisionNotes,
      });

      const blueprint: SolutionBlueprint = {
        id: makeId('sol'),
        projectId,
        prompt,
        ...result,
        status: 'draft',
        revisionNotes,
        createdAt: nowTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? { ...p, solutionBlueprint: blueprint, status: 'discovery', updatedAt: nowTimestamp() }
            : p
        ),
        agentTasks: prev.agentTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'awaiting_approval',
                progress: 90,
                outputSummary: `Rancangan solusi selesai dengan ${blueprint.recommendedModuleIds.length} rekomendasi modul. Menunggu persetujuan pengguna.`,
                updatedAt: nowTimestamp(),
              }
            : t
        ),
        notifications: [
          {
            id: makeId('notif'),
            title: 'Rancangan Solution Agent Siap Ditinjau',
            message: `Tinjau dan setujui rancangan solusi untuk "${project.name}" sebelum diteruskan ke Module Agent.`,
            type: 'approval',
            read: false,
            timestamp: nowTimestamp(),
            actionTab: 'agents',
          },
          ...prev.notifications,
        ],
      }));

      pushAudit({
        actorName: 'Solution Agent',
        actorType: 'agent',
        action: 'Menghasilkan Solution Blueprint',
        targetType: 'project',
        targetId: projectId,
        details: `Blueprint ${blueprint.id} menunggu tinjauan dan persetujuan manusia.`,
        riskLevel: 'low',
      });
      notify('success', 'Solution Agent selesai menyusun rancangan. Silakan tinjau dan setujui.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan Solution Agent.';
      setState((prev) => ({
        ...prev,
        agentTasks: prev.agentTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'failed',
                progress: 100,
                errorInfo: msg,
                outputSummary: 'Eksekusi gagal. Periksa pesan error.',
                updatedAt: nowTimestamp(),
              }
            : t
        ),
      }));
      notify('error', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const approveSolutionBlueprint = (projectId: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project?.solutionBlueprint) return;
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId && p.solutionBlueprint
          ? {
              ...p,
              status: 'composing',
              solutionBlueprint: {
                ...p.solutionBlueprint,
                status: 'approved',
                approvedAt: ts,
                approvedBy: currentUserName,
              },
              updatedAt: ts,
            }
          : p
      ),
      agentTasks: prev.agentTasks.map((t) =>
        t.projectId === projectId && t.agentType === 'solution_agent' && t.status === 'awaiting_approval'
          ? { ...t, status: 'completed', progress: 100, approvalStatus: 'approved', updatedAt: ts }
          : t
      ),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: 'Menyetujui Rancangan Solusi',
      targetType: 'project',
      targetId: projectId,
      details: `Rancangan ${project.solutionBlueprint.id} disetujui dan diteruskan ke Module Agent.`,
      riskLevel: 'medium',
    });
    setAgentSubTab('module');
    notify('success', 'Rancangan solusi disetujui! Orchestrator meneruskan konteks ke Module Agent.');
  };

  const requestSolutionRevision = (projectId: string, notes: string) => {
    if (!notes.trim()) {
      notify('error', 'Tuliskan catatan revisi agar Solution Agent dapat menyesuaikan rancangan.');
      return;
    }
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId && p.solutionBlueprint
          ? {
              ...p,
              solutionBlueprint: {
                ...p.solutionBlueprint,
                status: 'needs_revision',
                revisionNotes: notes.trim(),
              },
              updatedAt: nowTimestamp(),
            }
          : p
      ),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: 'Meminta Revisi Solution Blueprint',
      targetType: 'project',
      targetId: projectId,
      details: notes.trim().slice(0, 300),
      riskLevel: 'low',
    });
    notify('info', 'Catatan revisi disimpan. Klik "Analisis Ulang dengan Revisi" untuk memperbarui rancangan.');
  };

  const rejectSolutionBlueprint = (projectId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId && p.solutionBlueprint
          ? {
              ...p,
              solutionBlueprint: { ...p.solutionBlueprint, status: 'rejected' },
              updatedAt: nowTimestamp(),
            }
          : p
      ),
      agentTasks: prev.agentTasks.map((t) =>
        t.projectId === projectId && t.agentType === 'solution_agent' && t.status === 'awaiting_approval'
          ? { ...t, status: 'rejected', approvalStatus: 'rejected', updatedAt: nowTimestamp() }
          : t
      ),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: 'Menolak Rancangan Solusi',
      targetType: 'project',
      targetId: projectId,
      details: 'Pengguna menolak rekomendasi Solution Agent.',
      riskLevel: 'low',
    });
    notify('info', 'Rancangan solusi ditolak. Anda dapat menulis ulang kebutuhan proyek.');
  };

  const runModuleAgent = async (projectId: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project?.solutionBlueprint || project.solutionBlueprint.status !== 'approved') {
      notify('error', 'Rancangan solusi harus disetujui pengguna terlebih dahulu sebelum Module Agent berjalan (PRD §6.2).');
      return;
    }

    const taskId = makeId('task');
    const startedAt = nowTimestamp();
    setBusyAction('module_agent');
    setState((prev) => ({
      ...prev,
      agentTasks: [
        {
          id: taskId,
          agentType: 'module_agent',
          projectId,
          description: `Penemuan, validasi dependensi & komposisi modul untuk "${project.name}"`,
          inputContext: `Blueprint ${project.solutionBlueprint?.id}`,
          permissionScope: ['catalog.read', 'project.composition.draft', 'validator.run'],
          autonomyLevel:
            state.agentGovernance.find((g) => g.agentType === 'module_agent')?.autonomyLevel ?? 2,
          status: 'running',
          progress: 40,
          outputSummary: 'Module Agent sedang memeriksa katalog resmi, dependensi, dan kompatibilitas...',
          approvalStatus: 'pending',
          createdAt: startedAt,
          updatedAt: startedAt,
        },
        ...prev.agentTasks,
      ],
    }));

    try {
      const response = await invokeModuleAgent({
        solutionBlueprint: project.solutionBlueprint,
        targetPlatforms: project.targetPlatforms,
      });

      const publishedIds = new Set(
        MODULE_CATALOG.filter(
          (m) => m.lifecycleStatus === 'Published' && m.approvalStatus === 'Approved'
        ).map((m) => m.id)
      );
      const validSelected = response.selectedModuleIds.filter((id) => publishedIds.has(id));
      const { resolvedIds, addedDependencies } = resolveDependenciesWithAutoAdd(
        validSelected.length > 0 ? validSelected : ['mod_auth_rbac'],
        MODULE_CATALOG
      );
      const validationReport = validateModuleSelection(
        resolvedIds,
        project.targetPlatforms,
        MODULE_CATALOG
      );
      const moduleConfigs = buildDefaultConfigsForModules(
        resolvedIds,
        MODULE_CATALOG,
        project.moduleConfigs
      );
      const navigationItems = composeNavigationFromModules(resolvedIds, MODULE_CATALOG);
      const safeAccent = (['cobalt', 'emerald', 'slate', 'amber'] as const).includes(
        response.accentColor
      )
        ? response.accentColor
        : 'cobalt';
      const safeLayout = (['sidebar', 'tabs', 'compact'] as const).includes(response.layoutMode)
        ? response.layoutMode
        : 'sidebar';

      const plan: ModuleCompositionPlan = {
        id: makeId('comp'),
        projectId,
        solutionId: project.solutionBlueprint.id,
        selectedModuleIds: resolvedIds,
        resolvedDependencies: addedDependencies,
        rationale: response.rationale,
        unavailableRequestedModules: response.unavailableRequestedModules,
        moduleConfigs,
        navigationItems,
        uiTheme: {
          accentColor: safeAccent,
          layoutMode: safeLayout,
          density: 'comfortable',
          appTitle: response.appTitle || project.name,
          tagline: response.tagline || project.description.slice(0, 60),
        },
        validationReport,
        status: 'pending_approval',
        createdAt: nowTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, moduleComposition: plan, updatedAt: nowTimestamp() } : p
        ),
        agentTasks: prev.agentTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'awaiting_approval',
                progress: 90,
                outputSummary: `${resolvedIds.length} modul dikomposisikan dan divalidasi. Menunggu persetujuan pemasangan.`,
                updatedAt: nowTimestamp(),
              }
            : t
        ),
      }));

      pushAudit({
        actorName: 'Module Agent',
        actorType: 'agent',
        action: 'Menyusun Rencana Komposisi Modul',
        targetType: 'project',
        targetId: projectId,
        details: `${resolvedIds.length} modul dipilih (${addedDependencies.length} dependensi ditambahkan otomatis).`,
        riskLevel: 'low',
      });
      notify('success', 'Module Agent selesai menyusun dan memvalidasi modul. Setujui untuk membuka App Builder.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan Module Agent.';
      setState((prev) => ({
        ...prev,
        agentTasks: prev.agentTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'failed',
                progress: 100,
                errorInfo: msg,
                outputSummary: 'Komposisi modul gagal diproses.',
                updatedAt: nowTimestamp(),
              }
            : t
        ),
      }));
      notify('error', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const approveModuleComposition = (projectId: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    const plan = project?.moduleComposition;
    if (!project || !plan) return;
    const ts = nowTimestamp();
    const nextVersion = incrementSemver(project.currentVersion, 'minor');

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const updated: ProjectApp = {
          ...p,
          status: plan.validationReport.isValid ? 'validated' : 'building',
          selectedModuleIds: plan.selectedModuleIds,
          moduleConfigs: plan.moduleConfigs,
          navigationItems: plan.navigationItems,
          uiTheme: plan.uiTheme,
          currentVersion: nextVersion,
          versions: [
            {
              version: nextVersion,
              createdAt: ts,
              authorName: currentUserName,
              summary: `Persetujuan komposisi Module Agent (${plan.selectedModuleIds.length} modul).`,
              selectedModuleIds: plan.selectedModuleIds,
              moduleConfigs: plan.moduleConfigs,
              navigationItems: plan.navigationItems,
              uiTheme: plan.uiTheme,
            },
            ...p.versions,
          ],
          moduleComposition: { ...plan, status: 'approved', approvedAt: ts },
          updatedAt: ts,
        };
        if (firebaseUser) void saveProjectToFirestore(updated).catch(() => {});
        return updated;
      }),
      agentTasks: prev.agentTasks.map((t) =>
        t.projectId === projectId && t.agentType === 'module_agent' && t.status === 'awaiting_approval'
          ? { ...t, status: 'completed', progress: 100, approvalStatus: 'approved', updatedAt: ts }
          : t
      ),
    }));

    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: 'Menyetujui Pemasangan Komposisi Modul',
      targetType: 'project',
      targetId: projectId,
      details: `${plan.selectedModuleIds.length} modul dipasang ke proyek "${project.name}" sebagai versi ${nextVersion}.`,
      riskLevel: 'medium',
    });
    setActiveTab('builder');
    notify('success', `Komposisi modul disetujui dan diterapkan sebagai versi ${nextVersion} di App Builder.`);
  };

  const rejectModuleComposition = (projectId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId && p.moduleComposition
          ? {
              ...p,
              moduleComposition: { ...p.moduleComposition, status: 'rejected' },
              updatedAt: nowTimestamp(),
            }
          : p
      ),
    }));
    notify('info', 'Rencana komposisi ditolak. Anda dapat mengatur modul secara manual di Katalog atau App Builder.');
  };

  const toggleProjectModule = (projectId: string, moduleId: string) => {
    const mod = MODULE_CATALOG.find((m) => m.id === moduleId);
    if (!mod) return;

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const exists = p.selectedModuleIds.includes(moduleId);
        const nextIds = exists
          ? p.selectedModuleIds.filter((id) => id !== moduleId)
          : [...p.selectedModuleIds, moduleId];
        const nextConfigs = buildDefaultConfigsForModules(nextIds, MODULE_CATALOG, p.moduleConfigs);
        const nextNav = composeNavigationFromModules(nextIds, MODULE_CATALOG);
        const report = validateModuleSelection(nextIds, p.targetPlatforms, MODULE_CATALOG);
        const updated: ProjectApp = {
          ...p,
          selectedModuleIds: nextIds,
          moduleConfigs: nextConfigs,
          navigationItems: nextNav,
          status: report.isValid ? 'validated' : 'building',
          updatedAt: nowTimestamp(),
        };
        if (firebaseUser) void saveProjectToFirestore(updated).catch(() => {});
        return updated;
      }),
    }));

    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: `Mengubah Modul "${mod.name}" pada Proyek`,
      targetType: 'module',
      targetId: moduleId,
      details: `Status pemasangan modul ${mod.id} (${mod.version}) diperbarui.`,
      riskLevel: mod.lifecycleStatus !== 'Published' ? 'high' : 'low',
    });
  };

  const autoFixProjectDependencies = (projectId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        // Strip unapproved modules and resolve approved dependencies
        const approvedOnly = p.selectedModuleIds.filter((id) => {
          const m = MODULE_CATALOG.find((x) => x.id === id);
          return m && m.lifecycleStatus === 'Published' && m.approvalStatus === 'Approved';
        });
        const { resolvedIds } = resolveDependenciesWithAutoAdd(approvedOnly, MODULE_CATALOG);
        const nextConfigs = buildDefaultConfigsForModules(
          resolvedIds,
          MODULE_CATALOG,
          p.moduleConfigs
        );
        const nextNav = composeNavigationFromModules(resolvedIds, MODULE_CATALOG);
        return {
          ...p,
          selectedModuleIds: resolvedIds,
          moduleConfigs: nextConfigs,
          navigationItems: nextNav,
          status: 'validated',
          updatedAt: nowTimestamp(),
        };
      }),
    }));
    notify('success', 'Dependensi yang hilang ditambahkan otomatis dan modul tidak tervalidasi dibersihkan.');
  };

  const updateModuleConfig = (
    projectId: string,
    moduleId: string,
    key: string,
    value: string | boolean | number
  ) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          moduleConfigs: {
            ...p.moduleConfigs,
            [moduleId]: {
              ...(p.moduleConfigs[moduleId] ?? {}),
              [key]: value,
            },
          },
          updatedAt: nowTimestamp(),
        };
      }),
    }));
  };

  const updateNavigationItems = (projectId: string, items: NavigationItem[]) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, navigationItems: items, updatedAt: nowTimestamp() } : p
      ),
    }));
  };

  const updateUiTheme = (projectId: string, partial: Partial<UIThemeConfig>) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? { ...p, uiTheme: { ...p.uiTheme, ...partial }, updatedAt: nowTimestamp() }
          : p
      ),
    }));
  };

  const saveApplicationVersion = (
    projectId: string,
    summary: string,
    bump: 'patch' | 'minor' | 'major' = 'minor'
  ) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return;
    const report = validateModuleSelection(
      project.selectedModuleIds,
      project.targetPlatforms,
      MODULE_CATALOG
    );
    if (!report.isValid) {
      notify('error', 'Perbaiki seluruh error validasi modul sebelum menyimpan versi aplikasi baru.');
      return;
    }
    const nextVersion = incrementSemver(project.currentVersion, bump);
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const updated: ProjectApp = {
          ...p,
          currentVersion: nextVersion,
          status: 'validated',
          versions: [
            {
              version: nextVersion,
              createdAt: ts,
              authorName: currentUserName,
              summary: summary.trim() || `Snapshot versi ${nextVersion}`,
              selectedModuleIds: [...p.selectedModuleIds],
              moduleConfigs: JSON.parse(JSON.stringify(p.moduleConfigs)),
              navigationItems: [...p.navigationItems],
              uiTheme: { ...p.uiTheme },
            },
            ...p.versions,
          ],
          updatedAt: ts,
        };
        if (firebaseUser) void saveProjectToFirestore(updated).catch(() => {});
        return updated;
      }),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: `Menyimpan Versi Aplikasi ${nextVersion}`,
      targetType: 'project',
      targetId: projectId,
      details: summary.trim() || `Snapshot ${nextVersion} disimpan pada "${project.name}".`,
      riskLevel: 'low',
    });
    notify('success', `Versi ${nextVersion} berhasil disimpan ke riwayat aplikasi.`);
  };

  const restoreApplicationVersion = (projectId: string, version: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    const snap = project?.versions.find((v) => v.version === version);
    if (!project || !snap) return;

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              selectedModuleIds: [...snap.selectedModuleIds],
              moduleConfigs: JSON.parse(JSON.stringify(snap.moduleConfigs)),
              navigationItems: [...snap.navigationItems],
              uiTheme: { ...snap.uiTheme },
              currentVersion: snap.version,
              updatedAt: nowTimestamp(),
            }
          : p
      ),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: `Memulihkan Versi Aplikasi ${version}`,
      targetType: 'project',
      targetId: projectId,
      details: `Konfigurasi modul dan UI proyek "${project.name}" dipulihkan ke versi ${version}.`,
      riskLevel: 'medium',
    });
    notify('success', `Rancangan aplikasi berhasil dipulihkan ke versi ${version}.`);
  };

  const askSupportAgent = async (question: string, projectId: string | null) => {
    const proj = state.projects.find((p) => p.id === projectId);
    const contextStr = proj
      ? `Proyek: ${proj.name}, Platform: ${proj.targetPlatforms.join(', ')}, Modul aktif: ${proj.selectedModuleIds.join(', ')}`
      : 'Pertanyaan umum Platform ModulAI';

    setBusyAction('support_agent');
    try {
      const resp = await invokeSupportAgent({
        question,
        projectContext: contextStr,
      });

      const formattedAnswer =
        resp.steps.length > 0
          ? `${resp.answer}\n\nLangkah penyelesaian:\n${resp.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
          : resp.answer;

      const ticket: SupportTicket = {
        id: makeId('tkt'),
        projectId,
        title: question.slice(0, 90),
        category: resp.category || 'Bantuan Platform',
        userMessage: question,
        aiResponse: formattedAnswer,
        solutionType: resp.solutionType === 'verified' ? 'verified' : 'hypothesis',
        status: 'open',
        createdAt: nowTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        tickets: [ticket, ...prev.tickets],
      }));
      if (firebaseUser) void saveTicketToFirestore(ticket).catch(() => {});
      pushAudit({
        actorName: 'Support Agent',
        actorType: 'agent',
        action: 'Menjawab Permintaan Dukungan',
        targetType: 'ticket',
        targetId: ticket.id,
        details: `Kategori: ${ticket.category} · Tipe jawaban: ${ticket.solutionType}`,
        riskLevel: 'low',
      });
      notify('success', 'Support Agent telah menganalisis pertanyaan Anda.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghubungi Support Agent.');
    } finally {
      setBusyAction(null);
    }
  };

  const escalateTicket = (ticketId: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => {
        if (t.id !== ticketId) return t;
        const updated: SupportTicket = {
          ...t,
          status: 'escalated',
          escalatedTo: 'Tim Teknis & Administrator Platform',
        };
        if (firebaseUser) void saveTicketToFirestore(updated).catch(() => {});
        return updated;
      }),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'user',
      action: 'Meeskalasi Tiket Dukungan',
      targetType: 'ticket',
      targetId: ticketId,
      details: 'Masalah diteruskan ke Administrator Platform untuk penanganan lanjutan.',
      riskLevel: 'medium',
    });
    notify('info', 'Tiket dukungan berhasil dieskalasi ke Tim Teknis & Administrator.');
  };

  const resolveTicket = (ticketId: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: 'resolved' } : t
      ),
    }));
    notify('success', 'Tiket ditandai selesai.');
  };

  const runAutonomousResearch = async (
    category: AutonomousProposal['category'],
    focusTopic: string
  ) => {
    setBusyAction('autonomous_dev_agent');
    const taskId = makeId('task');
    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      agentTasks: [
        {
          id: taskId,
          agentType: 'autonomous_dev_agent',
          projectId: null,
          description: `${category}: ${focusTopic || 'Evaluasi berkala platform'}`,
          inputContext: focusTopic || category,
          permissionScope: ['research.market', 'security.scan.read', 'sandbox.propose'],
          autonomyLevel:
            state.agentGovernance.find((g) => g.agentType === 'autonomous_dev_agent')
              ?.autonomyLevel ?? 2,
          status: 'running',
          progress: 45,
          outputSummary: 'Autonomous Development Agent sedang menyusun riset & proposal...',
          approvalStatus: 'pending',
          createdAt: ts,
          updatedAt: ts,
        },
        ...prev.agentTasks,
      ],
    }));

    try {
      const resp = await invokeAutonomousAgent({ category, focusTopic });
      const safeRisk = (['low', 'medium', 'high', 'critical'] as const).includes(resp.riskLevel)
        ? resp.riskLevel
        : 'medium';
      const proposal: AutonomousProposal = {
        id: makeId('prop'),
        category: resp.category,
        title: resp.title,
        summary: resp.summary,
        findings: resp.findings,
        recommendedAction: resp.recommendedAction,
        riskLevel: safeRisk,
        sandboxTestsPassed: true,
        sandboxReport: resp.sandboxReport,
        status: 'awaiting_approval',
        createdAt: nowTimestamp(),
      };

      setState((prev) => ({
        ...prev,
        proposals: [proposal, ...prev.proposals],
        agentTasks: prev.agentTasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'awaiting_approval',
                progress: 90,
                outputSummary: `Proposal "${proposal.title}" (risiko ${proposal.riskLevel}) menunggu persetujuan manusia.`,
                updatedAt: nowTimestamp(),
              }
            : t
        ),
        notifications: [
          {
            id: makeId('notif'),
            title: `Proposal Baru: ${proposal.category}`,
            message: `"${proposal.title}" menunggu peninjauan persetujuan manusia.`,
            type: 'approval',
            read: false,
            timestamp: nowTimestamp(),
            actionTab: 'autonomous',
          },
          ...prev.notifications,
        ],
      }));
      if (firebaseUser) void saveProposalToFirestore(proposal).catch(() => {});
      pushAudit({
        actorName: 'Autonomous Development Agent',
        actorType: 'agent',
        action: `Membuat Proposal ${proposal.category}`,
        targetType: 'proposal',
        targetId: proposal.id,
        details: `Proposal "${proposal.title}" (risiko ${proposal.riskLevel}) masuk antrean persetujuan.`,
        riskLevel: proposal.riskLevel,
      });
      notify('success', 'Proposal baru selesai disusun di lingkungan terisolasi dan siap ditinjau.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan Autonomous Dev Agent.';
      setState((prev) => ({
        ...prev,
        agentTasks: prev.agentTasks.map((t) =>
          t.id === taskId
            ? { ...t, status: 'failed', progress: 100, errorInfo: msg, updatedAt: nowTimestamp() }
            : t
        ),
      }));
      notify('error', msg);
    } finally {
      setBusyAction(null);
    }
  };

  const reviewProposal = (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'deployed'
  ) => {
    const proposal = state.proposals.find((p) => p.id === proposalId);
    if (!proposal) return;
    if (
      (proposal.riskLevel === 'high' || proposal.riskLevel === 'critical' || decision === 'deployed') &&
      !canUserPerformAction(state.currentRole, 'approve_critical_proposal')
    ) {
      notify(
        'error',
        `Akses ditolak (RBAC): Peran "${state.currentRole}" tidak berwenang menyetujui/menerapkan perubahan berisiko ${proposal.riskLevel}. Wajib persetujuan Platform Admin atau Org Owner.`
      );
      return;
    }

    const ts = nowTimestamp();
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => {
        if (p.id !== proposalId) return p;
        const updated: AutonomousProposal = {
          ...p,
          status: decision,
          reviewedBy: currentUserName,
          reviewedAt: ts,
        };
        if (firebaseUser) void saveProposalToFirestore(updated).catch(() => {});
        return updated;
      }),
      agentTasks: prev.agentTasks.map((t) =>
        t.agentType === 'autonomous_dev_agent' && t.status === 'awaiting_approval'
          ? {
              ...t,
              status: decision === 'rejected' ? 'rejected' : 'completed',
              progress: 100,
              approvalStatus: decision === 'rejected' ? 'rejected' : 'approved',
              updatedAt: ts,
            }
          : t
      ),
    }));

    pushAudit({
      actorName: currentUserName,
      actorType: 'admin',
      action:
        decision === 'approved'
          ? 'Menyetujui Proposal Autonomous Agent'
          : decision === 'deployed'
            ? 'Menerapkan Proposal ke Produksi (Terotorisasi)'
            : 'Menolak Proposal Autonomous Agent',
      targetType: 'proposal',
      targetId: proposalId,
      details: `"${proposal.title}" berstatus ${decision} (risiko: ${proposal.riskLevel}).`,
      riskLevel: proposal.riskLevel,
    });
    notify(
      decision === 'rejected' ? 'info' : 'success',
      `Proposal "${proposal.title}" diperbarui menjadi ${decision}.`
    );
  };

  const updateAgentAutonomy = (agentType: AgentType, level: AutonomyLevel) => {
    if (!canUserPerformAction(state.currentRole, 'change_agent_autonomy')) {
      notify(
        'error',
        'Akses ditolak (RBAC): Perubahan tingkat otonomi AI Agent memerlukan peran Platform Admin atau Org Owner.'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      agentGovernance: prev.agentGovernance.map((g) =>
        g.agentType === agentType ? { ...g, autonomyLevel: level } : g
      ),
    }));
    pushAudit({
      actorName: currentUserName,
      actorType: 'admin',
      action: `Mengubah Tingkat Otonomi ${agentType} ke Level ${level}`,
      targetType: 'security',
      targetId: agentType,
      details: `Tata kelola otonomi AI Agent diperbarui ke Level ${level}.`,
      riskLevel: level >= 3 ? 'high' : 'medium',
    });
    notify('success', `Tingkat otonomi ${agentType} diatur ke Level ${level}.`);
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  return (
    <PlatformContext.Provider
      value={{
        firebaseUser,
        authReady,
        cloudStatus,
        signInWithGoogle,
        signOutUser,
        currentUserName,
        currentUserEmail,
        currentRole: state.currentRole,
        setCurrentRole,
        activeTab,
        setActiveTab,
        agentSubTab,
        setAgentSubTab,
        catalog: MODULE_CATALOG,
        workspaces: state.workspaces,
        activeWorkspace,
        setActiveWorkspaceId,
        projects: state.projects,
        workspaceProjects,
        activeProject,
        setActiveProjectId,
        agentGovernance: state.agentGovernance,
        agentTasks: state.agentTasks,
        proposals: state.proposals,
        tickets: state.tickets,
        auditLogs: state.auditLogs,
        notifications: state.notifications,
        unreadNotificationCount,
        busyAction,
        bannerMessage,
        clearBanner: () => setBannerMessage(null),
        createWorkspace,
        addWorkspaceMember,
        createProject,
        updateProjectMeta,
        runSolutionAgent,
        approveSolutionBlueprint,
        requestSolutionRevision,
        rejectSolutionBlueprint,
        runModuleAgent,
        approveModuleComposition,
        rejectModuleComposition,
        toggleProjectModule,
        autoFixProjectDependencies,
        updateModuleConfig,
        updateNavigationItems,
        updateUiTheme,
        saveApplicationVersion,
        restoreApplicationVersion,
        askSupportAgent,
        escalateTicket,
        resolveTicket,
        runAutonomousResearch,
        reviewProposal,
        updateAgentAutonomy,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
