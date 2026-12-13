# Threat Model

## Project Overview

Scotgold is a React and Express application for Philippine customers, with PHP balances, product earnings, deposits, withdrawals, administrator and banker panels, and multiple payment-provider integrations. PostgreSQL is hosted by Supabase. Replit and Plesk are separate runtimes and must receive their own secrets and production configuration.

## Assets

- **Accounts and sessions** — password hashes, administrator PIN hashes, session cookies, and role assignments protect all customer and staff actions.
- **Balances and transaction records** — deposit credits, withdrawals, bonuses, earnings, and administrator adjustments represent real financial value.
- **Payment and identity data** — names, phone numbers, payout wallet numbers, provider references, and uploaded deposit proofs are sensitive customer data.
- **Provider credentials and signing material** — API keys, merchant IDs, webhook secrets, and database/session secrets can authorize payment actions or expose stored data.
- **Administrative audit history** — records who changed balances, reviewed transactions, or changed access controls.

## Trust Boundaries

- **Browser to application API** — browser input is untrusted; routes must authenticate, authorize, validate, and derive financial values on the server.
- **Application to Supabase** — database traffic uses the pinned Supabase root CA and rejects untrusted certificates.
- **Application to payment providers** — server calls use HTTPS; provider status responses must match the stored merchant reference and amount.
- **Provider callback to application** — callbacks are public ingress and require provider-specific signature checks, and IP allowlisting where supported, before changing transaction state.
- **Customer to administrator or banker** — role decisions are loaded from the database on each protected request; Admin routes also require the configured PIN-verification state.
- **Development to production** — Replit and Plesk are separate runtimes. Secrets must be configured independently and never placed in source files or `.replit`.

## Scan Anchors

- Production startup and transport headers: `server/index.ts`
- Authentication, role gates, payment routes, and callbacks: `server/routes.ts`, `server/admin-access.ts`
- Atomic balance and transaction operations: `server/storage.ts`
- Provider request signing and callback verification: `server/*pay.ts`
- Production database TLS: `server/db.ts`, `server/supabase-tls.ts`
- Public surfaces: login, registration, settings display, provider callbacks. Authenticated surfaces: customer account and payment routes. Staff surfaces: `/api/admin/*` and `/api/banker/*`.
- `artifacts/mockup-sandbox` is a design preview and is not part of production payment processing.

## Threat Categories

### Spoofing

An attacker may steal a session or forge a provider callback. Protected routes must re-check the current account, ban state, and required role. Admin routes must also enforce PIN verification, which expires after eight hours when a PIN is required. Provider callbacks must validate their signature and configured source IP, then bind the callback to the stored merchant, order ID, and amount.

### Tampering

The client must never choose a credit amount, transaction status, provider result, or wallet balance. Server code must use database-configured rewards and products, validate provider references, and finalize credits and refunds atomically and idempotently. Customer profile updates must not write balance fields. Provider-linked Claude Pay deposits must not use manual approval routes; only verified provider status or callbacks may credit them. Administrator balance changes remain privileged, validated, and audited.

### Repudiation

Sensitive administrator balance changes and transaction reviews must record the acting staff account and target. Provider order references and the transaction ledger must remain linked to final status changes. Balance changes and their audit entries must commit together.

### Information Disclosure

Secrets must remain in each runtime's secret manager and never appear as literal values in source, build artifacts, or `.replit`. API responses must omit password hashes, PIN hashes, and provider signatures. Staff-only payment details must remain behind server-side role checks. Logs must not include credentials, signatures, or request bodies.

### Denial of Service

Authentication attempts and provider-status polling must be rate-limited. Request bodies must remain size-limited, and external provider calls must use timeouts. Expensive or repeated balance-affecting actions must use database-side conditional updates rather than client-only checks.

### Elevation of Privilege

Admin and banker route allowlists must be enforced on the server. Bankers must not gain general balance-editing routes; settings, role changes, and other super-admin actions must remain restricted. Unknown actions and invalid IDs must fail closed.

### Cryptographic Failures

Production browser traffic must use HTTPS; provider calls must use HTTPS; and Supabase TLS must verify the configured root CA. Session cookies must be Secure, HttpOnly, and browser-only in production. Claude Pay, InPay, and PPayPros currently require MD5-format signatures in their documented protocols; do not replace these with a different algorithm unless the provider supports it, and compensate with TLS, strict transaction binding, and callback authentication. This is transport and integrity protection, not end-to-end encryption: the application must read transaction details to validate and route payments.
