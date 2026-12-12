# HereCollage Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified document path is unconditionally denied.
2. **Owner-Only PII Isolation**: `/users/{userId}` stores email and account profile info and may never be read, listed, created, updated, or deleted by any user other than `request.auth.uid == userId`. User collection listing (`allow list`) is always `false`.
3. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
4. **Master Gate Subcollection Ownership**: Any operation under `/users/{userId}/projects/{projectId}` requires the parent `/users/{userId}` document to exist and belong to `request.auth.uid`, plus `ownerId == request.auth.uid` on both `create` and `list`/`get`.
5. **Immutable Identity & Server Timestamps**: `uid`, `ownerId`, `id`, `provider`, and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on creation and updates.
6. **Strict Schema & Volumetric Bounds**: No arbitrary extra fields ("shadow keys"), unbounded strings, or unbounded arrays (`tags.size() <= 10`) are allowed.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `get(/users/alice)` with `auth = null` -> DENIED.
2. **Cross-User PII Read**: `get(/users/alice)` authenticated as `bob` -> DENIED.
3. **User Enumeration**: `list(/users)` authenticated as verified `alice` -> DENIED.
4. **Unverified Email Write**: `create(/users/bob, ...)` where `auth.uid == 'bob'` and `email_verified == false` -> DENIED.
5. **Shadow Role Escalation**: `create(/users/alice, { ..., role: 'admin', isAdmin: true })` -> DENIED (`keys().hasOnly(...)`).
6. **Spoofed UID**: `create(/users/alice, { uid: 'bob', ... })` authenticated as `alice` -> DENIED.
7. **Forged Timestamp**: `create(/users/alice, { ..., createdAt: '2020-01-01T00:00:00Z' })` -> DENIED (`createdAt == request.time`).
8. **Immutable Provider Mutation**: `update(/users/alice, { provider: 'google.com', updatedAt: request.time })` when existing provider is `'password'` -> DENIED.
9. **ID Poisoning**: `create(/users/alice/projects/bad$id..slash, ...)` -> DENIED (`isValidId` regex check).
10. **Orphan Project Without Parent Profile**: `create(/users/alice/projects/p1, ...)` when `/users/alice` does not exist -> DENIED (`exists(...)` Master Gate).
11. **Oversized Array / Tag Injection**: `create(/users/alice/projects/p1, { ..., tags: [11 strings] })` or `tags: [123]` -> DENIED.
12. **Client-Side Query Hijack**: `list(/users/alice/projects)` without `ownerId == request.auth.uid` or authenticated as `bob` -> DENIED.
