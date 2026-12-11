-- Design only; do not execute against a live database.
CREATE TABLE transaction_records (
 account_id bigint NOT NULL CHECK(account_id>0),
 deal_id bigint NOT NULL CHECK(deal_id>0),
 schema_version integer NOT NULL DEFAULT 1 CHECK(schema_version=1),
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0),
 field_values jsonb NOT NULL CHECK(jsonb_typeof(field_values)='object'),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(account_id,deal_id)
);
CREATE TABLE transaction_audit (
 account_id bigint NOT NULL, deal_id bigint NOT NULL,
 revision bigint NOT NULL CHECK(revision>0),
 actor_id bigint NOT NULL CHECK(actor_id>0),
 field_id text NOT NULL, old_value jsonb, new_value jsonb,
 changed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(account_id,deal_id,revision),
 FOREIGN KEY(account_id,deal_id) REFERENCES transaction_records(account_id,deal_id)
);
ALTER TABLE transaction_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_records FORCE ROW LEVEL SECURITY;
ALTER TABLE transaction_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_audit FORCE ROW LEVEL SECURITY;
-- No policies or grants: deny by default. Future adapter must authenticate
-- membership and implement atomic revision check + audit insert in one transaction.
-- Validate field IDs/types against versioned schema before writes.
