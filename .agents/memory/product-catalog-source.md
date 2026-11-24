---
name: Product catalog source
description: Product offers are database-managed, not restored from hardcoded seed data.
---

Treat the database as the source of truth for product names, prices, daily earnings, duration, and total return. Never insert or overwrite the catalog on every startup. If the database is empty and the user explicitly asks to recreate the initial catalog, add it once with an idempotent bootstrap and preserve future administrator edits.

**Why:** the user asked that product changes be stored in the database rather than hardcoded, and later explicitly authorized a one-time VIP catalog setup when the Replit database has no products.

**How to apply:** read offers from the products table in user-facing and admin flows; before any bootstrap, check whether rows already exist and preserve them. Keep the one-time initial catalog separate from recurring startup seed logic.
