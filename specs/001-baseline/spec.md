# Baseline: what NODAL does today

Written 2027-01-01 from the code and its tests. It adds no requirement: the product and its limits are in
[`PRODUCT.md`](../../PRODUCT.md), the steps in [`01-business-process.md`](../../docs/diagrams/01-business-process.md).

## Acceptance criteria

Each line is proven by the test beside it; CI runs all of them (`pnpm test`, `pnpm test:e2e`).

### Accounts and invitations

| # | The system must | Test |
| --- | --- | --- |
| A1 | create the first owner only through an explicit bootstrap, and ask everyone after that for an invitation | `tests/domain/office.test.ts`: "creates the first owner only through explicit bootstrap…" |
| A2 | never send a password hash to the client, and refuse a sign-in when a stored hash is malformed | `tests/domain/office.test.ts`: "validates passwords…", "fails closed when a stored password hash is malformed" |
| A3 | store sessions as hashes, end them on expiry and on logout, and keep teams apart | `tests/domain/office.test.ts`: "issues hashed sessions, isolates tenants…" |
| A4 | accept an invitation once, refuse an expired one or one of another team, and never make the guest an owner | `tests/domain/office.test.ts`: "consumes a one-use invite atomically…", "rejects expired and cross-tenant invitations" |

### Shared office

| # | The system must | Test |
| --- | --- | --- |
| O1 | show members in the same room to each other, and drop a presence that has expired | `tests/domain/office.test.ts`: "shares room positions across members…" |
| O2 | keep messages, take them only from someone present in the room, and not show them to another team | `tests/domain/office.test.ts`: "persists chat, enforces room presence…" |
| O3 | save a message once when the same request is sent again | `tests/domain/office.test.ts`: "does not duplicate a retried message…" |
| O4 | let two people in two browsers join, move by keyboard and by click, and read each other's message | `tests/e2e/office.spec.ts` |
| O5 | say that the connection is lost when the server fails or answers with something unreadable, and recover | `tests/e2e/office.spec.ts` |

### Engineering signals and approval

| # | The system must | Test |
| --- | --- | --- |
| E1 | let an owner approve a decision, and not a member, an agent or someone of another team | `tests/domain/office.test.ts`: "maps authenticated owners to human approval…"; `tests/domain/persistence.test.ts`: "fails closed for absent, cross-tenant, agent…" |
| E2 | move a task only from `proposed` to `approved_for_sync`; `synced` cannot be reached | `tests/domain/persistence.test.ts`: "allows only proposed to approved_for_sync…" |
| E3 | call no outside service during an import or an approval | `tests/domain/persistence.test.ts`: "has no provider network calls…" |
| E4 | keep citations and audit evidence through an approval | `tests/domain/persistence.test.ts`: "preserves meeting citations, task states and audit evidence…" |
| E5 | import the same entity once, and ignore an older payload | `tests/domain/persistence.test.ts`: "deduplicates concurrent deliveries…", "updates a source entity without duplication…" |
| E6 | leave nothing half written when an import fails | `tests/domain/persistence.test.ts`: "rolls back invalid tenant references…", "rolls back database constraint failures…" |

### Error reports

| # | The system must | Test |
| --- | --- | --- |
| R1 | send nothing when `SENTRY_DSN` is not set | `tests/observability/sentry.test.ts`: "stays disabled when SENTRY_DSN is unset or blank" |
| R2 | leave requests, cookies, users, messages and query values out of a report | `tests/observability/sentry.test.ts`: "never leaks request, cookies, user…", "drops Drizzle query parameters…" |

## Not covered by CI

Audio and video calls: the LiveKit steps of `tests/e2e/office.spec.ts` run only when someone starts the `media` job by hand.
The success metrics in `PRODUCT.md` need real teams and have not been measured.
