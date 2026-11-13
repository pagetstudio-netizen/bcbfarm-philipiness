---
name: Platform setting source
description: Source of truth and change rules for mutable platform configuration.
---

Mutable business settings are stored in Supabase platform settings and must drive runtime validation and customer-facing display. Do not hardcode newly requested values or add them to startup seeds. If required configuration is missing or invalid, fail explicitly instead of silently applying a different amount. Withdrawal hours use the timezone configured in Supabase; the user selected Chad time (`Africa/Ndjamena`). The `disableSundayWithdrawals` setting defaults to `false`; when `true`, Sunday requests are blocked and users see the bank-closure notice. The global `disableAllWithdrawals` control is super-admin-only, requires a custom reason, leaves the withdrawal page accessible, and rejects new withdrawal requests server-side with that reason.

**Why:** the user explicitly requested current deposit, withdrawal, and bonus values be maintained in the database rather than hardcoded or seeded, selected Chad time for withdrawal-hour enforcement, requested an administrator-controlled Sunday closure, and now wants a manual global suspension with an administrator-written notice.

**How to apply:** update Supabase settings through the administrator API, validate roles and custom text, and enforce suspensions on the server before reserving any balance. Keep the user page available and show the custom reason only when the user initiates a request. Read the configured withdrawal timezone on both client and server, and keep the seed unchanged.
