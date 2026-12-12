CREATE TABLE tracker_disabled_grants(scope text PRIMARY KEY);
REVOKE ALL ON tracker_disabled_grants FROM PUBLIC,tracker_runtime;
GRANT SELECT,INSERT ON tracker_disabled_grants TO tracker_auth;
