---
name: Activity product launch clocks
description: Country-local launch scheduling rules for activity products.
---

Activity product launch schedules use the Philippines local clock (`Asia/Manila`); the Philippines is the sole active customer country.

**Why:** The user changed the target market to the Philippines and requested all other countries be removed from customer flows.

**How to apply:** Use the configured timezone on the server when checking launch schedules. Keep release checks server-side so users cannot buy unreleased products by changing their device clock.
