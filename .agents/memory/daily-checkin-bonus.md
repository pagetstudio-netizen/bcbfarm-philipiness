---
name: Daily check-in bonus
description: Eligibility and accounting rules for the daily presence reward.
---

The homepage presence button awards the amount configured in the active application database as the daily login bonus once per calendar day; its current value is 20 FCFA. A repeated claim on the same day must not credit the account again and should tell the user to return tomorrow. Keep this reward separate from fortune-wheel turns and product earnings.

**Why:** the user changed the daily login bonus to 20 FCFA and explicitly wants it read from the database, not hardcoded or added to the startup seed.

**How to apply:** read the configured amount for server status, claims, and customer-facing copy; fail explicitly if it is missing. Enforce claims on the server, record the reward as its own transaction, and credit the unified spendable balance without changing product earnings or wheel eligibility.
