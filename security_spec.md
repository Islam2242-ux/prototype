# Security Specification — ModulAI Firestore Rules

## 1. Data Invariants
1. Every document in `workspaces`, `projects`, `audit_logs`, `support_tickets`, and `autonomous_proposals` MUST carry an immutable `ownerId` matching `request.auth.uid` on create.
2. All writes require verified authentication (`request.auth != null && request.auth.token.email_verified == true`).
3. `audit_logs` are strictly append-only; no client update or delete is permitted.
4. `users/{userId}` is strictly isolated to `request.auth.uid == userId` or verified admin (`isAdmin()`).
5. `list` queries on all user-scoped collections enforce `resource.data.ownerId == request.auth.uid` (or `isAdmin()`), never delegating filtering to the client.
6. Terminal states (`status == 'deployed'` on proposals, `status == 'resolved'` on tickets) lock further non-admin updates.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing**: Creating `/projects/p1` with `ownerId: "victim_uid"` while signed in as `attacker_uid`.
2. **Shadow Field Injection**: Creating `/workspaces/ws1` with extra ghost field `isAdmin: true`.
3. **Unverified Email Bypass**: Attempting admin access with admin email string but `email_verified: false`.
4. **Resource Poisoning (ID)**: Writing `/projects/<200-char-invalid-id!@#>` violating `isValidId()`.
5. **Resource Poisoning (String)**: Writing a 5,000-character `name` on `/projects/p1` exceeding `maxLength: 120`.
6. **Array Overflow**: Submitting 100 items in `selectedModuleIds` exceeding `.size() <= 30`.
7. **Timestamp Forgery**: Providing a backdated client timestamp instead of `request.time`.
8. **Immutable Field Mutation**: Updating `ownerId` or `createdAt` on an existing `/projects/p1`.
9. **Audit Tampering**: Attempting `update` or `delete` on `/audit_logs/aud_1`.
10. **PII / Profile Scraping**: Reading `/users/other_uid` as a non-owner authenticated user.
11. **Unscoped List Scraping**: Running `list` on `/projects` without filtering `ownerId == request.auth.uid`.
12. **Terminal State Re-opening**: Non-admin attempting to update `/autonomous_proposals/prop1` after `status == 'deployed'`.
