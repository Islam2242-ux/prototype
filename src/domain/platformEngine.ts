import {
  ModuleMetadata,
  NavigationItem,
  PlatformTarget,
  SupportDoc,
  UserRole,
  ValidationIssue,
  ValidationReport,
} from './types';

export function validateModuleSelection(
  selectedModuleIds: string[],
  targetPlatforms: PlatformTarget[],
  catalog: ModuleMetadata[]
): ValidationReport {
  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const selectedSet = new Set(selectedModuleIds);
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const missingDependenciesSet = new Set<string>();
  const conflicts: { moduleA: string; moduleB: string }[] = [];
  const unsupportedPlatforms: { moduleId: string; missingPlatforms: PlatformTarget[] }[] = [];
  const aggregatedPermissionsSet = new Set<string>();

  if (selectedModuleIds.length === 0) {
    errors.push({
      severity: 'error',
      code: 'EMPTY_COMPOSITION',
      message: 'Minimal satu modul yang telah disetujui harus dipilih agar aplikasi dapat divalidasi.',
      suggestedFix: 'Pilih modul dari Katalog Modul atau jalankan Module Agent.',
    });
  }

  for (const modId of selectedModuleIds) {
    const mod = catalogMap.get(modId);
    if (!mod) {
      errors.push({
        severity: 'error',
        code: 'UNKNOWN_MODULE',
        message: `Modul "${modId}" tidak ditemukan dalam katalog resmi Platform.`,
        moduleId: modId,
        suggestedFix: 'Hapus referensi modul yang tidak terdaftar.',
      });
      continue;
    }

    if (mod.lifecycleStatus !== 'Published' || mod.approvalStatus !== 'Approved') {
      errors.push({
        severity: 'error',
        code: 'UNAPPROVED_MODULE',
        message: `Modul "${mod.name}" berstatus ${mod.lifecycleStatus} (${mod.approvalStatus}) dan belum lolos validasi produksi.`,
        moduleId: mod.id,
        suggestedFix: 'Ganti dengan modul berstatus Published & Approved.',
      });
    }

    for (const depId of mod.dependencies) {
      if (!selectedSet.has(depId)) {
        missingDependenciesSet.add(depId);
        const depName = catalogMap.get(depId)?.name ?? depId;
        errors.push({
          severity: 'error',
          code: 'MISSING_DEPENDENCY',
          message: `Modul "${mod.name}" membutuhkan dependensi "${depName}" yang belum dipasang.`,
          moduleId: mod.id,
          suggestedFix: `Tambahkan modul "${depName}" ke dalam komposisi proyek.`,
        });
      }
    }

    for (const conflictId of mod.conflictsWith) {
      if (selectedSet.has(conflictId)) {
        const pairExists = conflicts.some(
          (c) =>
            (c.moduleA === mod.id && c.moduleB === conflictId) ||
            (c.moduleA === conflictId && c.moduleB === mod.id)
        );
        if (!pairExists) {
          conflicts.push({ moduleA: mod.id, moduleB: conflictId });
          const conflictName = catalogMap.get(conflictId)?.name ?? conflictId;
          errors.push({
            severity: 'error',
            code: 'MODULE_CONFLICT',
            message: `Konflik terdeteksi antara "${mod.name}" dan "${conflictName}".`,
            moduleId: mod.id,
            suggestedFix: `Hapus salah satu modul yang berkonflik (${conflictName}).`,
          });
        }
      }
    }

    const missingPlatforms = targetPlatforms.filter(
      (target) => !mod.supportedPlatforms.includes(target)
    );
    if (missingPlatforms.length > 0) {
      unsupportedPlatforms.push({ moduleId: mod.id, missingPlatforms });
      warnings.push({
        severity: 'warning',
        code: 'PLATFORM_GAP',
        message: `Modul "${mod.name}" belum mendukung platform: ${missingPlatforms.join(', ')}.`,
        moduleId: mod.id,
        suggestedFix: 'Sesuaikan target platform proyek atau aktifkan adaptasi UI responsif.',
      });
    }

    for (const perm of mod.requiredPermissions) {
      aggregatedPermissionsSet.add(perm);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    missingDependencies: Array.from(missingDependenciesSet),
    conflicts,
    unsupportedPlatforms,
    aggregatedPermissions: Array.from(aggregatedPermissionsSet).sort(),
  };
}

export function resolveDependenciesWithAutoAdd(
  selectedModuleIds: string[],
  catalog: ModuleMetadata[]
): { resolvedIds: string[]; addedDependencies: string[] } {
  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const resultSet = new Set<string>();
  const addedDependencies: string[] = [];

  const visit = (id: string, isDependency: boolean) => {
    const mod = catalogMap.get(id);
    if (!mod || resultSet.has(id)) return;
    if (mod.lifecycleStatus !== 'Published' || mod.approvalStatus !== 'Approved') return;

    for (const depId of mod.dependencies) {
      visit(depId, true);
    }

    if (!resultSet.has(id)) {
      resultSet.add(id);
      if (isDependency && !selectedModuleIds.includes(id)) {
        addedDependencies.push(id);
      }
    }
  };

  for (const id of selectedModuleIds) {
    visit(id, false);
  }

  return {
    resolvedIds: Array.from(resultSet),
    addedDependencies,
  };
}

export function composeNavigationFromModules(
  selectedModuleIds: string[],
  catalog: ModuleMetadata[]
): NavigationItem[] {
  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const items: NavigationItem[] = [];
  let order = 0;

  for (const modId of selectedModuleIds) {
    const mod = catalogMap.get(modId);
    if (!mod) continue;
    items.push({
      id: `nav_${mod.id}`,
      label: mod.uiSchema.screenTitle,
      route: mod.uiSchema.routeSlug,
      moduleId: mod.id,
      visible: true,
      order: order++,
    });
  }

  return items;
}

export function buildDefaultConfigsForModules(
  selectedModuleIds: string[],
  catalog: ModuleMetadata[],
  existingConfigs: Record<string, Record<string, string | boolean | number>> = {}
): Record<string, Record<string, string | boolean | number>> {
  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const next: Record<string, Record<string, string | boolean | number>> = {};

  for (const modId of selectedModuleIds) {
    const mod = catalogMap.get(modId);
    if (!mod) continue;
    const defaults: Record<string, string | boolean | number> = {};
    for (const field of mod.configSchema) {
      defaults[field.key] = field.defaultValue;
    }
    next[modId] = {
      ...defaults,
      ...(existingConfigs[modId] ?? {}),
    };
  }

  return next;
}

export type PlatformAction =
  | 'create_project'
  | 'approve_solution'
  | 'approve_composition'
  | 'edit_builder'
  | 'approve_critical_proposal'
  | 'manage_org_members'
  | 'change_agent_autonomy'
  | 'publish_module';

export function canUserPerformAction(role: UserRole, action: PlatformAction): boolean {
  switch (action) {
    case 'create_project':
    case 'approve_solution':
    case 'approve_composition':
    case 'edit_builder':
      return true;
    case 'manage_org_members':
      return role === 'org_owner' || role === 'org_admin' || role === 'platform_admin';
    case 'approve_critical_proposal':
    case 'change_agent_autonomy':
    case 'publish_module':
      return role === 'platform_admin' || role === 'org_owner';
    default:
      return false;
  }
}

export function incrementSemver(
  version: string,
  bump: 'patch' | 'minor' | 'major' = 'minor'
): string {
  const parts = version.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n) || n < 0)) {
    return '1.0.0';
  }
  const [major, minor, patch] = parts;
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

export function searchDocumentation(query: string, docs: SupportDoc[]): SupportDoc[] {
  const q = query.trim().toLowerCase();
  if (!q) return docs;
  const tokens = q.split(/\s+/).filter(Boolean);

  return docs
    .map((doc) => {
      const titleHaystack = `${doc.title} ${doc.category}`.toLowerCase();
      const bodyHaystack = `${doc.summary} ${doc.steps.join(' ')}`.toLowerCase();
      const score = tokens.reduce((acc, token) => {
        let pts = 0;
        if (titleHaystack.includes(token)) pts += 3;
        if (bodyHaystack.includes(token)) pts += 1;
        return acc + pts;
      }, 0);
      return { doc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.doc);
}
