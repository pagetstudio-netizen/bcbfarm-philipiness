---
name: WhatsApp brand icon
description: The correct brand mark for community links when replacing a Telegram icon.
---

Use the existing WhatsApp SVG asset for the community-link icon. In the home popup, use “Rejoins le groupe WhatsApp” for the button when the saved label is blank or Telegram-branded, and “Rejoins WhatsApp” in the message. Keep the administrator-configured destination URL unchanged; preserve custom labels that do not mention Telegram. Do not substitute a Lucide glyph for the WhatsApp mark. Custom popup text and an optional uploaded image control only the body; clearing them restores the default body without changing the button label or destination.

**Why:** the user requested the real WhatsApp SVG logo and later asked to customize or restore the popup body while keeping its WhatsApp action unchanged.

**How to apply:** reuse `/whatsapp.svg` on the home welcome popup and service/community card; keep popup body settings independent from the configured button text and URL.
