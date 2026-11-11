---
name: Soleaspay retirement
description: The payment provider is no longer part of this app; legacy deposit metadata remains preserved.
---

Soleaspay is not an active payment provider for this app.

**Why:** the user asked to remove the complete integration because it is no longer used and could confuse payment handling.

**How to apply:** do not restore its checkout, verification, API routes, virtual payment channel, settings, or secret documentation. Keep legacy deposit identifiers and database columns unless the user separately approves removing historical data.
