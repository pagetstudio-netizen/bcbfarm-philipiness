---
name: Toast notification appearance
description: User-specified shared toast style across the app, preserving white modals.
---

Across the entire app, use one shared toast appearance matching the supplied reference: a compact, translucent charcoal popup near the lower center, with rounded corners and simple white text, no decorative icon. Show one direct message rather than a title followed by a description. Write messages in clear, natural French, especially errors about links, insufficient balance, and failed operations. Let messages wrap to show their full text without ellipses; if exceptionally long, keep the toast within the viewport and allow its content to scroll. Keep a clear inset from every viewport edge, animate entry and exit, respect reduced-motion preferences, and show toasts for 2.5 seconds. This applies to RobotPay too. Do not alter white modal/dialog styling.

**Why:** The user requested a toast matching their screenshot, full text without ellipses, and a single understandable French message with no separate title.

**How to apply:** Use the shared toast component for notifications, display the description as the direct message when present (otherwise the message text), keep standard and destructive toasts visually consistent, remove line clamping, preserve a minimum 24px mobile edge inset, and leave white modal/dialog components untouched.