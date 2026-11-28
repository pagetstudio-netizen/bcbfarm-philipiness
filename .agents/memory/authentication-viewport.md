---
name: Authentication viewport
description: Persistent layout and field-icon requirements for login and registration.
---

The login and registration pages must stay fixed to the viewport without page scrolling and use BCB Farm imagery, the supplied phone, password, and invitation icons, light input panels, solid platform-green primary buttons, and pink outlined account-switch buttons. Keep the selected country and dial code clearly visible against the light field. The shared country-selection modal and the active country list configured by Admin must remain unchanged; never substitute fallback countries. Do not show or require a visual verification code on login or registration. Registration must ask users to confirm their password and validate the match on both client and server. Keep login and registration submission rate limits active. Never persist passwords or phone numbers in browser storage.

**Why:** The user requested removal of the four-digit visual verification on login and signup, with password confirmation replacing the signup code; rate limiting remains as an anti-abuse control.

**How to apply:** Use existing BCB Farm assets for both authentication headers, keep country data sourced from the active API list, use solid green accents rather than gradients, keep the page and document fixed, compare signup passwords on client and server, and do not reintroduce visual auth challenges.
