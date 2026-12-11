-- Apply after v04/schema.sql and v042/policies.sql, isolated test only.
REVOKE INSERT ON transaction_audit FROM tracker_runtime;
DROP POLICY audit_append ON transaction_audit;
-- Dedicated non-login writer, not a table owner, subject to RLS.
CREATE ROLE tracker_auditor NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT SELECT ON transaction_access TO tracker_auditor;
GRANT INSERT ON transaction_audit TO tracker_auditor;
CREATE POLICY audit_trigger_insert ON transaction_audit FOR INSERT TO tracker_auditor WITH CHECK (
 actor_id::text=current_setting('tracker.user',true) AND EXISTS
 (SELECT 1 FROM transaction_access a WHERE a.account_id=transaction_audit.account_id AND a.deal_id=transaction_audit.deal_id AND a.can_edit));
CREATE FUNCTION public.tracker_audit_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE k text; n integer;
BEGIN
 IF NEW.revision<>OLD.revision+1 THEN RAISE EXCEPTION 'Invalid revision'; END IF;
 SELECT count(*) INTO n FROM jsonb_object_keys(NEW.field_values) AS keys(key);
 IF n<>64 OR NOT (NEW.field_values ?& ARRAY(SELECT jsonb_object_keys(OLD.field_values))) THEN RAISE EXCEPTION 'Invalid field set'; END IF;
 SELECT count(*),min(key) INTO n,k FROM jsonb_object_keys(NEW.field_values) AS keys(key) WHERE NEW.field_values->key IS DISTINCT FROM OLD.field_values->key;
 IF n<>1 THEN RAISE EXCEPTION 'Exactly one changed field required'; END IF;
 INSERT INTO public.transaction_audit(account_id,deal_id,revision,actor_id,field_id,old_value,new_value)
 VALUES(NEW.account_id,NEW.deal_id,NEW.revision,current_setting('tracker.user')::bigint,k,OLD.field_values->k,NEW.field_values->k);
 RETURN NEW;
END $$;
ALTER FUNCTION public.tracker_audit_change() OWNER TO tracker_auditor;
REVOKE ALL ON FUNCTION public.tracker_audit_change() FROM PUBLIC;
CREATE TRIGGER tracker_audit AFTER UPDATE ON transaction_records FOR EACH ROW EXECUTE FUNCTION public.tracker_audit_change();
CREATE TABLE tracker_challenges(digest text PRIMARY KEY,expires bigint NOT NULL);
CREATE TABLE tracker_replays(digest text PRIMARY KEY);
CREATE TABLE tracker_sessions(digest text PRIMARY KEY,claims jsonb NOT NULL,expires bigint NOT NULL);
REVOKE ALL ON tracker_challenges,tracker_replays,tracker_sessions FROM PUBLIC,tracker_runtime;
-- Session repository uses a separate restricted role, never the transaction runtime role.
CREATE ROLE tracker_auth NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT SELECT,INSERT,DELETE ON tracker_challenges,tracker_sessions TO tracker_auth;
GRANT INSERT ON tracker_replays TO tracker_auth;
