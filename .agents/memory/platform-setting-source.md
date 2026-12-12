---
name: Platform setting source
description: Source of truth and change rules for mutable platform configuration.
---

Mutable business settings are stored in the active application database and must drive runtime validation and customer-facing display. The Philippines launch defaults are a 20 PHP signup bonus, 30 PHP minimum withdrawal, 0% withdrawal fee, and 09:00–17:00 Asia/Manila withdrawal hours. A one-time migration may replace only known legacy defaults; it must preserve customized settings. The Philippines is the sole active customer country, and the product catalog remains database-managed. Recalculate the current time at submission so an open page does not keep an outdated availability result. The `disableSundayWithdrawals` setting defaults to `false`; when `true`, Sunday requests are blocked and users see the bank-closure notice. The global `disableAllWithdrawals` control is super-admin-only, requires a custom reason, leaves the withdrawal page accessible, and rejects new withdrawal requests server-side with that reason.

**Why:** the user asked to launch for the Philippines with specific PHP defaults and a Manila-time withdrawal window while keeping administrator editing and the existing product catalog. Existing administrator settings should not be overwritten just because the market changed.

**How to apply:** update settings through the administrator API, validate roles and custom text, and enforce suspensions on the server before reserving any balance. Keep the user page available and show the custom reason only when the user initiates a request. Use the configured timezone on both client and server; default to `Asia/Manila` only when it is absent.
