---
name: WhatsApp brand icon
description: The correct brand mark for community links when replacing a Telegram icon.
---

Use the existing WhatsApp SVG asset for the community-link icon. In the home popup, use “Rejoins le groupe WhatsApp” for the button when the saved label is blank or Telegram-branded, and “Rejoins WhatsApp” in the message. Keep the administrator-configured destination URL unchanged; preserve custom labels that do not mention Telegram. Do not substitute a Lucide glyph for the WhatsApp mark. The default team photo is independent of the popup copy: show the existing/default text alongside it, and let the administrator replace or remove the photo without changing that text. Custom popup copy remains editable; restoring defaults must not change the button label or destination.

**Why:** the user asked to add the team photo without replacing the popup copy, while retaining administrator controls and the existing WhatsApp action.

**How to apply:** reuse `/whatsapp.svg` on the home welcome popup and service/community card; keep image and copy settings independent, and preserve the configured button text and URL.
