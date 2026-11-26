---
name: Supabase TLS verification
description: Certificate verification behavior observed for this project's configured Supabase PostgreSQL connection.
---

The configured PostgreSQL connection uses TLS, but Node rejects its peer certificate chain when `rejectUnauthorized` is enabled.

**Why:** A direct strict-verification probe failed with `SELF_SIGNED_CERT_IN_CHAIN`; enabling verification without a trusted CA would prevent the application from connecting.

**How to apply:** Keep transport encryption enabled. Before switching to strict certificate verification, obtain and configure the official trusted CA chain for the configured database endpoint, then verify connectivity without printing the database URL or certificate contents.
