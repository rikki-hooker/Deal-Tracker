-- Operator-only; no runtime or authentication service permission to remove disablement.
CREATE TABLE tracker_reenable_audit(scope text NOT NULL, approved_by text NOT NULL, ticket text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON tracker_reenable_audit FROM PUBLIC,tracker_runtime,tracker_auth;
CREATE ROLE tracker_release_operator NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT SELECT,DELETE ON tracker_disabled_grants TO tracker_release_operator;
GRANT INSERT ON tracker_reenable_audit TO tracker_release_operator;
