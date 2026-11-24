---
name: Chad availability copy
description: The country claim shown in the home welcome popup.
---

The home welcome popup should state that SCOTGOLD is available in Chad, replacing its previous statement about availability across several West African countries. The user later explicitly requested enabling Chad as an administrator-managed platform country with Moov Money and Airtel Money manual-payment operators. Keep the country and operator list in the active application database, not in source code or startup seeds; the administrator must supply each actual recipient account and assign its logo on the payment-number record.

**Why:** the user first requested the Chad-only popup wording, then separately asked to add Chad and its two manual-payment operators while keeping them removable through administration.

**How to apply:** use the configured country list for support and payment availability. Do not infer country support from popup copy; when Chad is explicitly enabled, keep its country/operator entries database-managed and do not create fake recipient details.
