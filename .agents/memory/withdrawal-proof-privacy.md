---
name: Withdrawal proof privacy
description: What may appear in the shared withdrawal-proof feed.
---

On a published withdrawal proof, show the uploaded receipt image, the submitter’s comment, the BCB Farm logo, the submission date, and only a masked phone number. Never return the full phone number, linked withdrawal, amount, or order number in the shared feed API. Show withdrawal details only during submission so the user can confirm the selected approved withdrawal.

**Why:** The user later requested a branded profile row with a masked number and date, while the earlier privacy requirement still excludes full account and withdrawal details.

**How to apply:** Mask the phone on the server before returning published proofs; keep the shared feed limited to the approved image, comment, BCB Farm logo, date, and masked phone.
