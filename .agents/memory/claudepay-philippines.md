---
name: Claude Pay Philippines
description: Important limits in the supplied Galaxy API and Philippines merchant cash-out documentation.
---

Do not add an undocumented payer-phone field to the standard `/api/transfer` direct-pay-in request. The docs show a phone-like account field only on the GCash QR endpoint, not the direct GCash/PayMaya transfer request; store the supplied number with the deposit, but expect the provider cashier may still request payer confirmation.

GCash cash-outs use the documented `gcash` bank code. The supplied cash-out documentation does not specify a PayMaya payout bank code, so require explicit provider confirmation/configuration before enabling PayMaya automatic payouts. The merchant cash-out guide also describes provider approval/completion after submission; do not promise fully autonomous settlement without live merchant confirmation.

**Why:** The API reference leaves important behavior and one payout code unspecified, while the merchant guide describes a manual approval step.

**How to apply:** Keep live features disabled until the merchant supplies the production host and credentials, confirm the PayMaya payout code, and validate real deposits and payouts before claiming end-to-end automation.
