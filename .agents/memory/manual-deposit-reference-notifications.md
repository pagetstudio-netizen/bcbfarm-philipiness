---
name: Manual deposit references and notifications
description: Screenshot-free manual payment-number deposits and their Telegram group alert.
---

Manual deposits made through a payment number require a non-empty transaction reference; they do not require or store a screenshot. The optional confirmation message may also be supplied. After creating the deposit in pending status, send its review details to the Telegram group using the existing server-side bot configuration. If the bot token or group ID is not configured, keep the deposit recorded, report that notification was not sent, and do not ask the user for secrets until they are ready.

Do not credit the balance automatically: the deposit remains pending for administrator review. RobotPay may continue accepting a reference or confirmation message without a screenshot.

**Why:** the user explicitly requested reference-based manual deposits, group notifications, and deferred bot-key configuration.

**How to apply:** keep bot credentials server-side in `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`; include only the deposit review data, escape user-provided text, and never expose the token to the client.
