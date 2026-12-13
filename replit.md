# Scotgold Resources Ltd. - Gold exploration platform

## Overview

This project is configured for English-speaking customers in the Philippines. Customer balances, product prices, fees, and administrator statistics use PHP directly. Invitation-task reward source amounts are converted from CFA to PHP at 10 CFA per PHP. The fortune-wheel game alone converts its former franc prize values at 10 PHP per franc. The existing product catalog remains database-managed.

## User Preferences

Preferred communication style: Simple, everyday language.
Complete already-open work directly when its requirements are clear. Do not create additional project tasks or ask follow-up questions for requirements already provided.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state, React Context for auth state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (dark mode default)
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **Session Management**: express-session with connect-pg-simple backed by the Supabase PostgreSQL pool
- **Authentication**: Session-based auth with bcrypt password hashing
- **API Design**: RESTful JSON API under `/api` prefix

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with `db:push` command
- **Key Tables**: users, products, userProducts, deposits, withdrawals, withdrawalWallets, paymentChannels, tasks, userTasks, transactions, platformSettings

### Authentication & Authorization
- **User Auth**: Phone number + country + password combination
- **Session Storage**: Server-side sessions with httpOnly cookies
- **Role System**: Regular users, Admins, Super Admins
- **Middleware**: `requireAuth` and `requireAdmin` middleware for route protection

### Key Features
- **Country and Currency**: Philippines (PH) is the only active customer country; financial amounts use PHP directly, except invitation-task rewards converted from CFA at 10 CFA per PHP and the game-only 10:1 franc-to-PHP prize conversion
- **Product System**: Scotgold-branded offers with earnings credited every 24 hours
- **Referral System**: 3-level commission structure for team building
- **Task System**: Invite-based tasks with CFA source rewards converted to PHP at 10 CFA per PHP
- **Admin Panel**: Full CRUD for users, deposits, withdrawals, products, payment channels, and settings
- **Provider Management**: Provider configuration cards are hidden in Admin by user request; keep server integrations and stored provider settings intact unless the user explicitly asks to disable them
- **Claude Pay**: Its dedicated Admin card is visible and always calls the production Galaxy API. RobotPay shows both country-configured GCash and PayMaya operators even when the provider status endpoint reports them unavailable, and submits the real `/transfer` request so the provider response can be recorded for Admin support. This is live behavior, not sandbox; Replit and Plesk share the Supabase database. The Admin support copy includes the request signature and provider error but never the merchant secret. Do not request an additional live-test Secret. PayMaya payouts stay blocked until the provider confirms its payout bank code.

### Project Structure
```
├── client/src/          # React frontend
│   ├── components/      # UI components including admin panel
│   ├── pages/           # Route pages (home, invest, tasks, team, account, admin)
│   ├── lib/             # Utilities (auth, queryClient, countries)
│   └── hooks/           # Custom React hooks
├── server/              # Express backend
│   ├── routes.ts        # API route definitions
│   ├── storage.ts       # Database operations interface
│   ├── db.ts            # Database connection
│   └── seed.ts          # Initial data seeding
├── shared/              # Shared code between client/server
│   └── schema.ts        # Drizzle schema and Zod validators
└── migrations/          # Database migrations
```

## External Dependencies

### Database
- **Application database**: Supabase PostgreSQL via required `SUPABASE_DATABASE_URL`; the Replit `DATABASE_URL` is retained only as the one-time migration source and is never used by the running app.
- The current schema is defined in `shared/schema.ts`; do not use legacy Supabase migration scripts because their schema and seed values are outdated.
- Plesk has a separate runtime environment, but the user confirmed Replit and Plesk share the same Supabase application database. Runtime secrets remain separate; do not assume Replit Secrets automatically exist in Plesk.
- The user-provided public production origin is `https://bcbfarm.tapfort.com`; Replit Secrets and environment variables do not automatically transfer to the separate Plesk runtime.
- **Drizzle ORM**: Type-safe database queries and schema management

### Frontend Libraries
- **Radix UI**: Accessible UI primitives (dialogs, dropdowns, tabs, etc.)
- **TanStack Query**: Server state management and caching
- **Lucide React**: Icon library

### Backend Libraries
- **bcrypt**: Password hashing
- **express-session**: Session management
- **memorystore**: In-memory session store for development

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Backend bundling for production
- **TypeScript**: Type checking across full stack

### Environment Variables Required
- Keep provider credentials and production environment values in Replit Secrets; never place literal values in `.replit` or committed source files. `.replit` must not contain `[env]` or `[userenv]` sections. Server code may read runtime values from Secrets, but must never hardcode them.
- `SUPABASE_DATABASE_URL`: Supabase PostgreSQL connection used by the app when configured
- `DATABASE_URL`: Replit-managed PostgreSQL source for the one-time development-to-Supabase migration only; it is not a runtime fallback
- `SESSION_SECRET`: Secret for session encryption (required)
- `CLAUDE_PAY_API_BASE_URL`, `CLAUDE_PAY_MERCHANT_ID`, `CLAUDE_PAY_SECRET_KEY`: Claude Pay production API configuration; keep the merchant ID and secret in Replit Secrets
- `CLAUDE_PAY_CALLBACK_IPS`: Comma-separated production source IP allowlist for Claude Pay callbacks
- `CLAUDE_PAY_WEBHOOK_BASE_URL` or `PUBLIC_APP_URL`: Public HTTPS app origin for Claude Pay callbacks and returns

## Running on Replit

### Prerequisites
- `SUPABASE_DATABASE_URL` is required for the application runtime and schema pushes. Keep `DATABASE_URL` only for explicitly authorized migration scripts; never let the app fall back to Replit PostgreSQL.
- `SESSION_SECRET` is configured as a Replit Secret.

### First-time setup
```bash
npm ci               # install the locked dependencies
npm run db:push      # apply the current schema to the configured application database
npm run dev          # start the development server on port 5000
```

The Replit database is initialized with the application schema and seeds countries, tasks, payment channels, and platform settings only when empty. Product offers are managed in the database and admin panel; startup must not insert or overwrite them. The optional `npm run db:bootstrap-vip` command inserts the initial VIP 1–VIP 8 catalog only when the products table is empty and otherwise leaves existing products untouched. Plesk has a separate runtime environment and its database connection must be configured independently.

### Checks
```bash
npm run check        # TypeScript
npm test             # automated server tests
npm run build        # production build
```

The separate `artifacts/mockup-sandbox` design preview is not required to run the application. Its dependency setup is independent and was not restored as part of the main app setup.

### Initial administrator
In production, `ADMIN_PHONE` must be explicitly configured before administrator provisioning; no hardcoded phone fallback is promoted. If it is absent, startup leaves stored administrator roles unchanged. A missing administrator is created only when `ADMIN_PASSWORD` is configured as a secret. Existing accounts are never promoted by startup, and a non-admin account matching `ADMIN_PHONE` is left unchanged. Password changes revoke other sessions.

### Workflow
The "Start application" workflow runs `npm run dev` and serves the app on port 5000 (mapped to external port 80).

---

## Recent Changes (February 2026)
- InPay Africa supports direct hosted deposits for enabled countries, signed webhooks, admin-triggered payouts, and balance checks

## Recent Changes (January 2026)
- Completed full frontend implementation with all pages and modals
- Implemented complete backend with all API routes
- Added database seeding for products, tasks, payment channels, and settings
- Removed emoji usage in favor of text country codes

## Business Rules
- **Signup Bonus**: 20 PHP by default
- **Minimum Withdrawal**: 30 PHP by default
- **Withdrawal Fee**: 0% by default
- **Withdrawal Hours**: 09:00–17:00 Asia/Manila by default
- **Product Catalog**: Keep existing database-managed products; treat their amounts as PHP without conversion
- **Administrator Settings**: Keep editable values in the active database; startup only migrates known legacy defaults and preserves custom settings
- **Max Withdrawals/Day**: Administrator-configured
- **Referral Commissions**: Level 1 (27%), Level 2 (2%), Level 3 (1%)
- **Removed Rewards**: Do not issue Tuesday team bonuses, deposit bonuses, or deposit-based referral commissions; preserve historical credits and product-purchase referral commissions
- **Product Cycle**: 80 days by default

## Supported Country
- Philippines (PH) — PHP. The user specified PayMaya and GCash as wallet labels. Provider compatibility and recipient accounts still require administrator configuration; do not seed payment numbers.