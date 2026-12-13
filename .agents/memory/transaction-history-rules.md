---
name: Transaction history rules
description: User-facing transaction history requirements and the shared order number used by admins.
---

User histories and RobotPay payment screens must never show payment-provider names. Do not show provider transaction references in RobotPay; keep transaction references in the user's transaction history. When Claude Pay returns a validated HTTPS cashier URL, redirect directly instead of showing an intermediate provider page. Deposits must never show fees; withdrawal fees may be shown. Each history record uses a `deqmsll` order number that administrators can search for the corresponding transaction.

**Why:** The user explicitly requires provider-neutral customer screens, references in transaction history rather than RobotPay, no deposit fees, and an order number that works in admin search.

**How to apply:** Keep provider identifiers in operational/admin details only, redirect directly to a validated cashier URL when available, use the same deterministic order-number format in user and admin histories, and show fees only for withdrawals.