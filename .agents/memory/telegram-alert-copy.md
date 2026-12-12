---
name: Telegram alert wording
description: Keep Telegram bot notifications understandable to administrators.
---

Write Telegram alerts in clear, natural English and use PHP for customer amounts. Describe the business event and use a short human-readable reason for failures. Do not include raw API paths, HTTP status codes, request payloads, or raw provider exceptions in user-facing alerts. Keep useful context such as the affected account or deposit, amount, country, and operator; escape user-provided text in HTML messages and format timestamps for people rather than as raw ISO values.

**Why:** The user asked for understandable Telegram notifications instead of technical messages.

**How to apply:** Update the existing Telegram message builders and tests together; keep bot credentials server-side and do not add new alert triggers unless requested.
