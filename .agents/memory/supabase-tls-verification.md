---
name: Supabase TLS verification
description: Certificate verification behavior observed for this project's configured Supabase PostgreSQL connection.
---

Supabase PostgreSQL connections must verify the peer certificate and hostname with the official Supabase Root 2021 CA downloaded from the project's Supabase dashboard.

**Why:** Node's default trust store rejected the configured server chain with `SELF_SIGNED_CERT_IN_CHAIN`, but the official Supabase root CA allowed the connection to succeed with strict verification. Disabling verification would allow an untrusted endpoint to impersonate the database.

**How to apply:** Use the shared strict TLS configuration for application and utility connections to Supabase. Keep the Replit `DATABASE_URL` fallback on ordinary strict verification, and never log connection URLs, credentials, or certificate contents.
