---
name: Claude Pay Philippines
description: Important limits in the supplied Galaxy API and Philippines merchant cash-out documentation.
---

Do not add an undocumented payer-phone field to the standard `/api/transfer` direct-pay-in request. The docs show a phone-like account field only on the GCash QR endpoint, not the direct GCash/PayMaya transfer request; store the supplied number with the deposit, but expect the provider cashier may still request payer confirmation.

GCash cash-outs use the documented `gcash` bank code. The supplied cash-out documentation does not specify a PayMaya payout bank code, so require explicit provider confirmation/configuration before enabling PayMaya automatic payouts. The merchant cash-out guide also describes provider approval/completion after submission; do not promise fully autonomous settlement without live merchant confirmation.

Replit development and Plesk production share the same Supabase application database, but their runtime secrets are separate. Replit development can use the existing Claude Pay Secrets for real production API calls when the shared provider settings are enabled. Do not request an extra live-test Secret; require current user authorization before enabling shared payment settings.

**Why:** The API reference leaves important behavior and one payout code unspecified, while the merchant guide describes a manual approval step. The user confirmed that both runtimes share Supabase and authorized Replit live testing.

**How to apply:** Keep PayMaya payout blocked until its code is confirmed. Replit live testing is real money, not sandbox, and writes to the shared database; enable it only after the user specifically authorizes it. Validate real deposits and payouts before claiming end-to-end automation.
