---
name: Authentication viewport
description: Persistent layout and field-icon requirements for login and registration.
---

The login and registration pages must stay fixed to the viewport without page scrolling and match the supplied Anu Farm references: use the existing login/register header artwork, the supplied phone, password, verification, and invitation icons, light input panels, green-to-teal primary buttons, and pink outlined account-switch buttons. Keep a visible country selector and dial code. The shared country-selection modal and the active country list configured by Admin must remain unchanged; never substitute fallback countries. Keep login and registration verification codes server-checked, single-use, session-bound, expiring, and rate-limited. Never persist passwords or phone numbers in browser storage.

**Why:** The user supplied new Anu Farm login and registration references and asked for a fixed layout, existing field icons, and the platform’s green branding; earlier security and country-selector requirements still apply.

**How to apply:** Match the two supplied authentication references without changing the active country source or shared selector. Keep the page and document fixed to the viewport, and retain server-side challenge validation.
