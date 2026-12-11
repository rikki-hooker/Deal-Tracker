# Team Elysse Transaction Manager | Developer review

Open index.html in a desktop browser. This is an offline V0.2-derived demonstration using two fictional transactions. No credentials, real client records, remote calls or FUB writes are included. Local changes are isolated under a demo-specific browser storage key. The field dictionary lists all 64 editable fields; progress is derived separately.

## Proposed architecture (not yet implemented)
FUB UI launch (if approved) -> authenticated application UI -> application backend -> secure checklist database. Backend -> FUB API for authorized deal/contact reads and, only after explicit approval, selected native deal updates. Proposed webhook receiver -> queue -> idempotent reconciliation; polling fallback subject to FUB guidance. Never expose FUB credentials in browser code. Tenant/user authorization, encrypted storage, audit logs, retry/backoff, conflict handling and deletion/retention controls are production requirements.

FUB owns native deal ID, stage, price, close date and associated contacts. The application owns supplemental checklist statuses, conditional applicability and derived progress. Match on confirmed FUB deal ID; do not create records from address matches automatically. Preserve original source values internally. Unknown fields remain unknown; no inferred historical completion.

## Review questions
1. Which embedding/launch surfaces are supported (deal, contact, dedicated app)? Can launch context include deal/contact/user IDs and how is it verified?
2. Which deal endpoints and native fields are readable/writable? Are custom deal fields supported, with what types and limits?
3. Which deal lifecycle webhooks exist, and what are their payloads, authentication and retry semantics?
4. What registration, authentication, scopes, rate limits, hosting/security requirements and test environments apply to a private team app?
5. If embedding is unavailable, is a secure external application with FUB links and API synchronization acceptable? 

## Status and limitations
Standalone prototype only. No production backend, live API adapter, webhook receiver or embedded app is implemented. Progress rules are provisional; browser end-to-end and exact migration validation remain pending. The demo is intentionally stripped of actual transaction and contact information. The sample engine is index-based and should be replaced with stable field-ID rules before production. The demo does not establish FUB compatibility.

## Embedded Apps implementation requirements
Based on the [FUB Embedded Apps documentation](https://help.followupboss.com/hc/en-us/articles/360048843753), production requires HTTPS hosting, the FUB embedded JavaScript library, URL-safe Base64 context decoding, server-side HMAC-SHA256 signature verification, account/user/person mapping, authorization, iframe compatibility and debug-state handling. Deal-specific context, account-wide placement and private production distribution require FUB confirmation. This repository is for preliminary feasibility review, not formal approval.

## Run locally
Open `index.html` in a browser. Run `node test.js` to execute the basic tests. No dependencies or credentials are required.

## FUB feasibility confirmation — December 2026
FUB support confirmed private contact-profile and Inbox sidebar embedding, contact-linked deal selection, Deals API reads and updates including Deal Custom Fields, and deal lifecycle webhooks. Deals-page, individual-deal and full-page embedded placement are not supported. Private apps do not require public review. The project owner reports system registration completed on December 11, 2026. Credentials must remain outside this public repository. Next implementation: secure HTTPS backend, verified embedded context, contact-linked read-only pilot, stable field-ID progress rules and isolated checklist storage. No live integration or webhook registration has been implemented yet.

The project owner also reports creation of a dedicated FUB API key. Live credential validation remains pending. Initial integration testing will be read-only; secrets must be configured exclusively in the hosting provider's server-side environment.

The project owner reports Vercel connected to GitHub. Deployment is not yet verified or authorized for live credentials. Build and test the secure read-only embedded adapter before enabling the application.
