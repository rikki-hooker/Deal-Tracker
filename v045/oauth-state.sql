CREATE TABLE tracker_oauth_states(digest text PRIMARY KEY,binding text NOT NULL,claims jsonb NOT NULL,expires bigint NOT NULL);
REVOKE ALL ON tracker_oauth_states FROM PUBLIC,tracker_runtime;
GRANT SELECT,INSERT,DELETE ON tracker_oauth_states TO tracker_auth;
