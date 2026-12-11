# V0.4.3 security validation — 2026-12-11

## Final status: isolated security and recovery tests passed; production release blocked

Verified GitHub Actions run [48882581916](https://github.com/rikki-hooker/Deal-Tracker/actions/runs/48882581916), commit 5d365f1b93327ab6a9f24dc2594d625ac463326a, job 150327759448. All steps completed successfully. Logs independently inspected: 24/24 Node tests, zero failures/skips, PostgreSQL 16.16 integration and recovery passed. Actual RLS, concurrent revision conflict, audit trigger, runtime audit insert/delete denial and session repository exercised.

## Recovery evidence
Native pg_dump/pg_restore from the temporary PostgreSQL service container restored two fictional transactions (64 fields each), access rows, audit and replay records into a fresh database in the same cluster. Restored sessions revoked; RLS, cross-account denial, audit deletion denial and concurrent edits revalidated. Log: "Backup and restore passed: 2 records, 64 fields each, audit and replay preserved, sessions revoked, RLS and concurrent edits verified; elapsed ms=377". Container and network removal confirmed. The 377 ms is a small-fixture measurement, not production RTO.

## Resolved failure
Run 48882418416 passed regression and integration tests but skipped recovery because Ubuntu could not locate postgresql-client-16 (exit 100). Commit 5d365f1 removed that dependency and used matching container utilities. Corrected run passed; no remaining observed test failures.

## Limitations and warnings
Roles shared within test cluster; separate-cluster role recreation, encrypted offsite backups, PITR and production RPO/RTO not validated. Node 20 action runtime and punycode deprecation warnings and temporary local trust authentication were nonblocking. Production must use restricted credentials and secure authentication. Expected permission-denied and duplicate-key log entries are negative-test evidence, not failures.

## Release gates
Trusted FUB bootstrap, first-use replay risk, current membership verification, HTTP transport/CSRF/rate limits, production role credentials, interface integration and commercial hosting approval remain outstanding. No production deployment or hosted database authorized. No FUB or sheet changes. Only fictional data used. Documentation-only finalization does not change tested application code.
