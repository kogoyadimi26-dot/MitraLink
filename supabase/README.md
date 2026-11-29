# Supabase: database

Project: `mitralink` (Singapore region, ap-southeast-1), in the existing Supabase organization. Created for Phase 0 and Phase 1 of the [build plan](../docs/build-plan.md). The project is a development project. Staging and production projects come later.

## Migrations

Applied in order. Each file is the final state for its area.

| File | Contents |
|---|---|
| `migrations/20261119000001_core_tables.sql` | Enums, all tables from product spec section 7, constraints, indexes |
| `migrations/20261119000002_reference_data.sql` | Towns J and W (active), categories and rates, Rp25,000 minimum, transition rules |
| `migrations/20261119000013_construction_category.sql` | Category `construction` (Bahan bangunan), rate 2.5% as a placeholder until the founder confirms it |
| `migrations/20261119000003_security_rls.sql` | Row-level security on every table, helper functions, grants, append-only audit and event tables |
| `migrations/20261119000004_business_functions.sql` | `place_order`, `transition_order`, commission, order codes, restricted-goods guard, config audit |
| `migrations/20261119000005_phase2_onboarding.sql` | Phase 2: `register_buyer`, `create_agent`, `register_distributor`, `approve_distributor`, `reject_distributor`; distributor documents (storage paths only); rejection reason |
| `migrations/20261119000006_phase3_catalogue.sql` | Phase 3: `add_product`, `update_product`, `set_product_availability`, `admin_hide_product`, `admin_unhide_product`, `browse_catalogue`; photo limit 300 KB; products writable only through functions |
| `migrations/20261119000012_phase8_hardening.sql` | Phase 8 (hardening): scheduler functions no longer callable by signed-in users; row-level security evaluates auth.uid() once per query; indexes for 28 foreign keys. See `docs/security-review.md`. |
| `migrations/20261119000011_phase7_completion.sql` | Phase 7 completion: user suspension (`admin_set_user_status`, and `assert_account_active` added to every function that acts for a user); agent payouts (`generate_agent_payouts`, `mark_agent_payout_paid`; refuse until D-008 is decided); `job_runs` and `kpi_snapshots`; `run_scheduled_jobs` (daily overdue blocks, weekly invoices and KPI snapshot, monthly KPI snapshot and payouts); pg_cron schedules `mitralink-daily` (01:00 WIB) and `mitralink-weekly` (Monday 00:05 WIB) |
| `migrations/20261119000010_phase7_admin.sql` | Phase 7 (admin and reporting): `admin_set_config` (known keys only, range-checked, reason required, audited); category change audit; `admin_set_distributor_block` (admin suspension, reason required, overdue blocks lifted only by payment); `admin_search_audit` (filters, page size capped at 500); `kpi_report` (distributors approved, buyers ordering, orders per week, on-time confirmation, dispute rate, invoices paid on time, each against its target) |
| `migrations/20261119000009_phase5_sync.sql` | Phase 5 (sync): `sync_action` applies each queued action once with its client id and reports conflicts and rejections (never silent); `sync_log` (users see their own entries); PowerSync publication (sensitive tables left out) |
| `migrations/20261119000008_phase6_invoices.sql` | Phase 6 (invoices): weekly commission invoices per distributor (Jakarta time), each order invoiced once; mark invoice paid with bank reference; overdue list; overdue block that refuses to run until `overdue_block_days` is decided (D-007); tax number recorded; invoices writable only through functions. Agent payouts and auto-confirm are not in this file. |
| `migrations/20261119000007_phase4_ordering.sql` | Phase 4: automatic AwaitingPayment after accept; admin payment reversal; decline and cancel reasons; notification queue (trigger on order events); payment instructions; payment proof photos; dispute photos (max 3) |

Two fixes were found by testing and the security advisor and applied as separate migrations in the project. They are already included in files 003 and 004 here:

- The `place_order` agent check returned NULL for buyers with no agent, so an agent could order for another agent's buyer. Fixed with an explicit null-safe test.
- Supabase grants new functions to `anon` by default. `place_order` and `transition_order` are now revoked from `anon`.

## Undecided values are not seeded

Auto-confirm period (D-006), overdue block period (D-007) and agent fee (D-008) are deliberately absent from `config`. Code that needs them must fail until the founder decides. See [decision log](../docs/decision-log.md).

## Tests

`tests/db_rules.sql` runs the order path, the actor rules, guards, commission, audit, configuration audit and row-level security. It creates test users and orders, and ends by raising an error that carries the results, so every change is rolled back. Run it only on a development project.

Last run: 32 of 32 checks passed.

`tests/phase2_onboarding.sql` covers registration (buyer, agent, distributor), the agent town rule, duplicate phone numbers, terms acceptance, distributor approval and rejection, and who can see distributors and their documents. Last run: 22 of 22 checks passed.

`tests/phase3_catalogue.sql` covers adding and changing products, the restricted-goods rule, the 300 KB photo limit and photo folder, browsing by town, admin hide and unhide, and ordering a hidden product. Last run: 22 of 22 checks passed.

`tests/phase4_ordering.sql` covers decline with reason, automatic AwaitingPayment after accept, payment instructions shown only to the buyer and only while payment is due, proof photos (folder and size), paid and shipped, payment reversal (not after shipping), cancellation with reason, dispute photos (max 3), and notification visibility. Last run: 23 of 23 checks passed.

`tests/phase6_invoices.sql` covers weekly invoices (one per distributor, each order once), the total and due date, the tax number, invalid periods, marking paid and paid twice, overdue detection, the overdue block (refused until D-007, then applied and lifted), blocked distributors taking no orders, and access. Last run: 20 of 20 checks passed.

Phase 6 is partly done. Still waiting: auto-confirm period (D-006), overdue block period value (D-007), agent fee (D-008) and agent payouts, and the tax sign-off (D-009) before the first real invoice. The payment-due period (7 days) is seeded from the terms and needs the founder's confirmation.

`tests/phase5_sync.sql` covers queued actions applied once, a replay returning the first result with no new event, stale actions reported as conflicts (state unchanged), another user's action rejected, unknown actions reported, the sync log's visibility and write rules, and the PowerSync publication. Last run: 15 of 15 checks passed.

Phase 5 is partly done. The sync rules are in `powersync/sync-rules.yaml` (draft). They need the PowerSync project and dashboard validation. The 30-day history window (FR-31) is not expressed yet.

`tests/phase7_admin.sql` covers configuration (changes audited, reason required, range and key checks), category change audit, the KPI figures against known data, the audit viewer (filters, page size, admin only), and admin block and unblock of a distributor. Last run: 21 of 21 checks passed.

`tests/phase7_completion.sql` covers user suspension (buyer, agent, and admin cannot suspend self), agent payouts (refused until D-008, only paid-invoice orders, no double payment, bank reference, admin only), the daily and weekly jobs (logged, skipped while D-007 is undecided), KPI snapshots, and the scheduler setup. Last run: 21 of 21 checks passed.

Scheduled jobs: the daily job applies overdue blocks, and on the 1st of the month it also runs the monthly job. The weekly job creates last week's invoices and stores the weekly KPI snapshot. Every step writes a row to `job_runs` as ok, skipped or failed, so a failing step does not stop the others. A step that needs an undecided value is logged as skipped.

Note for future migrations: the suspension check was added to nine existing functions by patching their definitions. If one of them is re-declared in a later migration, add `perform public.assert_account_active();` as its first statement.

Phase 7 is complete for the database. Agent payouts still depend on D-008 before any payout can be generated.

The Phase 1 test (`tests/db_rules.sql`) was updated for the automatic AwaitingPayment step. Last run: 31 of 31 checks passed.

Phase 3 storage: the database stores the photo path and size. The photo bucket and the compression step in the app come with the mobile and web work.

Phase 2 is partly done. Still to do: phone sign-in (needs D-001), the server step that creates the auth user for agent-assisted registration (an edge function), and the approval checklist (needs D-003).

## Security advisor

Remaining advisor notes, all expected:

- `client_actions` and `town_sequences` have RLS enabled and no policies. This is intended: only security-definer functions use them.
- `current_role_name`, `is_admin`, `place_order` and `transition_order` can be run by signed-in users. The first two are needed by the row-level security policies. The last two are the intended entry points, and they check ownership and state themselves.

## Notes for future migrations

- Supabase gives `anon` privileges on new tables and functions by default. Any new function that should not be public needs an explicit `revoke ... from anon`.
- Money is whole rupiah. Rates are basis points.
- Orders change state only through `transition_order`. Do not write to `orders.state` directly.
