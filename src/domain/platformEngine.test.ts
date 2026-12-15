import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULE_CATALOG, PLATFORM_DOCS } from './moduleCatalog';
import {
  canUserPerformAction,
  composeNavigationFromModules,
  incrementSemver,
  resolveDependenciesWithAutoAdd,
  searchDocumentation,
  validateModuleSelection,
} from './platformEngine';

test('validateModuleSelection detects missing dependencies cleanly', () => {
  const report = validateModuleSelection(['mod_task_manager'], ['Web'], MODULE_CATALOG);
  assert.equal(report.isValid, false);
  assert.deepEqual(report.missingDependencies, ['mod_auth_rbac']);
  assert.equal(
    report.errors.some((e) => e.code === 'MISSING_DEPENDENCY'),
    true
  );
});

test('validateModuleSelection blocks unapproved and deprecated modules', () => {
  const report = validateModuleSelection(
    ['mod_auth_rbac', 'mod_biometric_gate'],
    ['Android', 'iOS'],
    MODULE_CATALOG
  );
  assert.equal(report.isValid, false);
  assert.equal(
    report.errors.some((e) => e.code === 'UNAPPROVED_MODULE' && e.moduleId === 'mod_biometric_gate'),
    true
  );
});

test('validateModuleSelection detects conflicts between incompatible modules', () => {
  const report = validateModuleSelection(
    ['mod_auth_rbac', 'mod_legacy_auth_v1'],
    ['Web'],
    MODULE_CATALOG
  );
  assert.equal(report.isValid, false);
  assert.equal(report.conflicts.length, 1);
  assert.equal(
    report.errors.some((e) => e.code === 'MODULE_CONFLICT'),
    true
  );
});

test('validateModuleSelection flags cross-platform warnings without failing approved modules', () => {
  const report = validateModuleSelection(
    ['mod_auth_rbac', 'mod_attendance_org'],
    ['Android', 'Windows'],
    MODULE_CATALOG
  );
  assert.equal(report.isValid, true);
  assert.equal(report.warnings.some((w) => w.code === 'PLATFORM_GAP'), true);
  assert.deepEqual(report.unsupportedPlatforms[0].missingPlatforms, ['Windows']);
});

test('resolveDependenciesWithAutoAdd recursively adds approved dependencies', () => {
  const { resolvedIds, addedDependencies } = resolveDependenciesWithAutoAdd(
    ['mod_community_forum'],
    MODULE_CATALOG
  );
  assert.equal(resolvedIds.includes('mod_auth_rbac'), true);
  assert.equal(resolvedIds.includes('mod_notifications_center'), true);
  assert.equal(resolvedIds.includes('mod_community_forum'), true);
  assert.equal(addedDependencies.length, 2);
});

test('composeNavigationFromModules generates ordered routes from validated UI schemas', () => {
  const nav = composeNavigationFromModules(
    ['mod_auth_rbac', 'mod_finance_ledger'],
    MODULE_CATALOG
  );
  assert.equal(nav.length, 2);
  assert.equal(nav[0].route, '/access');
  assert.equal(nav[1].route, '/finance');
  assert.equal(nav[0].order, 0);
  assert.equal(nav[1].order, 1);
});

test('RBAC restricts critical approvals to platform_admin and org_owner', () => {
  assert.equal(canUserPerformAction('member', 'approve_critical_proposal'), false);
  assert.equal(canUserPerformAction('individual', 'approve_critical_proposal'), false);
  assert.equal(canUserPerformAction('org_admin', 'approve_critical_proposal'), false);
  assert.equal(canUserPerformAction('org_owner', 'approve_critical_proposal'), true);
  assert.equal(canUserPerformAction('platform_admin', 'approve_critical_proposal'), true);
  assert.equal(canUserPerformAction('member', 'create_project'), true);
});

test('incrementSemver advances versions predictably', () => {
  assert.equal(incrementSemver('1.2.0', 'minor'), '1.3.0');
  assert.equal(incrementSemver('1.2.0', 'patch'), '1.2.1');
  assert.equal(incrementSemver('1.2.0', 'major'), '2.0.0');
});

test('searchDocumentation retrieves relevant verified docs', () => {
  const matches = searchDocumentation('dependensi kompatibilitas modul', PLATFORM_DOCS);
  assert.equal(matches.length > 0, true);
  assert.equal(matches[0].id, 'doc_module_validation');
});
