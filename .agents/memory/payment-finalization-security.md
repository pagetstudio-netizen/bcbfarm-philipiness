---
name: Payment finalization security
description: Safe owner checks, terminal state transitions, and balance updates for provider and manual payment flows.
---

Bind user-triggered provider actions to the authenticated owner, the stored provider token, and the matching deposit. Bind temporary OTP tokens to the user's server-side session and deposit.

Deposit approval must conditionally claim a pending or processing deposit and credit the deposit and any configured bonus in the same database transaction. Keep administrator reapproval for rejected manual deposits only after checking that they have not already been credited. Claude Pay deposits must be credited only after provider verification; generic Admin and Banker approval routes must reject them. Rejection must only claim an unprocessed pending or processing deposit.

Withdrawal approval or rejection must conditionally claim an open withdrawal. A rejection refund and its transaction-history entry must commit in the same database transaction as the status change. Provider callbacks must be authenticated and idempotent; generic update methods must not set terminal statuses.

Every customer-facing credit endpoint must derive its amount and eligibility on the server, prevent duplicate claims with a database-side conditional update, and commit the claim marker, balance change, and ledger entry atomically. Never accept a client-submitted balance or provider status as proof of payment.

**Why:** a security audit found owner-ID checks missing from some SendavaPay actions, full user/payment-token objects in staff responses, and non-atomic status/refund paths that could expose credentials or create inconsistent balances.

**How to apply:** use the storage-level conditional finalization methods from every staff and provider route; return only the user and payment fields required by each screen.

For this project, do not narrow the current administrator roles as part of a security hardening change. Protect balance changes and payment transitions with server-side validation, atomic finalization, and role checks while preserving the existing staff permissions.

**Why:** the user confirmed that administrators must retain their established ability to reopen rejected deposits and asked security work not to change who is currently authorized.

**How to apply:** verify route permissions and state-transition invariants independently; ask before changing any administrator capability.
