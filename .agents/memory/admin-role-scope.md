---
name: Admin role scope
description: Access boundaries between ordinary administrators and super administrators.
---

Non-super administrators can access and manage all main administrator-panel sections except Settings. Keep the Settings panel and its nested audit log, team-bonus controls, and provider-balance tools super-admin-only. Permanent account deletion, administrator/super-administrator role changes, and global statistics reset also remain super-admin-only. Bankers can use normal customer pages and open the banker panel; the panel’s user directory is read-only and shows current balance plus active products. An explicit banker role grants banker-panel actions even when the account also has a non-super-admin role; non-super admins without the banker role retain only the existing withdrawal scope.

**Why:** The user requested normal account access for bankers, banker-panel access, and user balance/product visibility without manual balance editing. The user also chose consultation plus management for non-super admin tabs other than Settings.

**How to apply:** Enforce role boundaries in the interface and server routes. Keep banker user summaries read-only and narrowly scoped; do not expose manual balance mutation through banker APIs. Never rely on hiding Settings alone; protect its API and nested tools, and retain explicit server-side checks for destructive or role-changing actions.

Permanent account deletion is reserved for super administrators. The user explicitly authorized irreversible removal of the selected account and its associated financial data, while preserving other accounts. Protect super-administrator accounts from this action, and require the target's exact phone number as confirmation.

**Why:** The user requested real database deletion, not banning or hiding accounts. Super-administrator protection prevents accidental loss of administrative access.

**How to apply:** Delete atomically, invalidate the target's sessions, and preserve other users' balances and accounts. Retain gift codes already shared with others by transferring their administrative ownership rather than deleting other users' claims.
