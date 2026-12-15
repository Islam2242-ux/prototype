import { PlatformTarget, SolutionBlueprint } from '../domain/types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal dengan status ${res.status}`);
  }
  return data as T;
}

export interface SolutionAgentResponse {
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
}

export interface ModuleAgentResponse {
  selectedModuleIds: string[];
  rationale: { moduleId: string; reason: string }[];
  unavailableRequestedModules: { name: string; recommendation: string }[];
  appTitle: string;
  tagline: string;
  layoutMode: 'sidebar' | 'tabs' | 'compact';
  accentColor: 'cobalt' | 'emerald' | 'slate' | 'amber';
}

export interface SupportAgentResponse {
  answer: string;
  steps: string[];
  solutionType: 'verified' | 'hypothesis';
  recommendEscalation: boolean;
  category: string;
}

export interface AutonomousAgentResponse {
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
  sandboxReport: string;
}

export function invokeSolutionAgent(payload: {
  prompt: string;
  projectName: string;
  targetPlatforms: PlatformTarget[];
  revisionNotes?: string;
}): Promise<SolutionAgentResponse> {
  return postJson<SolutionAgentResponse>('/api/agents/solution', payload);
}

export function invokeModuleAgent(payload: {
  solutionBlueprint: SolutionBlueprint;
  targetPlatforms: PlatformTarget[];
}): Promise<ModuleAgentResponse> {
  return postJson<ModuleAgentResponse>('/api/agents/module', payload);
}

export function invokeSupportAgent(payload: {
  question: string;
  projectContext: string;
}): Promise<SupportAgentResponse> {
  return postJson<SupportAgentResponse>('/api/agents/support', payload);
}

export function invokeAutonomousAgent(payload: {
  category: string;
  focusTopic: string;
}): Promise<AutonomousAgentResponse> {
  return postJson<AutonomousAgentResponse>('/api/agents/autonomous', payload);
}
