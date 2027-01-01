# Baseline: what NODAL does today

Written 2027-01-01 from the code and its tests. It adds no requirement: the product and its limits are in
[`PRODUCT.md`](../../PRODUCT.md), the steps in [`01-business-process.md`](../../docs/diagrams/01-business-process.md).

## Acceptance criteria

Each line describes the case that the named test runs, and no more. CI runs all of them (`pnpm test`, `pnpm test:e2e`).
What is known to fall outside is under Known gaps.

### Accounts and invitations (`tests/domain/office.test.ts`)

| # | Case | Test |
| --- | --- | --- |
| A1 | The first owner is created only when bootstrap is allowed; the next account needs an invitation | "creates the first owner only through explicit bootstrap…" |
| A2 | Signing in returns no password hash | "validates passwords and returns no password hash…" |
| A3 | A session ends on expiry and on logout, and does not open another team | "issues hashed sessions, isolates tenants…" |
| A4 | An invitation works once and does not make its user an owner | "consumes a one-use invite atomically…" |
| A5 | An expired invitation, or one of another team, is refused | "rejects expired and cross-tenant invitations" |

### Shared office

| # | Case | Test |
| --- | --- | --- |
| O1 | A member sees the owner's place in a room until the presence expires | `tests/domain/office.test.ts`: "shares room positions across members…" |
| O2 | A message is refused before its sender is present in a room, is kept after that, and is not shown to another team | `tests/domain/office.test.ts`: "persists chat, enforces room presence…" |
| O3 | A message sent twice with the same request id is saved once | `tests/domain/office.test.ts`: "does not duplicate a retried message…" |
| O4 | An owner and an invited member are in one room in two separate browser contexts; the member sees the owner move by keyboard and by click, and reads the owner's message | `tests/e2e/office.spec.ts` |
| O5 | The page says that the connection is lost when the state request is cut off or answers 200 with an unreadable body, and says that it is connected again afterwards | `tests/e2e/office.spec.ts` |

### Engineering signals (`tests/domain/persistence.test.ts`)

| # | Case | Test |
| --- | --- | --- |
| E1 | The repository refuses an approval from nobody, from another team, from an agent and from a person without the right | "fails closed for absent, cross-tenant, agent…" |
| E2 | The transition rule allows `proposed` to `approved_for_sync` with a human approval, and never `synced` | "allows only proposed to approved_for_sync…" |
| E3 | After an approval the decision keeps its citations, and the approval is in the audit record | "preserves meeting citations, task states and audit evidence…" |
| E4 | The same delivery sent at the same time is counted once | "deduplicates concurrent deliveries…" |
| E5 | An older payload does not replace the newer state of a work item | "updates a source entity without duplication…" |
| E6 | A failed store transaction leaves none of its writes behind | "rolls back invalid tenant references…", "rolls back database constraint failures…" |

### Error reports (`tests/observability/sentry.test.ts`)

| # | Case | Test |
| --- | --- | --- |
| R1 | The options turn reporting off when `SENTRY_DSN` is unset or blank | "stays disabled when SENTRY_DSN is unset or blank" |
| R2 | Query parameters are dropped from exception messages | "drops Drizzle query parameters…" |

## Known gaps

- A message sent without a request id is saved again when it is sent again.
- Fixture mode has no sign-in: a request of the same origin can simulate an approval. Nothing is kept and nothing is sent out.
- An older payload with a new delivery id still adds an activity event and a sync record.
- `db:import-fixtures` runs its two imports one after the other: when the second fails, the first stays.
- No test makes the member move inside a room or write, writes to the room that was just left, or answers the state request with a 5xx.
- Audio and video calls: the LiveKit steps of `tests/e2e/office.spec.ts` run only when
  `NODAL_TEST_MEDIA=1` is set. The `media` job, started by hand, and `pnpm test:e2e:media` set it; the normal CI run does not.
- The success metrics in `PRODUCT.md` need real teams and have not been measured.
