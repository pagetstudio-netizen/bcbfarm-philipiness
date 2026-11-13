---
name: Balance separation
description: Accounting policy for non-withdrawable deposit funds and withdrawable user earnings.
---

Use `users.balance` as the user's single visible and spendable balance. Deposits, bonuses, earnings, commissions, and rewards all contribute to it. Product purchases and withdrawals debit from the same total. The admin platform-balance statistic excludes the remaining signup-bonus credit for accounts with neither an approved deposit nor a non-revoked product; once either condition is met, count the full account balance. Keep this adjustment limited to the statistic, not the user's spendable balance. The adjacent “Mes revenus” figure is an informational cumulative total of credited product earnings (`users.totalEarnings`), never a second spendable balance.

Withdrawals still require at least one eligible active stable-product position and all other existing withdrawal conditions. The legacy `depositBalance` and `withdrawalBalance` columns may remain for internal credit classification and compatibility, but must not restrict purchases or withdrawals or be presented as separate user balances.

**Why:** The user requires one spendable balance while also requesting a separate, informational “Mes revenus” statistic, and explicitly asked that inactive signup bonuses not inflate the admin platform-balance figure.

**How to apply:** Read `balance` for user-facing totals and sufficiency checks; show `totalEarnings` only as cumulative credited income. For the admin platform-balance statistic, subtract only remaining signup bonus amounts for accounts without a qualifying deposit or non-revoked product. Keep the stable-product withdrawal gate on the server, and avoid deleting legacy columns or historical transaction records as part of this policy change.
