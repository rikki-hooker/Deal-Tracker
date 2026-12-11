-- Apply only in an isolated database after approval. Runtime role must be
-- non-owner, NOSUPERUSER, NOBYPASSRLS; migration role is separate.
CREATE TABLE transaction_access (
 account_id bigint NOT NULL, deal_id bigint NOT NULL, user_id bigint NOT NULL,
 person_id bigint NOT NULL, can_edit boolean NOT NULL DEFAULT false,
 PRIMARY KEY(account_id,deal_id,user_id,person_id),
 FOREIGN KEY(account_id,deal_id) REFERENCES transaction_records(account_id,deal_id)
);
ALTER TABLE transaction_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_access FORCE ROW LEVEL SECURITY;
CREATE POLICY access_self ON transaction_access FOR SELECT USING (
 account_id::text=current_setting('tracker.account',true) AND
 user_id::text=current_setting('tracker.user',true) AND
 person_id::text=current_setting('tracker.person',true));
CREATE POLICY record_read ON transaction_records FOR SELECT USING (
 EXISTS (SELECT 1 FROM transaction_access a WHERE a.account_id=transaction_records.account_id AND a.deal_id=transaction_records.deal_id));
CREATE POLICY record_edit ON transaction_records FOR UPDATE USING (
 EXISTS (SELECT 1 FROM transaction_access a WHERE a.account_id=transaction_records.account_id AND a.deal_id=transaction_records.deal_id AND a.can_edit))
 WITH CHECK (EXISTS (SELECT 1 FROM transaction_access a WHERE a.account_id=transaction_records.account_id AND a.deal_id=transaction_records.deal_id AND a.can_edit));
CREATE POLICY audit_read ON transaction_audit FOR SELECT USING (
 EXISTS (SELECT 1 FROM transaction_access a WHERE a.account_id=transaction_audit.account_id AND a.deal_id=transaction_audit.deal_id));
CREATE POLICY audit_append ON transaction_audit FOR INSERT WITH CHECK (
 actor_id::text=current_setting('tracker.user',true) AND EXISTS (SELECT 1 FROM transaction_access a WHERE a.account_id=transaction_audit.account_id AND a.deal_id=transaction_audit.deal_id AND a.can_edit));
-- tracker_runtime must be created by administrator before applying grants.
REVOKE ALL ON transaction_records,transaction_access,transaction_audit FROM PUBLIC;
GRANT SELECT ON transaction_records,transaction_access,transaction_audit TO tracker_runtime;
GRANT UPDATE(field_values,revision,updated_at) ON transaction_records TO tracker_runtime;
GRANT INSERT ON transaction_audit TO tracker_runtime;
-- No runtime record creation, membership changes, audit update/delete.
