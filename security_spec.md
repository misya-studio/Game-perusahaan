# Security Spec — Korpora CEO Cloud Save & Email Auth

## 1. Data Invariants
1. Each user profile at `/users/{userId}` can only be read, created, or updated by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), with `get` restricted to `request.auth.uid == userId`. No user may list `/users`.
2. Each cloud save at `/users/{userId}/saves/{saveId}` can only exist under an existing `/users/{userId}` document and is strictly owned by `userId` (`ownerUid == request.auth.uid`).
3. Immutable identity & creation timestamps (`uid`, `ownerUid`, `createdAt`) cannot be modified on update.
4. Timestamps (`createdAt` on create, `updatedAt` on create/update) must strictly equal `request.time`.
5. No unknown/shadow fields are allowed on create (`hasOnly`) or update (`affectedKeys().hasOnly(...)`).
6. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be ≤ 128 chars.
7. All strings enforce min/max length limits matching `firebase-blueprint.json`, and numeric fields enforce sane range boundaries.
8. `saveData` is stored as a native Firestore map (no JSON string blobs).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write** to `/users/uid1/saves/main` with `auth = null`.
2. **Cross-user read** of `/users/alice/saves/main` by authenticated user `bob`.
3. **Cross-user PII read** of `/users/alice` (contains `email`) by authenticated user `bob`.
4. **Unverified email write** to `/users/alice/saves/main` where `email_verified = false`.
5. **Identity spoofing on create**: `/users/alice/saves/main` with `ownerUid = "bob"`.
6. **Shadow/ghost field on create**: `/users/alice` including `{ isAdmin: true }`.
7. **Shadow/ghost field on update**: `/users/alice/saves/main` updating `{ hacked: true }`.
8. **Immutable field tampering**: updating `ownerUid` or `createdAt` on `/users/alice/saves/main`.
9. **Client-spoofed timestamp**: creating `/users/alice/saves/main` with `updatedAt = "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **ID poisoning**: writing to `/users/alice/saves/${"a".repeat(200)}` or containing `$` / spaces.
11. **Value poisoning / invalid type**: updating `companyLevel` to `999` or `"twenty"` or `companyName` to a 500-char string.
12. **Blanket list query**: `list` on `/users` collection or `list` on `/users/alice/saves` as `bob`.
