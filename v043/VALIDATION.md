# V0.4.3 security validation — 2026-12-11

Verified run 48882254521, commit 706072ea: 24/24 Node tests, PostgreSQL 16.16 integration passed, container cleanup confirmed. Actual RLS, concurrent revision conflict, audit trigger, runtime audit insert/delete denial and session repository exercised. Expected permission and duplicate-key errors appeared in logs. Nonblocking warnings: Node 20 action runtime deprecation and temporary container local trust authentication.

Recovery test added in commit aa737107: custom archive, fresh database, compare all transaction values, access rows, audit and replay records, revoke restored sessions, retest permissions and concurrent edits. Result pending independent CI log verification. Roles are shared within the test cluster; separate-cluster role recreation, encrypted offsite backups and production RPO/RTO are not validated.

Release blocked: trusted FUB bootstrap, first-use replay risk, current membership verification, HTTP transport/CSRF/rate limits, production role credentials and interface integration. No production deployment or hosted database authorized. No FUB or sheet changes.

Recovery run 48882418416: 24/24 tests and actual PostgreSQL integration passed again. Recovery skipped because Ubuntu runner could not locate postgresql-client-16 (exit 100). Corrected in 5d365f1 by using pg_dump and pg_restore from the existing PostgreSQL service container. Corrected run pending; no recovery success claimed.
