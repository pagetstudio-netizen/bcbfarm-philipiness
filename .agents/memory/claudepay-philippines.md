---
name: Claude Pay Philippines
description: Important limits in the supplied Galaxy API and Philippines merchant cash-out documentation.
---

The user supplied production `/api/transfer` deposit codes: GCash H5 QRPH uses `payment_type=7` and `bank_code=mya`; PayMaya uses `payment_type=3` and `bank_code=PMP`. Do not add an undocumented payer-phone field to the standard direct-pay-in request; store the payer number with the deposit, but expect the provider cashier may still request payer confirmation.

The user confirmed that a live GCash test succeeded even while Claude Pay's `gcash_direct` switch status was reported as unavailable. Treat that provider switch value as distinct from the result of a GCash H5 QRPH transfer.

GCash cash-outs use the documented `gcash` bank code. The supplied `payment_type`/`bank_code` pair for PayMaya is a deposit-transfer specification and does not by itself confirm the `/api/daifu` payout `bank` value. Require explicit confirmation/configuration before enabling PayMaya automatic payouts. The merchant cash-out guide also describes provider approval/completion after submission; do not promise fully autonomous settlement without live merchant confirmation.

Replit development and Plesk production share the same Supabase application database, but their runtime secrets are separate. Replit development can use the existing Claude Pay Secrets for real production API calls when the shared provider settings are enabled. Do not request an extra live-test Secret; require current user authorization before enabling shared payment settings.

**Why:** The API reference leaves payout behavior and the `/api/daifu` PayMaya bank value unspecified, while the merchant guide describes a manual approval step. The user supplied distinct GCash and PayMaya production transfer codes, confirmed that both runtimes share Supabase, authorized Replit live testing, and reported a successful GCash transfer despite the separate switch flag.

**How to apply:** Keep PayMaya payout blocked until its code is confirmed. Replit live testing is real money, not sandbox, and writes to the shared database; enable it only after the user specifically authorizes it. Validate real deposits and payouts before claiming end-to-end automation. Do not interpret the GCash switch flag as the result or availability of the H5 QRPH transfer flow.
