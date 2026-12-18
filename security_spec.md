# AuraForge Firestore Security Specification

## 1. Core Data Invariants

1. **Identity & Privilege Isolation**: Users may only create and read their own `/users/{userId}` document (`request.auth.uid == userId`) unless `isAdmin()`. Users cannot self-assign `role: "admin"` on create or update (except the verified owner email `259y5a3306@ksrmce.ac.in` or an existing Admin).
2. **Ownership & Collaboration Containment**: Websites, pages, components, versions, projects, media assets, and AI generation logs require `ownerId == request.auth.uid`, active team membership under `/websites/{websiteId}/members/{request.auth.uid}`, or Admin access.
3. **Immutable Audit & Ownership Fields**: `ownerId`, `uid`, `websiteId`, and `createdAt` cannot be reassigned after document creation, and `createdAt` / `updatedAt` are validated against `request.time`.
4. **Public Snapshot Separation**: Unpublished drafts in `/websites/{websiteId}` remain strictly private; only sanitized snapshots explicitly published to `/publishedSites/{slug}` are publicly readable (`get` only, no anonymous `list` scraping).
5. **Bounded Payloads & IDs**: Every document ID path variable passes `isValidId()`, slugs match `^[a-z0-9\-]+$`, and all strings/arrays enforce explicit `.size()` caps to prevent resource exhaustion.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Privilege Escalation on Signup**: `CREATE /users/{uid}` with `role: "admin"` from a non-admin email.
2. **Shadow Field Injection**: `CREATE /websites/{id}` including an undeclared field `isFeatured: true`.
3. **Cross-Tenant Website Read**: `GET /websites/{otherWebsiteId}` by an authenticated non-owner, non-member user.
4. **Unverified Email Write**: `CREATE /projects/{id}` when `request.auth.token.email_verified == false`.
5. **Ownership Hijack on Update**: `UPDATE /websites/{id}` changing `ownerId` to attacker UID.
6. **Unbounded ID Poisoning**: `CREATE /websites/{1500_char_id}` violating `isValidId()`.
7. **Orphan Page Creation**: `CREATE /websites/{nonExistentId}/pages/{pageId}` where parent website does not exist or caller is not owner/editor.
8. **Blanket User List Scraping**: `LIST /users` by a regular signed-in non-admin user.
9. **Unauthorized Template Mutation**: `UPDATE /templates/{id}` by a non-admin user.
10. **Viewer Escalating to Delete**: `DELETE /websites/{id}` by a collaborator with `role: "viewer"`.
11. **Spoofed Timestamp**: `CREATE /supportTickets/{id}` with backdated client `createdAt` != `request.time`.
12. **Analytics Cross-Account Read**: `LIST /analyticsEvents` querying another user's `ownerId`.
