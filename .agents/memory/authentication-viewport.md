---
name: Authentication viewport
description: Persistent layout and field-icon requirements for login and registration.
---

The login and registration pages must stay fixed to the viewport without page scrolling and use BCB Farm imagery, the supplied phone, password, verification, and invitation icons, light input panels, solid platform-green primary buttons, and pink outlined account-switch buttons. Keep the selected country and dial code clearly visible against the light field. The shared country-selection modal and the active country list configured by Admin must remain unchanged; never substitute fallback countries. Keep login and registration verification codes server-checked, single-use, session-bound, expiring, and rate-limited. Never persist passwords or phone numbers in browser storage.

**Why:** The user corrected the previous Anu Farm artwork and requested BCB Farm images, readable country calling codes, and solid platform colors; earlier security and country-selector requirements still apply.

**How to apply:** Use existing BCB Farm assets for both authentication headers, keep country data sourced from the active API list, use solid green accents rather than gradients, keep the page and document fixed, and retain server-side challenge validation.
