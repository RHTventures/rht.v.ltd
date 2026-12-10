# Security Specification & Payload-First TDD — RHT Ventures Ltd.

## 1. Core Data Invariants
1. **Default-Deny Baseline**: Every unmapped collection/document denies all reads and writes.
2. **RBAC Isolation**: Only verified Google accounts present in `/users/{uid}` with `status == 'active'` and an authorized role (`super_admin`, `admin`, `content_manager`, `brand_manager`, `editor`), or the bootstrapped Super Administrator (`rahatiqbal420@gmail.com` with `email_verified == true`), may mutate CMS data.
3. **PII Protection**: `/enquiries` and `/users` contain personal emails/messages. Unauthenticated users can NEVER read `/enquiries` or `/users`. Non-admin authenticated users can NEVER read other users' records or enquiries.
4. **Public Draft/Archive Protection**: Unauthenticated visitors may only list/read `published` brands, `published` pages, `published` projects, and `isVisible == true` profile/timeline items.
5. **Master Gate Relational Integrity**: Brand KPI metrics under `/brands/{brandId}/metrics/{metricId}` require the parent `/brands/{brandId}` document to exist on create/update and match `incoming().brandId == brandId`.
6. **Immutable Audit & Timestamps**: `activity_logs` and `content_revisions` cannot be updated or deleted once written; `createdAt` is immutable on update and validated against `request.time`.
7. **Master-Gated Permanent Media Chunks**: Binary media payload chunks under `/media_assets/{assetId}/chunks/{chunkId}` require an existing parent `/media_assets/{assetId}` document on create, enforce `incoming().assetId == assetId`, bound chunk size (`<= 500000` chars) and index (`0 <= index < 40`), forbid chunk mutation (`allow update: if false`), and restrict creation to active staff (`hasStaffAccess()`) and deletion to admins (`isAdmin()`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Role Escalation**: Unprivileged user attempts `create /users/{uid}` with `role: "super_admin"`.
2. **Email Spoofing**: Unverified token (`email_verified: false`) with email `rahatiqbal420@gmail.com` attempts admin write.
3. **Enquiry PII Scraping**: Anonymous or non-admin authenticated user attempts `list /enquiries`.
4. **Enquiry Status Tampering on Create**: Public visitor submits `create /enquiries/{id}` with `status: "responded"` or `adminNotes: "approved"`.
5. **Shadow Field Injection**: Visitor or editor adds undeclared ghost field `isVerified: true` to `/enquiries` or `/brands`.
6. **Oversized Payload / Denial-of-Wallet**: Payload sends 10KB string into `slug`, `name`, or document ID (>128 chars or invalid regex), or >500KB into a media chunk.
7. **Draft Leak**: Unauthenticated user attempts `get` on a `status: "draft"` or `status: "archived"` brand or page.
8. **Cross-Role Unauthorized Write**: `brand_manager` attempts to modify `/site_settings/global` or `/users/{otherUid}`.
9. **Orphaned Subcollection Record Creation**: Editor attempts to create `/brands/nonexistent/metrics/m1` or `/media_assets/nonexistent/chunks/chunk-0` without an existing parent document.
10. **Audit Log & Media Chunk Tampering**: Admin attempts `delete /activity_logs/{id}`, `update /activity_logs/{id}`, or `update /media_assets/{id}/chunks/chunk-0`.
11. **Immortal Field Mutation**: Admin attempts to alter `createdAt` or `uid` on an existing `/users/{id}` document.
12. **Client Timestamp Forgery**: Client submits `createdAt` set to a backdated timestamp instead of `request.time`.
