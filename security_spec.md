# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document stored across `workers`, `models`, `stock`, `pointage`, `notes`, and `meta` must belong to the fixed workshop workspace (`workspaceId == 'system-four-main'`) and pass strict `isValidId()` path validation (`^[a-zA-Z0-9_-]+$`, max length 128).
2. No document may accept arbitrary shadow/ghost keys (`keys().hasAll(...)` + `keys().hasOnly(...)` on write).
3. All string fields must enforce explicit `.size()` boundaries (`<= 180000` for resized photo data URLs, `<= 4000` for notes, `<= 160` for titles/names), preventing resource exhaustion or oversized document writes.
4. All array fields (`documents`, `pieces`, `recipe`, `assemblyOrder`, `readBy`, `modelCategories`) must enforce explicit `.size()` bounds (`<= 100`).
5. Numeric fields (`quantity`, `unitPrice`, `barLengthCm`, `lowThreshold`, `salary`, `hours`, `totalFoursBuilt`) must be valid non-negative bounded numbers.
6. The catch-all rule (`match /{document=**}`) denies all reads and writes by default unless explicitly permitted and validated below.

## 2. "Dirty Dozen" Rejected Payloads
1. Oversized document ID (`> 128` chars or containing `/` / `$`) -> `PERMISSION_DENIED` via `isValidId()`.
2. Ghost field injection (`{ ..., adminOverride: true }`) -> `PERMISSION_DENIED` via `keys().hasOnly(...)`.
3. Missing required fields (e.g. Worker without `name` or `machineKind`) -> `PERMISSION_DENIED` via `keys().hasAll(...)`.
4. Invalid enum value (e.g. `characterStyle: "robot"`, `machineKind: "laser"`, `status: "unknown"`) -> `PERMISSION_DENIED`.
5. Wrong workspace (`workspaceId: "foreign-tenant"`) -> `PERMISSION_DENIED`.
6. Unbounded string payload (`name` > 120 chars or `photo` > 180KB) -> `PERMISSION_DENIED`.
7. Negative stock quantity or negative salary (`quantity: -50`, `salary: -100`) -> `PERMISSION_DENIED`.
8. Oversized hours (`hours: 99`) on pointage -> `PERMISSION_DENIED`.
9. Unbounded array (`pieces` > 100 items or `readBy` > 10 items) -> `PERMISSION_DENIED`.
10. Wrong author role on `SharedNote` (`authorRole: "root"`) -> `PERMISSION_DENIED`.
11. Access to arbitrary undeclared collection (`/secrets/hack`) -> `PERMISSION_DENIED` by default catch-all.
12. `meta` path other than `meta/shared` -> `PERMISSION_DENIED`.
