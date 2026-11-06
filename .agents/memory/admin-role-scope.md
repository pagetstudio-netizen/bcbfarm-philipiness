---
name: Admin role scope
description: Access boundaries between ordinary administrators and super administrators.
---

Non-super administrators may access withdrawal management only. All other administration pages, settings, and actions are reserved for super administrators. Banker-only accounts remain a separate role; an account that is also a non-super administrator must not gain deposit access through the banker area.

**Why:** The user explicitly clarified that ordinary administrators should be limited to withdrawals, including access to settings and other admin pages.

**How to apply:** Enforce this boundary in both the admin interface and server authorization. When adding admin routes, allow ordinary administrators only the withdrawal functions they need; hiding a tab without blocking its API is insufficient.
