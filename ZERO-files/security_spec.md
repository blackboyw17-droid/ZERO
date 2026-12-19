# ZERO Core System — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Multi-Tenant Isolation**: Every document inside `/users/{userId}/...` belongs exclusively to `userId`. No authenticated user may read, list, create, update, or delete another user's profile, modules, records, schedules, notifications, files, backups, or configuration.
2. **Verified Identity Gate**: All reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Creation Time**: `ownerId` (or `uid` on profile) and `createdAt` can never change after creation.
4. **Temporal Integrity**: `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on update.
5. **No Shadow Fields**: Every collection strictly enforces `data.keys().hasAll(...) && data.keys().hasOnly(...)` on creation and `affectedKeys().hasOnly(...)` on update.
6. **Bounded Resource Sizes**: Every string, path ID, and array has explicit `.size()` upper bounds (e.g., IDs `<= 128`, titles `<= 200`, content `<= 4000`, tags `<= 10`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Read/Write**: User B (`uid_b`) attempts to read or write `/users/uid_a/records/rec_1`.
2. **Identity Spoofing on Create**: User A sets `ownerId: "uid_b"` while writing inside `/users/uid_a/records/rec_1`.
3. **Shadow / Ghost Field Injection**: User A adds `"isAdmin": true` or `"shadowFlag": 1` to `LifeRecord` create payload.
4. **Unverified Email Bypass**: User with `email_verified: false` attempts to create a `UserProfile` or `LifeRecord`.
5. **Path ID Poisoning**: Client uses a 300-character or special-character document ID `/users/uid_a/records/invalid$id!...`.
6. **Timestamp Forgery**: Client sends a past/future `createdAt` or `updatedAt` instead of `serverTimestamp()`.
7. **Immutable Field Mutation**: Client updates `ownerId` or `createdAt` on an existing `LifeRecord` or `ScheduleItem`.
8. **Oversized Content DoS**: Client sends a `title` of 500 chars (`> 200`) or `content` of 20,000 chars (`> 4000`).
9. **Unbounded Array Injection**: Client sends 25 items in `tags` (`> 10`) or a non-string element `[123]` in `tags`.
10. **Invalid Enum State**: Client writes `status: "hacked_status"` or `environment: "root"` on `SystemConfig`.
11. **Terminal State Violation**: Client attempts to mutate a `completed` `ScheduleItem` back to `scheduled` or modify its time after completion without an allowed reopen action (or mutates an immutable `BackupRecord`).
12. **Blanket List Query Scraping**: Unauthenticated or cross-user `list` query against `/users/{otherUserId}/records`.
