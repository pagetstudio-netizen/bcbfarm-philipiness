---
name: Product payout policy
description: The agreed earnings policy for purchased stable and activity products.
---

Stable products credit their configured daily earnings to the withdrawal balance after each elapsed 24-hour cycle; do this for existing stable positions as well as new purchases. Never exceed the position’s saved total return, and credit only once per elapsed cycle. On the final cycle, pay any remaining amount up to the saved total return so integer rounding does not leave the advertised total short; this final payment may exceed the displayed daily amount by the small remainder. Activity products keep their maturity payout. The homepage lists stable offers only; preserve existing activity positions and their records. Free daily check-in bonuses are separate from product earnings.

In user-facing copy, do not call the product with 24-hour earnings “stable.” Describe the timing directly, such as “les gains sont crédités toutes les 24 heures” or “produit à gains quotidiens.” This is a wording rule only; preserve the underlying product types and payout behavior.

**Why:** the user requires existing daily earnings to credit every 24 hours and wants customer-facing copy to describe that timing instead of calling the product “stable.” For VIP 1, they chose a 40,000 F total even though 333 F × 120 days is 39,960 F, so the final payment is adjusted to 373 F.

**How to apply:** use the saved purchase type and daily return, not later catalog edits; on a position’s final cycle settle only the remaining saved total, and keep each payout and position update atomic so missed cycles cannot be double-credited.
