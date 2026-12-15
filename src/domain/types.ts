export type UserRole =
  | 'individual'
  | 'org_owner'
  | 'org_admin'
  | 'member'
  | 'platform_admin';

export type PlatformTarget =
  | 'Android'
  | 'iOS'
  | 'Web'
  | 'Windows'
  | 'macOS'
  | 'Linux';

export type ModuleLifecycleStatus =
  | 'Draft'
  | 'Development'
  | 'Testing'
  | 'Security Review'
  | 'Compatibility Validation'
  | 'Approval'
  | 'Published'
  | 'Deprecated'
  | 'Retired';

export type ModuleCategory =
  | 'Auth & Keamanan'
  | 'Produktivitas'
  | 'Keuangan'
  | 'Organisasi & Tim'
  | 'Data & Inventaris'
  | 'Komunikasi'
  | 'Analitik & Laporan';

export type AutonomyLevel = 0 | 1 | 2 | 3 | 4;

export interface ModuleConfigField {
  key: string;
  label: string;
  type: 'text' | 'boolean' | 'select' | 'number';
  defaultValue: string | boolean | number;
  options?: string[];
  description: string;
}

export interface ModuleUISchema {
  screenTitle: string;
  routeSlug: string;
  iconName: string;
  layoutType: 'list' | 'board' | 'dashboard' | 'form' | 'calendar' | 'feed';
  primaryWidgets: string[];
  sampleMetrics: { label: string; value: string }[];
  sampleItems: { title: string; subtitle: string; status: string }[];
}

export interface ModuleMetadata {
  id: string;
  name: string;
  description: string;
  category: ModuleCategory;
  version: string;
  publisher: string;
  lifecycleStatus: ModuleLifecycleStatus;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  supportedPlatforms: PlatformTarget[];
  dependencies: string[];
  conflictsWith: string[];
  requiredPermissions: string[];
  inputSchema: string[];
  outputSchema: string[];
  configSchema: ModuleConfigField[];
  apiContract: string;
  uiSchema: ModuleUISchema;
  securityNote: string;
  documentation: string;
  changelog: { version: string; date: string; notes: string }[];
}

export interface SolutionBlueprint {
  id: string;
  projectId: string;
  prompt: string;
  problemStatement: string;
  userNeeds: string[];
  recommendedSolution: string;
  alternativeSolutions: { title: string; pros: string; cons: string }[];
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  recommendedModuleIds: string[];
  dependencies: string[];
  constraints: string[];
  potentialRisks: string[];
  proposedStructure: string[];
  clarifyingQuestions: string[];
  status: 'draft' | 'needs_revision' | 'approved' | 'rejected';
  revisionNotes?: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  route: string;
  moduleId: string;
  visible: boolean;
  order: number;
}

export interface UIThemeConfig {
  accentColor: 'cobalt' | 'emerald' | 'slate' | 'amber';
  layoutMode: 'sidebar' | 'tabs' | 'compact';
  density: 'comfortable' | 'compact';
  appTitle: string;
  tagline: string;
}

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  moduleId?: string;
  suggestedFix?: string;
}

export interface ValidationReport {
  isValid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  missingDependencies: string[];
  conflicts: { moduleA: string; moduleB: string }[];
  unsupportedPlatforms: { moduleId: string; missingPlatforms: PlatformTarget[] }[];
  aggregatedPermissions: string[];
}

export interface ModuleCompositionPlan {
  id: string;
  projectId: string;
  solutionId: string;
  selectedModuleIds: string[];
  resolvedDependencies: string[];
  rationale: { moduleId: string; reason: string }[];
  unavailableRequestedModules: { name: string; recommendation: string }[];
  moduleConfigs: Record<string, Record<string, string | boolean | number>>;
  navigationItems: NavigationItem[];
  uiTheme: UIThemeConfig;
  validationReport: ValidationReport;
  status: 'pending_approval' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt?: string;
}

export interface ApplicationVersion {
  version: string;
  createdAt: string;
  authorName: string;
  summary: string;
  selectedModuleIds: string[];
  moduleConfigs: Record<string, Record<string, string | boolean | number>>;
  navigationItems: NavigationItem[];
  uiTheme: UIThemeConfig;
}

export interface ProjectApp {
  id: string;
  workspaceId: string;
  ownerId: string;
  name: string;
  description: string;
  targetPlatforms: PlatformTarget[];
  status: 'discovery' | 'composing' | 'building' | 'validated' | 'published';
  selectedModuleIds: string[];
  moduleConfigs: Record<string, Record<string, string | boolean | number>>;
  navigationItems: NavigationItem[];
  uiTheme: UIThemeConfig;
  currentVersion: string;
  versions: ApplicationVersion[];
  solutionBlueprint: SolutionBlueprint | null;
  moduleComposition: ModuleCompositionPlan | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  joinedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  type: 'individual' | 'organization';
  ownerId: string;
  description: string;
  members: WorkspaceMember[];
  createdAt: string;
}

export type AgentType =
  | 'solution_agent'
  | 'module_agent'
  | 'support_agent'
  | 'autonomous_dev_agent';

export interface AgentGovernanceConfig {
  agentType: AgentType;
  displayName: string;
  autonomyLevel: AutonomyLevel;
  permissionScope: string[];
  requiresHumanApprovalFor: string[];
}

export interface AgentTask {
  id: string;
  agentType: AgentType;
  projectId: string | null;
  description: string;
  inputContext: string;
  permissionScope: string[];
  autonomyLevel: AutonomyLevel;
  status: 'queued' | 'running' | 'awaiting_approval' | 'completed' | 'failed' | 'rejected';
  progress: number;
  outputSummary: string;
  errorInfo?: string;
  approvalStatus: 'not_required' | 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface AutonomousProposal {
  id: string;
  category:
    | 'Market Research'
    | 'Competitor Analysis'
    | 'Product Improvement'
    | 'Security Improvement'
    | 'Maintenance';
  title: string;
  summary: string;
  findings: string[];
  recommendedAction: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  sandboxTestsPassed: boolean;
  sandboxReport: string;
  status:
    | 'proposed'
    | 'sandbox_testing'
    | 'awaiting_approval'
    | 'approved'
    | 'rejected'
    | 'deployed';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SupportDoc {
  id: string;
  title: string;
  category: 'Platform Core' | 'App Builder' | 'Katalog Modul' | 'AI Agent' | 'Keamanan & RBAC';
  summary: string;
  steps: string[];
  verified: boolean;
}

export interface SupportTicket {
  id: string;
  projectId: string | null;
  title: string;
  category: string;
  userMessage: string;
  aiResponse: string;
  solutionType: 'verified' | 'hypothesis';
  status: 'open' | 'resolved' | 'escalated';
  escalatedTo?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorType: 'user' | 'admin' | 'agent';
  action: string;
  targetType: 'workspace' | 'project' | 'module' | 'agent_task' | 'proposal' | 'ticket' | 'security';
  targetId: string;
  details: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
}

export interface PlatformNotification {
  id: string;
  title: string;
  message: string;
  type: 'approval' | 'validation' | 'agent' | 'security';
  read: boolean;
  timestamp: string;
  actionTab: NavTab;
}

export type NavTab =
  | 'dashboard'
  | 'projects'
  | 'agents'
  | 'builder'
  | 'catalog'
  | 'support'
  | 'autonomous'
  | 'settings';
