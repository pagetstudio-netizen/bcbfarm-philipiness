---
name: Product per-user limit
description: One-time purchase limit behavior and customer-facing sold-out state.
---

An administrator may enable a one-purchase-per-user cap per product; disabled means unlimited repeat purchases. Count prior user-initiated paid purchases, including completed or revoked records, toward the cap; admin assignments and free claims are not purchases. Enforce the cap inside the purchase transaction. Do not disclose the cap while the user can still buy; after it is reached, show “Stock épuisé”.

**Why:** The user requested an optional one-purchase-per-user limit, unlimited buying when disabled, and a sold-out notice only after the limit is reached. Admin assignments and free claims use separate flows and do not represent user purchases.

**How to apply:** Keep the per-product rule separate from activity launch limits and global stock capacity. Preserve previous paid purchases when an administrator enables or re-enables the cap, and keep the schema migration additive.
