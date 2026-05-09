# Security Specification for SkillForge

## 1. Data Invariants
- Users can only access their own profile, chats, and tasks.
- `userId` field in any document must match the document path and the authenticated user's ID.
- `xp`, `level` must be valid integers.
- `role` in chat messages must be either 'user' or 'assistant'.
- `status` in tasks must be 'pending' or 'completed'.
- Timestamps must be server-generated.

## 2. The Dirty Dozen Payloads (Target: DENIED)
1. **Identity Spoofing**: `PATCH /users/victim-id` as `hacker-id`.
2. **Shadow Field Injection**: `POST /users/my-id { xp: 100, level: 1, isAdmin: true }`.
3. **Privilege Escalation**: `PATCH /users/my-id { level: 999 }` without progressing through XP.
4. **Relational Poisoning**: `POST /users/my-id/chats/session1 { userId: 'victim-id', messages: [...] }`.
5. **Denial of Wallet**: `POST /users/my-id/tasks/task1 { title: 'A'.repeat(1000000) }`.
6. **Immutable Field Break**: `PATCH /users/my-id { userId: 'new-id' }`.
7. **Bypassing Verification**: `POST /users/my-id` as a user with `email_verified: false`.
8. **Invalid Enum Injection**: `POST /users/my-id/chats/session1 { messages: [{ role: 'hacker', content: '...' }] }`.
9. **Timestamp Forgery**: `POST /users/my-id { lastUpdated: '2020-01-01T00:00:00Z' }`.
10. **Orphaned Writes**: `POST /users/my-id/tasks/task1` without the `users/my-id` document existing.
11. **Path Traversal**: `GET /users/my-id/chats/..%2F..%2Fsystem-config`.
12. **Query Scraping**: `GET /users/my-id/tasks` without filtering for `userId == my-id`.

## 3. Test Runner (Conceptual)
Tests will verify that every write check `isValidId()`, `isValid[Entity]()`, and `isOwner()`.
Read checks will ensure `isOwner()`.
Update checks will use `affectedKeys().hasOnly()`.
