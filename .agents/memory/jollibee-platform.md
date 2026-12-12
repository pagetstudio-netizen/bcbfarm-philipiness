---
name: Philippines platform launch
description: Durable market and configuration decisions for the English PHP customer platform.
---

## Market
- Philippines (PH) is the sole active customer country and PHP is the native currency.
- Legacy country rows and financial history are retained but legacy countries remain inactive and hidden from customer selectors.
- Payment operators and recipient accounts must be configured by an administrator only after support is verified; never seed fictional account details.
- The `@assets` alias in Vite points to `attached_assets/`, NOT `client/src/assets/`. Always copy images there.

## Launch defaults
- signupBonus: 20 PHP
- minWithdrawal: 30 PHP
- withdrawalFees: 0%
- withdrawalStartHour: 09:00, withdrawalEndHour: 17:00, timezone: Asia/Manila
- Existing product catalog remains database-managed; treat prices as PHP without conversion.
- Keep other financial rules administrator-configurable.

## DB Schema Notes
- `countries` table was added manually via SQL (drizzle-kit push is interactive — use `node -e` with pg directly for non-interactive migrations).
- Signup bonus is fetched dynamically from settings.signupBonus in createUser.
- maxWithdrawalsPerDay is fetched from settings in withdrawal route.

## Admin Panel Tabs
dashboard | deposits | withdrawals | users | products | channels | countries | giftcodes | settings
