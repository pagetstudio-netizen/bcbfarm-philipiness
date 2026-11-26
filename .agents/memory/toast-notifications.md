---
name: Toast notification appearance
description: User-specified shared toast style across the app, preserving white modals.
---

Across the entire app, use one shared toast appearance matching the supplied reference: a compact, translucent charcoal popup centered in the middle of the screen, with rounded corners and simple white text, no decorative icon. Show one direct message rather than a title followed by a description. Write messages in clear, natural French, especially errors about links, insufficient balance, and failed operations. Copy confirmations must fit on one line; other messages must display no more than three lines at once, without ellipses, and allow scrolling within the message if longer. Keep a clear inset from every viewport edge, animate entry and exit, respect reduced-motion preferences, and show toasts for 2.5 seconds. This applies to RobotPay too. Do not alter white modal/dialog styling.

**Why:** The user requested centered toasts, single-line copy confirmations, and a maximum of three visible lines for other messages, while keeping the full text accessible.

**How to apply:** Use the shared toast component for notifications, display the description as the direct message when present (otherwise the message text), keep standard and destructive toasts visually consistent, preserve a minimum 24px mobile edge inset, and leave white modal/dialog components untouched.