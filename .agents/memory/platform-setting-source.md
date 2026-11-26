---
name: Platform setting source
description: Source of truth and change rules for mutable platform configuration.
---

Mutable business settings are stored in the active application database and must drive runtime validation and customer-facing display. Do not hardcode newly requested values or add them to startup seeds. If required configuration is missing or invalid, fail explicitly instead of silently applying a different amount. Withdrawal hours use the configured timezone; the user selected Chad time (`Africa/Ndjamena`), which is the fallback only when no timezone is saved. Recalculate the current time at submission so an open page does not keep an outdated availability result. The `disableSundayWithdrawals` setting defaults to `false`; when `true`, Sunday requests are blocked and users see the bank-closure notice. The global `disableAllWithdrawals` control is super-admin-only, requires a custom reason, leaves the withdrawal page accessible, and rejects new withdrawal requests server-side with that reason.

**Why:** the user explicitly requested current deposit, withdrawal, and bonus values be maintained in the database rather than hardcoded or seeded, selected Chad time for withdrawal-hour enforcement, requested an administrator-controlled Sunday closure, and now wants a manual global suspension with an administrator-written notice. A missing legacy timezone setting must not falsely block a request made during Chad's configured hours.

**How to apply:** update settings through the administrator API, validate roles and custom text, and enforce suspensions on the server before reserving any balance. Keep the user page available and show the custom reason only when the user initiates a request. Read the configured withdrawal timezone on both client and server, fall back to `Africa/Ndjamena` only when it is absent, recalculate on submission, and keep the seed unchanged.
