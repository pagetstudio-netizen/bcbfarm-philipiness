---
name: Manual deposit references and notifications
description: Screenshot-free manual payment-number deposits and their Telegram group alert.
---

Manual deposits made through a payment number require a non-empty transaction reference; they do not require or store a screenshot. The optional confirmation message may also be supplied. After creating the deposit in pending status, send its review details to the Telegram group using the existing server-side bot configuration. If the bot token or group ID is not configured, keep the deposit recorded, report that notification was not sent, and do not ask the user for secrets until they are ready. The administrator-configured payment destination can be either a phone number or a short numeric agent ID; this destination is separate from the optional USSD code template, where `{montant}` is replaced with the amount already selected on the deposit page. Never hardcode recipient phone numbers, account-holder names, or operator payment records in application source or startup seeds; administrators manage them as editable database rows.

Do not credit the balance automatically: the deposit remains pending for administrator review. RobotPay may continue accepting a reference or confirmation message without a screenshot.

**Why:** the user explicitly requested reference-based manual deposits, group notifications, deferred bot-key configuration, a per-number USSD payment code, clarified that the agent ID is where customers send the money, and requires admins to add/remove recipient records without code edits.

**How to apply:** keep bot credentials server-side in `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`; include only the deposit review data, escape user-provided text, and never expose the token to the client. Label the destination as the recipient number in admin and customer views; store the optional USSD template separately and do not route automatic payment operators through the manual proof screen.
