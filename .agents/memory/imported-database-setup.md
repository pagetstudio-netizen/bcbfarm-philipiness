---
name: Imported database setup
description: Fresh imported projects may have only Replit's session table before the checked-in application schema is applied.
---

When setting up an imported app that uses Drizzle and connect-pg-simple, preserve the existing `session` table and treat application tables as new, even if Drizzle presents an ambiguous rename prompt.

**Why:** Drizzle can misidentify a pre-existing session table as a rename candidate for the first application table during an interactive schema push.

**How to apply:** Inspect `information_schema` first; apply the checked-in schema transactionally while skipping only tables already present and structurally identical, never using a broad force push when it could rename or drop session data.

When copying a database snapshot into a newly configured destination, stop the app first: startup seeding can create initial rows and scheduled jobs can write business records before the import starts. Resume the app only after the copy is committed and verified.

**Why:** A live app pointed at the destination can seed or mutate it between schema setup and data transfer, making an empty-destination check fail or changing the copied state.

**How to apply:** Pause the application workflow, copy and verify in one destination transaction, then restart it against the destination and check its startup logs.