---
name: Philippines availability
description: Philippines-only country availability and payment configuration.
---

The customer platform uses the Philippines as its only active country and PHP as its currency. The user specified PayMaya and GCash as the Philippines wallet labels. Existing country records and transaction history must not be deleted during the market migration; legacy countries should be inactive and excluded from customer-facing selectors. Do not infer payment-provider API compatibility or invent recipient accounts. Administrators must configure payment numbers or a verified provider separately.

**Why:** the user asked to adopt the application for Filipina customers, named PayMaya and GCash as wallet operators, and left provider/account setup to administrator configuration.

**How to apply:** Keep public country data Philippines-only, preserve legacy database records for auditability, use PayMaya and GCash only as the configured wallet labels, and verify provider compatibility before enabling automated payments.
