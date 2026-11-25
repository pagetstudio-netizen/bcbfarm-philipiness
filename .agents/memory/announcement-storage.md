---
name: Announcement storage
description: Storage choice and size limits for the account announcement feed.
---

Store the small administrator-managed announcement feed as JSON in the existing platform settings store. Accept only PNG, JPEG, and WebP image data, and enforce per-image, item-count, and total-storage limits. Move announcements to a dedicated table if the feed grows beyond these bounds.

**Why:** This reuses the active database without adding a schema migration to the existing deployment while keeping uploaded images and request sizes bounded.

**How to apply:** Keep the account announcements setting out of public and general settings responses; protect all writes with the existing administrator PIN and role checks.
