-- Development migration only. Apply with migration owner, never runtime role.
CREATE TABLE tracker_bootstrap_proofs(digest text PRIMARY KEY);
CREATE TABLE tracker_rate_windows(scope text NOT NULL, bucket bigint NOT NULL, hits integer NOT NULL CHECK(hits>0), PRIMARY KEY(scope,bucket));
REVOKE ALL ON tracker_bootstrap_proofs,tracker_rate_windows FROM PUBLIC,tracker_runtime;
GRANT INSERT ON tracker_bootstrap_proofs TO tracker_auth;
GRANT SELECT,INSERT,UPDATE ON tracker_rate_windows TO tracker_auth;
