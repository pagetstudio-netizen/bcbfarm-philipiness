---
name: Platform setting source
description: Source of truth and change rules for mutable platform configuration.
---

Mutable business settings are stored in Supabase platform settings and must drive runtime validation and customer-facing display. Do not hardcode newly requested values or add them to startup seeds. If required configuration is missing or invalid, fail explicitly instead of silently applying a different amount. Withdrawal hours use the timezone configured in Supabase; the user selected Chad time (`Africa/Ndjamena`). The `disableSundayWithdrawals` setting defaults to `false`; when `true`, Sunday requests are blocked and users see the bank-closure notice.

**Why:** the user explicitly requested current deposit, withdrawal, and bonus values be maintained in the database rather than hardcoded or seeded, selected Chad time for withdrawal-hour enforcement, and requested an administrator-controlled Sunday closure.

**How to apply:** update the Supabase settings transactionally, confirm the stored values and runtime API, read the configured withdrawal timezone on both client and server, and keep the seed unchanged. Preserve the Sunday toggle as an explicit database setting; inactive means no Sunday-only restriction.
