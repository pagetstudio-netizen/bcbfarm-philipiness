---
name: Payment finalization security
description: Safe owner checks, terminal state transitions, and balance updates for provider and manual payment flows.
---

Bind user-triggered provider actions to the authenticated owner, the stored provider token, and the matching deposit. Bind temporary OTP tokens to the user's server-side session and deposit.

Deposit approval must conditionally claim a pending or processing deposit and credit the deposit and any configured bonus in the same database transaction. A super-admin may explicitly reapprove a rejected deposit only after checking that it has not already been credited. Rejection must only claim an unprocessed pending or processing deposit.

Withdrawal approval or rejection must conditionally claim an open withdrawal. A rejection refund and its transaction-history entry must commit in the same database transaction as the status change. Provider callbacks must be authenticated and idempotent; generic update methods must not set terminal statuses.

**Why:** a security audit found owner-ID checks missing from some SendavaPay actions, full user/payment-token objects in staff responses, and non-atomic status/refund paths that could expose credentials or create inconsistent balances.

**How to apply:** use the storage-level conditional finalization methods from every staff and provider route; return only the user and payment fields required by each screen.
