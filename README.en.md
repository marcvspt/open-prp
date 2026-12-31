# Open PRP

[Español](README.md) · [GPL-3.0-only license](LICENSE)

**Personal Resource Planning** — your app for personal finances and daily organization, all in one place.

<a id="what-can-you-do-with-open-prp"></a>

## What you can do

| Section | Purpose |
|---|---|
| **Dashboard** | Monthly summary: income, expenses, balance, card debt, installments and recurring payments. Everything on a single screen. |
| **Transactions** | Record your income and expenses with category, currency and payment method. Search and filter them by month, type or category. |
| **Cards** | Keep track of your credit cards: limit, statement date, payment date and debt automatically calculated per month. Mark your payments so you don't miss them. |
| **Installments** | Installment purchases with tracking of elapsed and remaining installments by calendar month. |
| **Recurring payments** | Subscriptions and fixed services (Netflix, electricity, internet…). Add them to a month and mark them as paid. Deleting a recurring payment from Manage keeps entries added through the current month and all entries marked as paid. |
| **Cashback** | Record the refunds your cards give you back. |
| **Shopping list** | Create lists, add items from your pantry or by hand, mark what you already bought and finish the list. On mobile, tap “From the pantry” to browse products by category and choose which list to add them to. |
| **Pantry** | Inventory of your pantry with its own categories to know what you have and what you're missing. |
| **Tasks** | Your to-dos with priority, category and due date. |
| **Events** | Plan events with dates, location and category. |
| **Notes** | Personal notes with tags to organize them. |
| **Payment methods** | Cash, transfers, cards… cards are created automatically when you register them. |
| **Categories** | A unified category system: the same ones work for transactions, pantry, installments and more. |

<a id="features"></a>

- **Multi-currency**: choose your preferred currency (EUR, MXN or USD) and the app remembers it.
- **Responsive design**: works on mobile and desktop, with light or dark theme.
- **Your data, private**: each user only sees their own information.

## Getting started

1. Go to the app and create your account (you can use your email or continue with Google).
2. In **Payment methods** you already have 3 global presets (payroll, transfer and cash). Add your accounts.
3. Register your **cards** (credit cards automatically generate their payment method).
4. Add your first **transactions** or **recurring payments**.
5. Check your **Dashboard** every month to see how you're doing.

Everything is stored under your account: you can use it from your phone, computer or tablet.

<a id="technical-documentation"></a>

## Technologies and architecture

### Technical table of contents

[Technologies and architecture](#technologies-and-architecture) · [Local development](#local-development) · [Environment variables](#environment-variables) · [Commands](#commands) · [Project structure](#project-structure) · [Database](#database) · [API and integrations](#api-and-integrations) · [Security and privacy](#security-and-privacy) · [SEO and crawling](#seo-and-crawling) · [Verification](#verification) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting) · [Contributing](#contributing) · [License](#license)

[Architecture](#architecture) · [Routing](#routing) · [Authentication / Middleware](#authentication--middleware) · [Types](#types) · [Modules](#modules) · [Centralized UI strings (i18n)](#centralized-ui-strings-i18n) · [Forms](#forms) · [Filters and URL state](#filters-and-url-state) · [Components](#components) · [Dashboard](#dashboard) · [Analytics charts](#analytics-charts) · [Error handling](#error-handling) · [PWA](#pwa) · [Accessibility](#accessibility) · [Pending checks](#pending-checks)

### Stack

| Layer | Technology |
|---|---|
| Framework | [Astro](https://astro.build) (SSR) |
| Interactive UI | [React 19](https://react.dev) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) |
| Database | [Turso](https://turso.tech) (libSQL) |
| Authentication | [Clerk](https://clerk.com) |
| Deployment | Netlify |

### Architecture

```
client (browser) → Astro SSR / API Routes → Repositories → Turso (libSQL)
                          ↕
                    Clerk (Auth)
```

- **SSR-first**: Astro renders on the server; data is fetched via repositories in the `.astro` frontmatter and the page arrives pre-rendered to the client.
- **React 19** hydrates with `client:load` where client-side interactivity is needed. On the Dashboard, the tabs, month selector and Recharts charts are islands with data prepared on the server.
- **REST API**: endpoints in `src/pages/api/*` built with factories in `src/lib/server/api-routes.ts` and helpers in `src/lib/server/api-helpers.ts`.
- **No ORM**: direct SQL queries with `@libsql/client/web` and `?` bind params.
- **Prefetch disabled**: `prefetch: false` in `astro.config.mjs` (the `ClientRouter` prefetches everything on hover by default, duplicating the SSR fetch on each navigation).

### Routing

i18n routing by `[locale]` directory (the `i18n` config in `astro.config.mjs`):
`prefixDefaultLocale: true` (all locales prefixed, including the default),
`redirectToDefaultLocale: false` and `fallbackType: "redirect"`. The `src/pages/index.astro` route redirects `/` to `/es/` and preserves query parameters.
`Astro.currentLocale` resolves the URL locale; the standard pattern in pages is:

```ts
const locale = resolveLocale(Astro.currentLocale);
const t = getLocaleDict(locale);
```

```
/                          → Redirects to /es/ (default landing)
/es                        → Public landing (prerendered, Spanish)
/en                        → Public landing (English)
/es/app                    → Redirects to /es/app/dashboard (signed in) or /es/app/login
/en/app                    → Same, localized
/es/app/login              → Public
/es/app/dashboard          → Monthly summary and Analytics
/es/app/{transactions, cards, installments, recurring-payments, cashback,
     shopping, pantry, tasks, notes, events, payment-methods, categories}
/en/app/...                → Same routes in English
/api/{module}/             → CRUD list (GET/POST)
/api/{module}/[id]         → CRUD single (GET/PATCH/PUT/DELETE)
/api/{module}/[id]/monthly → Nested sub-route (recurring-payments)
/api/card-monthly/…        → Debt calculation and history
```

- Internal links are generated with `getRelativeLocaleUrl(locale, "/app/...")` (import from `astro:i18n`) to keep the language prefix.
- `/api/*` routes have no locale prefix.
- **Language switching**. The globe link shows the target language (ES or EN) and preserves the path, query parameters and fragment. The landing uses `/es/` and `/en/`.

The build prerenders the landing page `[locale]/index.astro` in both languages and the public `/robots.txt` file. Everything under `/app/*` uses SSR because it depends on authentication and the database.

### Authentication / Middleware

`src/middleware.ts` skips session handling for the root and prerendered pages without loading Turso and Clerk secrets. Other SSR and API requests load `src/lib/server/request-middleware.ts`. Login uses the Clerk session to decide whether to redirect to the Dashboard. Private pages then load the local profile.

1. Clerk validates the session.
2. `findOrCreate(clerkId)` creates the local user if it doesn't exist.
3. `needsSync` — if email or display_name is missing, syncs from the Clerk API (avoids the HTTP call on every request).
4. Injects `context.locals.userId`, `context.locals.createdAt` and `context.locals.user`.
5. Without a session, app routes redirect to the requested language's login page with or without a trailing slash. Login itself stays public. Legacy `/app/*` routes redirect to `/es/app/*`.
6. If user resolution fails, the middleware stops the request before loading private data. Pages show a localized notice (HTTP 503, no caching) with links to retry the original page or return home. API requests receive JSON with HTTP 500.

If a month change fails on the Dashboard, Summary and Analytics keep the previous data. The notice identifies the month still on screen and lets the user retry the query.

Public pages: `/es/`, `/en/`, `/es/legal/`, `/en/legal/`, `/es/app/login` and `/en/app/login`; `/` redirects to `/es/`. React hooks from `@clerk/astro/react` (not `@clerk/clerk-react`).

#### Localizing Clerk components

Clerk components (UserButton, SignIn/SignUp) are localized per language with `@clerk/localizations`. The locale → resource mapping lives in `getClerkLocalization(locale)` (`src/lib/i18n/clerk-localizations.ts`): `es` → `esES`, `en` → `enUS` (default `esES`). The `clerk()` integration in `astro.config.mjs` receives `localization: getClerkLocalization(DEFAULT_LOCALE)` as its default value (only affects embedded components, not the Account Portal) and `prefetchUI: true`, independent of Astro navigation's `prefetch: false`. `ClerkLocaleBridge` (`src/components/ui/ClerkLocaleBridge.tsx`, a `client:load` island in `AppLayout` and `login.astro`) adjusts the localization to the page locale with `updateClerkOptions({ localization })` from `@clerk/astro/client`.

<a id="for-developers"></a>

## Local development

### Development requirements

- Node.js **26.0.0 or newer**
- pnpm **12.31.0**, pinned in the `packageManager` field of [package.json](package.json) for both workflows.

1. Run `pnpm install --frozen-lockfile` at the project root.
2. Copy [`.env.example`](.env.example) to `.env.development`. Set both keys from the same Clerk development instance and credentials for a separate Turso database.
3. Follow the [database setup](#database) before opening the private app.
4. Run `pnpm run dev`, open the URL printed by Astro and visit `/es/` or `/en/`.

Installation, development and build commands are run by the user; the agent provides the required command and reviews the output shared by the user.

## Environment variables

| Variable | Purpose | Required | Scope | Environment |
| --- | --- | --- | --- | --- |
| `SITE_URL` | HTTP(S) origin for metadata and sitemap | No | Public server | Build and site test |
| `NODE_ENV` | Runtime mode | Yes | Secret server | `development`, `test`, `production` |
| `RATE_LIMIT_POINTS` | Writes per interval (5) | No | Secret server | SSR |
| `RATE_LIMIT_DURATION` | Seconds per interval (60) | No | Secret server | SSR |
| `TURSO_DB_URL` | Remote Turso URL | Yes | Secret server | SSR and seed |
| `TURSO_DB_TOKEN` | Turso token | Yes | Secret server | SSR and seed |
| `PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk initialization | Yes | Public client | Development and build |
| `CLERK_SECRET_KEY` | Clerk sessions and profiles | Yes | Secret server | SSR |

`astro.config.mjs` validates the public key at build time. Middleware skips the dynamic import of the module that loads `astro:env/server` when prerendering landing pages and robots. CI uses `NODE_ENV=test` for tests and `NODE_ENV=production` with a dummy public key for builds. Configure the three secrets and `NODE_ENV` for SSR.

In Netlify, set `SITE_URL=https://oprp.marcvspt.tech` only in Production, with the Builds scope and `Contains secret` unchecked. For another domain, use its HTTPS origin without a path, query or fragment. `astro.config.mjs` reads the process environment through `getEnv` and validates the HTTP or HTTPS origin with the schema and an additional check. Copying `.env.example` alone is insufficient. In PowerShell, run `$env:SITE_URL="https://example.com"` before building and keep the variable set for `pnpm run test:site`.

Use `NODE_ENV=development` in `.env.development` and `NODE_ENV=production` in `.env.production` and Netlify Functions. This setting currently enables no application features. Each future development feature will require both `NODE_ENV === "development"` and its own `DEV_` flag set to `true`. Flags will use server-side `envField.boolean` fields and default to `false`.

## Commands

| Command | Purpose and effect | Requirement or target |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | Installs without changing the lockfile | Project root |
| `pnpm run dev` | Starts Astro locally | Development environment, Clerk and Turso |
| `pnpm run build` | Generates `dist/` and adapter output | Clerk publishable key and build environment |
| `pnpm run preview` | Previews the local build | Recent build and SSR settings |
| `pnpm run check` | Runs `astro check` separately | TypeScript 7 compatibility pending |
| `pnpm run test` | Runs unit and local integration tests | No credentials or build |
| `pnpm run test:site` | Inspects `dist/` | Same `SITE_URL` as the build |
| `pnpm run db:seed:dev --dry-run` | Checks files offline | Development, `.env.development` |
| `pnpm run db:seed:prod --dry-run` | Checks files offline | Production, `.env.production` |
| `pnpm run db:seed:dev` | Writes schemas and catalog | Owner only, development Turso |
| `pnpm run db:seed:prod` | Writes schemas and catalog | Owner only, production Turso |
| `pnpm run ci` | Installs with a frozen lockfile, runs tests and validates two builds | Node.js 26+, pnpm 12.31.0 and dependency access |
| `pnpm run security` | Runs audit, Bearer and TruffleHog | Git, running Docker with Linux containers, registry and image access |
| `pnpm run astro --help` | Shows Astro help | Installed dependencies |
| `pnpm audit --audit-level high` | Audits dependencies at high severity | Security CI, registry access |

## Project structure

```
db/                       → seed.js and initial schemas in schemas/
public/                   → Files with stable URLs
scripts/checks/           → Local and GitHub Actions checks
tests/                    → unit/, integration/, helpers/ and site/
src/
  assets/                 → Source assets for optimization
  styles/global.css       → Global styles
  pages/
    [locale]/index.astro  → Public landing (prerendered)
    [locale]/app/*.astro  → App pages (SSR, protected)
    api/**/               → API Routes (CRUD per module, no locale prefix)
  components/
    ui/                   → Shared UI landing + app
    app/ui/               → App-specific UI
    app/{module}/         → Section-specific components
    landing/              → Landing components
  layouts/
    BaseLayout.astro      → <head>, ClientRouter, theme, title
    AppLayout.astro       → Sidebar + main
    LandingLayout.astro   → Header + slot + Footer
  lib/
    modules/{module}/     → Repositories and domain logic
    types/                → Domain types, API and navigation contracts
    site.ts               → Shared product identity
    links.ts              → External URLs
    navigation.ts         → Localized app and landing navigation
    catalog/landing.ts    → Features by ID, order and icons
    server/
      api-routes.ts       → CRUD factories for the API
      api-helpers.ts      → API route helpers
      db/                 → Turso client and SQL helpers
    i18n/
      es.ts               → UI strings dictionary (Spanish) + `Locale` type
      en.ts               → UI strings dictionary (English)
      locale.ts           → `LOCALES`, `LocaleCode`, `getLocaleDict(code)`
      LocaleProvider.tsx  → `LocaleContext` + `useLocaleDict()` for React islands
      clerk-localizations.ts → `getClerkLocalization` (locale → `@clerk/localizations`)
      category-labels.ts  → displayCategoryName (system names → display)
      payment-method-labels.ts → displayPaymentMethodName (globals → display)
      form-fields.ts      → Form field helpers (parameterized with `t`)
      filter-fields.ts    → Filter constants (strings parameterized with `t`)
      general-fields.ts   → Button/CTA constants (strings parameterized with `t`)
    dashboard/            → load.ts (SSR) + Dashboard calculations
    ui/                   → HTTP client, theme, sidebar and hooks
  middleware.ts           → Clerk + per-route locale
```

Product identity lives in `src/lib/site.ts`, and external URLs in `src/lib/links.ts`. Translated copy stays in `es.ts` and `en.ts`; OPRP keeps its dictionaries instead of adding a parallel `texts.ts`. `src/lib/navigation.ts` builds menus with localized URLs. The landing joins `landing.features` copy with `src/lib/catalog/landing.ts` by stable ID, without pairing arrays by position.

The full logo lives in `src/assets/logo.svg`: the icon and “Open PRP” in a single SVG with outlined lettering and no font dependencies. `src/components/ui/BrandLogo.astro` reuses it in the landing header and footer, sidebar and login, with the theme's primary color and an accessible name from `SITE_DATA.name`. `src/assets/logo-icon.svg` contains the same standalone icon, and `BaseLayout.astro` imports it directly as the favicon with `?url&no-inline`. In production, its URL includes a content hash so the icon updates when it changes without reusing the previous cached URL. `public/favicon.svg` keeps an identical copy for direct requests to the previous path; `public/favicon.ico` provides the same symbol as a fallback.

Only the landing shows “Support me” in its desktop and mobile navigation. `SupportPopover.astro` uses a native Popover API popup on desktop (Escape, outside click and viewport positioning through `support-popover.ts`). On mobile it uses an expandable `details`/`summary` panel inside the menu, without relying on the floating popup; it closes when the menu closes or a link is selected. Both variants reuse `SupportLinks.astro` to open Buy Me a Coffee and GitHub Sponsors in new tabs, with URLs in `links.ts`, Spanish and English copy and light and dark themes.

Repositories and domain calculations remain in `src/lib/modules/`. API and database utilities live in `src/lib/server/`, while browser requests use `src/lib/ui/api-client.ts`. Types are imported from concrete files using `@/lib/types/`; the `@/types/` alias and `general.ts` barrel have been removed.

### Types

Domain types and contracts live in `src/lib/types/` and are imported from concrete files. `api.ts` defines `ApiResponse`, `PaginatedResponse`, error codes and their parameters; `site.ts` defines navigation and feature IDs. Conventions:

- All IDs are `string` (UUID, `TEXT PRIMARY KEY` in SQL)
- `category_id`, `payment_method_id`, `card_id`, `list_id`, `despensa_item_id` are `string | null` when optional
- `amount`, `total`, `balance` are `number`
- `created_at` is an ISO string
- `CategoryType`: `"global" | "personal"`; `PaymentMethodType`: `"global" | "personal" | "card"`
- No `any`, no `scope`, no `family_id`. Bind args: `(string | number | boolean | null)[]`

### Modules

Each module in `src/lib/modules/{name}/` contains `repository.ts` (CRUD + specific queries) and, optionally, extra logic.

#### Repositories — patterns

- Queries with `db.execute({ sql, args })` and `?` bind params.
- `nextSeq("table")` for `seq`.
- **Categories**. `CategoryRepository` in `src/lib/modules/transactions/categories.ts` looks up visible names. The API rejects duplicates with HTTP 409.
- **Recurring payments**. `upsertMonthly()` stores the month's amount, type, category and payment method. Deleting the template removes unpaid entries for future months. If any monthly entries remain, `archived_at` hides the template from Manage and prevents new monthly entries. Preserved entries remain available in Summary and History.
- **Cards**: creating/updating/deleting a card syncs the associated `PaymentMethod`.
- **Shopping**: `ShoppingRepository` (items) + `ShoppingListRepository` (lists). `complete()` finishes the list and its items; `delete()` removes list + items. The list name is optional (the UI shows local date+time by default).

#### Card Monthly (`calculator.ts`)

`calculateCardDebt(cardId, month)`:

```
Debt = SUM(month transactions)
       + SUM(monthly installment of active plans)
       + SUM(month recurring payments)
       - SUM(applied cashback)
```

The card's month is the **statement closing month**. Transactions and cashback run from the day after the previous cutoff through the selected cutoff, inclusive. Cutoff days 29–31 are clamped to the last day of shorter months without repeating charges between periods.

The Cards summary and history keep the **month debt**, **amount paid** and **unpaid balance** visible after a full or partial payment is recorded. `statement_balance` retains the gross debt and `paid_amount` the recorded payment. The unpaid balance is informational: closing a month with a partial payment leaves its net outstanding balance at zero and records the remainder as a charge for the following month, without counting the debt twice.

In Summary, cards paid on time use the theme's blue `info` color for their border and badge; late payments remain red. History also uses blue for the paid badge. Pending card borders indicate how close the payment deadline is.

Installment plans use the purchase date (`start_date`) to determine the first statement: purchases on or before the cutoff belong to that month; purchases after it belong to the next. From there, one installment is scheduled per statement month, using the same `date.ts` helpers in Installments, Cards and Dashboard. Without a credit card cutoff, plans start in the purchase month. The payment deadline is calculated separately; when the payment day is on or before the cutoff day, it falls in the following month.

For example, a purchase on **December 13, 2025 with 9 installments**, closing and payment days both **7**, has installments from **January through September 2026**: the first closes January 7 and is due February 7; the last closes September 7 and is due October 7. August shows **1/9** installments remaining after that month; September shows **0/9** and includes the final installment in the card; in October the plan disappears from active installments and contributes no card installment. Progress represents the installment schedule, not confirmed payments. Reads calculate it without updating the database; monthly card balances remain snapshots persisted when calculation is requested.

#### Categories

- `UNIQUE(user_id, name)` enforces unique names per user. The seed checks global names explicitly because `user_id` is `NULL`.
- `type: "global"` (preloaded) or `"personal"` (user-created).
- `sections` (JSON) — in which modules the category appears.
- `displayCategoryName()` in `src/lib/i18n/category-labels.ts` separates the stored value (English, lowercase, hyphens) from the visual representation.

### Centralized UI strings (i18n)

- **One dictionary per language** in `src/lib/i18n/`: `es.ts` (defines the `Locale = typeof es` type) and `en.ts` (typed as `Locale`). `locale.ts` exports `LOCALES` (`["es", "en"]`), `LocaleCode` and `getLocaleDict(code)`. **No barrels or `index.ts`**.
- **Always consume with `t`**: in SSR/pages `const t = getLocaleDict(Astro.currentLocale ?? "es")`; in React islands pass `locale` as a prop and resolve with `getLocaleDict(locale)`, or use the `useLocaleDict()` context (the container wraps its tree in `<LocaleProvider locale={locale}>`). Never import `es` directly to read strings.
- **Shared strings**: an internal (unexported) `shared` dictionary with values repeated between sections; each section points to it with its own key (`field.category: shared.category`, `filter.allCategories: shared.allCategories`). Sections stay independent and can diverge by creating a different `shared` key. There are separate keys for singular/plural/title and for canonically different strings.
- **Never hardcode UI strings**: import the helper parameterized with `t` (`general-fields.ts`, `filter-fields.ts`, `form-fields.ts`) or access `t.*`. User data (names, descriptions) never goes into the dictionary.
- Dynamic strings as functions: `t.common.deleteConfirm(label)`, `t.shopping.toBuy(n)`, `t.error.message(msg)`.
- **System name mapping**: `displayCategoryName(cat, t)` (`category-labels.ts`) and `displayPaymentMethodName(pm, t)` (`payment-method-labels.ts`) read from `t.categoryLabels.*` / `t.paymentMethodLabels.*`.
- **Global currency**. The server uses the account preference for new transactions, installments, cashback and recurring payments. Forms omit the currency selector. Edits preserve the original currency without conversion.

### Forms

Helpers in `src/lib/i18n/form-fields.ts` (all parameterized with `t`):

```ts
fieldType(t)              → type select (expense/income)
paymentMethodField(t, pms) → payment methods select
categoryField(t, cats)     → categories select
cardField(t, cards)        → cards select
dateField(t, name?)        → date input
CURRENCY_OPTIONS / TYPE_OPTIONS → options
INPUT_CLASS / COLOR_CLASS → classes
```

- Button/CTA strings live in `general-fields.ts` (`BTN_EDIT(t)`, `BTN_SAVE(t)`, …) and filter strings in `filter-fields.ts` (`FILTER_ALL_MONTHS(t)`, `FILTER_SEARCH_DESC(t)`, `BTN_CLEAR(t)`, …); purely CSS constants (classes) stay static.

- Standard field order: **Date → Type → Description → Amounts → Currency → Payment method/Card → Category → Specific**.
- `required: true` → `NOT NULL` in the SQL schema.
- Decimals: raw string in `onChange`, convert to number in `handleSubmit`.
- Color picker: `w-full`, no reset button.
- Every label/input with `htmlFor`/`id`.

### Filters and URL state

- **The URL is the source of truth.** Tab, filters and search are restored from query params. No params → default values.
- Filter/tab changes don't reload: `history.pushState`/`replaceState` + client fetch.
- Filters at their default value don't add params; picking a specific one does. Active tab is always in `?tab=` (never `#hash`; old hashes are adopted in the client).
- Filters are interoperable (AND).
- `*Filterable` components use `useFilteredData` (`src/lib/ui/useFilteredData.ts`): it handles filters, fetch, URL and error state (`error`, shown as a `role="alert"` banner). The initial filter state is restored from the URL; it excludes `tab` (managed by `TabBar`).
- Each section declares its managed parameters, locale and defaults for `useFilteredData`. The hook removes cleared filters from the URL, preserves unrelated params, hash and navigation state, and omits defaults from the URL. It checks HTTP status and the API envelope, cancels previous requests, ignores stale responses and clears errors after recovery. `searchValue` controls search with a 300 ms debounce; `popstate` restores filters and search. Installments show Active by default; Inactive uses `active_only=inactive` and Both uses `active_only=false`. Status is evaluated against the selected month (or the current one): a plan remains active during its final installment, even with `0/x`, and becomes inactive the following month. With a specific month, Both includes plans started through that month.
- **Transactions and installment administration** use pagination with 50 records per page and the shared `Pagination.tsx` component. The page is stored in `?page=` alongside filters; changing or clearing a filter returns to the first page. Their APIs return `{ data, total, page, pageSize }`. If deletion leaves a page outside the available range, Installments returns to the last valid page, including after an SSR refresh.
- `TabBarWithMonth` dispatches `window.dispatchEvent(new CustomEvent("monthchange", { detail: { month } }))`. `RecurringPaymentsMonthly`, `RecurringPaymentsHistory`, `CreditCardSummary` and `CardsHistory` listen to it to refetch.

#### Month filter

- Account age < 12 months: months from signup to the current one + the next one.
- Account age ≥ 12 months: last 12 months incl. the current one + the next one.
- "Last 12 months" option (`FILTER_ALL_MONTHS(t)`).
- **General summary** → current month by default. **History/records** → "Last 12 months" by default.
- Without `month`, APIs and SSR apply `lastYearWindow(createdAt)` (`src/lib/date.ts`) instead of the whole history. For Installments, the range selects schedules that overlap this window and combines with Active, Inactive or Both; it does not require purchases to be younger than one year. Monthly summaries and card calculations keep filtering by statement-month activity without pagination.

### Components

#### Shared UI (`src/components/ui/`)

| Component | Description |
|---|---|
| `Preferences.astro` | Language link and light/dark switch. Follows the system until a choice is saved in `localStorage`. |
| `Select.tsx` | Type a prefix to find an option. Arrow keys, Home and End move the highlight. Enter or Space confirms and Escape cancels. The dropdown uses a viewport-aware portal and supports `fitWidest`. |
| `MultiSelect.tsx` | Multi-select with checkboxes |
| `ErrorBoundary.tsx` | React error boundary (`role="alert"` with `t.error.message`) |
| `ClerkLocaleBridge.tsx` | Applies the page locale to Clerk components via `updateClerkOptions` |

#### App UI (`src/components/app/ui/`)

| Component | Description |
|---|---|
| `CrudModal.tsx` | Generic CRUD modal (triggered by `data-create="module"` / `data-edit-{module}="id"`) |
| `FormModal.tsx` | Base modal: focus trap, Escape, autofocus, ARIA |
| `ConfirmDelete.tsx` / `DeleteHandler.astro` | Delete confirmation without native `confirm()` |
| `ToggleHandler.astro` | Delegated toggle: updates the section after saving and restores the checkbox on failure |
| `DataTable.astro` | Table with `ariaLabel` prop (`.astro`) |
| `TabBar.tsx` | APG tabs; become a custom Select on mobile |
| `TabBarWithMonth.tsx` | `TabBar` + `MonthSelector` + `monthchange` event |
| `MonthSelector.tsx` | Monthly navigation |
| `FilterSelect.tsx` | Select that navigates to an href with the filter |
| `FilterLinks.astro` | Filter pills with active state |
| `CurrencySelect.tsx` | Saves the account currency through the API |
| `PageHeader.astro` | Title and create button (`createLabel`/`createModule`). Below 420 px it displays “Add” and retains the full action for screen readers. |
| `Sidebar.astro` | Navigation from `getAppNavigation` + Preferences + CurrencySelect + UserButton |

#### CRUD modal implementation

`CrudModal.tsx` composes `CrudField.tsx` to render fields, `useCrudModal.ts` to load and save records, and `crud-form.ts` for defaults, visibility and payloads. Types are centralized in `src/lib/types/crud.ts`; `Field` is a discriminated union requiring options for selects and restricting numeric properties to number fields. SSR field arrays are typed before serialization.

Editing displays loading and errors inside the modal, cancels loads when closing or switching records, and blocks saving until data is received. Numeric values remain strings until submission, are converted with `Number` and validated for finiteness and minimum values. Empty optional numbers are sent as `null`; empty required or invalid numbers show a translated error. Saving and deleting close the modal and update the section without reloading the page, preserving the URL.

#### Updates after saving or deleting

The shared `datachange` event identifies the modified module. `src/lib/ui/data-refresh.ts` coordinates updates to the visible section and its related dependencies. Transactions, cashback and pantry refetch through `useFilteredData` while retaining their interface, filters and search. Pagination is adjusted if deleting a record leaves the current page outside the available range.

Sections with SSR tables or summaries retain Astro: they request the current URL with the `X-Open-PRP-Refresh: content` header. `AppLayout` returns content only, avoiding shell rendering and sidebar queries. The response is private and uncached; `Vary` distinguishes partial HTML from the full document. The client replaces only the `[data-module]` block using [Astro swap utilities](https://docs.astro.build/en/guides/view-transitions/#building-a-custom-swap-function), cleans up removed islands and allows new ones to hydrate. URL, tab, month and scroll are preserved; the sidebar and session remain mounted.

Filter, pagination, and month queries show a spinner with an accessible label. In Cards, Summary and History show the spinner beside the page title and keep the current data visible while loading. During coordinated refreshes, `RefreshStatus.astro` shows it in the bottom-right corner and offers a retry if the visual update fails. Retrying only queries data again. Previous refreshes are cancelled when starting another or navigating away. Task toggles use a single delegated listener and the same update mechanism.

#### Section components (`src/components/app/{module}/`)

- **Dashboard**: `TabBarWithMonth.tsx` for the tabs and shared selector. `DashboardPanels.astro` loads both panels. `CategoryExpensesChart.tsx`, `DailyActivityChart.tsx` and `MonthlyMovementCharts.tsx` render the Recharts charts.
- **Transactions**: `TransactionsFilterable.tsx`.
- **Installments**: `InstallmentsFilterable.tsx` + `InstallmentsSummary.tsx`. The summary uses the same monthly selector as cards and recurring payments, alongside the tabs and visible only in Summary. It defaults to the current month; `summary_month` preserves the selection independently of administration filters. Initial data arrives through SSR and updates without reloading through `/api/installments/summary`, with cancellation and visible errors. After hydration, the summary checks the URL to catch month changes made while loading. It shows installments active during the selected month and remaining payments at its end, without modifying the database.
- **URL months**: `month` and `summary_month` only accept options from `getMonthOptions(12, createdAt)` (available months since registration, limited to the past year, plus next month). Middleware replaces out-of-range values in app URLs with explicit defaults through a 303 redirect, preserving other filters and avoiding loops from query forwarding on Netlify. Direct API requests receive JSON 400. The UI applies the same validation; unavailable months fall back to the default.
- **Cashback**: `CashbackFilterable.tsx`.
- **Pantry**: `PantryFilterable.tsx`.
- **Cards**: `CreditCardSummary.tsx` + `CardsHistory.tsx`.
- **Recurring payments**: `RecurringPaymentsMonthly.tsx` + `RecurringPaymentsHistory.tsx`. In **Manage recurring payments**, you can set an optional day of the month (1–31). Adding a payment to a month stores that day in its monthly entry. Editing the day also updates entries for the current month and future months.
- **Shopping**: `ShoppingList.tsx`.

#### Locale pattern in React islands

Every island (`client:load`) receives `locale` from the SSR page (`<X locale={locale} />`) and resolves its strings with `getLocaleDict(locale)`. Components using `useLocaleDict()` (Select, MultiSelect, MonthSelector) must be wrapped in `<LocaleProvider locale={locale}>` by their container (`TabBar`, `TabBarWithMonth`, `*Filterable`, `CrudModal`, `ConfirmDelete`, `ShoppingList`, etc.). `*Filterable` components also receive the SSR initial data as props.

#### Select vs MultiSelect usage rules

- Month filter → always the custom `Select`.
- Any other filter with an option set → `MultiSelect`.
- Selecting all options → all records (no restriction).

#### Tabs (APG pattern)

`role="tablist"` + `aria-label`; tabs with `role="tab"`, `aria-selected`, `aria-controls`, roving `tabIndex`, ←/→/Home/End navigation; panels with `role="tabpanel"` + `aria-labelledby` + `tabindex="0"`. Implemented in `TabBar.tsx` and duplicated in `ShoppingList.tsx`. On mobile, tabs become a custom Select (same line as the month filter).

### Dashboard

- **Summary** is the default tab. It shares the month selector with **Analytics** (`?tab=analytics`). Changing the month refreshes both panels from an SSR fragment.
- `src/lib/dashboard/load.ts` reads the month's movements directly from repositories. Cards saves open statements through `POST /api/card-monthly/calculate`. Paying through `POST /api/card-monthly/pay` records the remainder in the same currency and uses the next cutoff date adjusted to the month.
- Summary highlights the monthly balance in the same panel as income, expenses, installments, and recurring expenses. It opens with the preferred currency when data is available. Counts for cards, tasks, events, shopping, and recurring payments appear below. Outstanding card balances are totaled by currency. Statements with several currencies display a notice and are excluded from the total. History preserves previous amounts and labels those with an unconfirmed currency.
- The credit card section calculates outstanding balances from statement-period charges and cashback, monthly installments, and recurring expenses marked as paid. It lists cards with balances due in due date order. Paid cards appear at the end with subdued styling and retain their recorded status, amount, and payment date when available. If all cards are paid, the outstanding total is zero and the cards stay visible. The link to Cards opens the selected month.
- Credit expenses and their cashback are assigned to the **statement closing month**, using `cardStatementPeriod`: the previous cutoff is excluded and the current cutoff is included, clamping days 29–31 to shorter months. A purchase after the cutoff affects the following month's balance; the payment due day does not shift that month. Queries cover the selected and previous months to include each card's full period, without adding debt snapshots again. Cards without a cutoff and other payment methods use the calendar month; transaction income also keeps this behavior.
- Transactions filters use calendar months. Installments retain their statement schedule, recurring payments their assigned month, and partial payments the deduction of the remainder carried into the next month.

#### Analytics charts

Open **Dashboard → Analytics** and choose a month. Recharts loads when you open the tab. The month selector updates every chart. Each chart section offers a currency selector when it has amounts in more than one currency and starts with the preferred currency when it has data for it. Amounts are displayed separately without currency conversion. Spanish uses the Mexican format (`es-MX`), with a comma for thousands and a period for decimals, as in `12,345.67 MXN`. English uses `en-US`. Axes use compact amounts, while tooltips show two decimal places and the currency code.

| Chart | What it shows |
| --- | --- |
| **Daily income and expenses** | Two overlapping areas with smooth curves. The axis covers the selected month and extends into the previous month when an included movement has a date there. Labels show the day and month. The tooltip shows both amounts for the day. Days without activity have a value of zero. |
| **Expenses by category** | Stacked bars for transactions, installments and recurring payments, sorted by amount. The chart highlights the name of the largest category and shows each category's total in the tooltip. It groups uncategorized records under “No category.” |
| **Largest expenses** | Pie chart of up to ten slices for expenses with positive amounts. The tooltip and list show the description, category and amount. |
| **Largest income movements** | Pie chart of up to ten slices for income with positive amounts, including cashback when applicable. It shows the same details as the expenses pie. |
| **Expenses by payment method** | Bars ranked by amount. Each credit, debit or voucher card with expenses appears by name. Cash, bank transfer and other methods appear separately. |
| **Income by payment method** | Bars ranked by amount. Cards are grouped as credit, debit or vouchers. Cashback counts toward the associated card type. Other methods appear separately. |

When there are more than ten movements, each pie chart shows the nine largest and a final **Other** slice with the total and count of all remaining movements.

**How amounts are assigned to a month and day**

- Transaction expenses and cashback for a credit card with a statement cutoff belong to the period from the day after the previous cutoff through the current cutoff, inclusive. With a cutoff on the 7th, an October 25 purchase belongs to November and appears on October 25. The daily chart uses the recorded dates for transactions and cashback.
- Each plan contributes its **monthly installment** on the purchase day for that period. If the first installment rolled into the next statement, the chart uses the purchase day in the month before the selected statement. The date moves to the last day of shorter months, or to the start of the statement period if the adjusted date falls before it.
- Active recurring payments, including unpaid ones, count in their assigned month. Recurring credit card expenses with a cutoff appear on that day. Other recurring entries use their scheduled day, clamped to the last day of the month when needed. Marking an entry as paid or received does not change this date. Entries without a cutoff or scheduled day count in the monthly breakdowns.
- Analytics excludes generated card balance carryovers to avoid counting the original purchase twice. Cashback counts as income.

### PWA

`BaseLayout.astro` links to `public/site.webmanifest` and the Apple icon. The browser color follows the theme. The manifest uses `display: browser`. The project does not ship a service worker or offer offline access.

### Accessibility

- The recurring payments summary separates templates, entries, counts and balances by currency. You can switch between currencies when more than one is available. The displayed month identifies the loaded records. If loading fails, retry the query before changing records.
- On mobile, Transactions, Installments, Cashback, Pantry, Cards, Categories, Payment Methods and Recurring Payments tables show labeled records with touch-friendly actions. Forms open at the bottom with the close button always visible.
- Installments shows the month of the displayed data and separate remaining balances by currency. The card debt breakdown opens with a tap or the keyboard. Notes can be expanded without editing them.
- The landing footer groups author profiles, quick links, resources and a prominent link to the repository’s [GNU General Public License v3.0](https://github.com/marcvspt/open-prp/blob/master/LICENSE). The FAQ explains where data is stored.

- On mobile, the landing page and app share a header with a “Menu” button. The panel slides in from the right and supports keyboard navigation through links and preferences. Press Escape, use the close button or tap outside to dismiss it. Switching languages preserves the linked section, route and filters.
- Global `:focus-visible` in `global.css`.
- Decorative icons: `aria-hidden="true"`.
- Navigation, inputs, buttons without visible text: `aria-label`.
- Modals: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, Escape.
- Select/MultiSelect: `role="combobox"`, `aria-activedescendant`, `ariaLabel` prop.
- DataTable: `ariaLabel` prop.
- Labels/inputs linked with `htmlFor`/`id`.

In the app, “View data” opens a table of daily activity, category expenses or amounts by payment method for the selected chart and currency. Pie charts include a list. Both the landing page and app provide a keyboard skip link and respect reduced motion preferences.

On mobile, the month selector uses a short label and keeps full names in the list. Card history displays each record with its field labels. While filters update, tables keep previous results visible and disable their actions.

## Database

Create a development database in Turso and issue a token for it. Put both values in the private development file. Compare the URL with the selected database in Turso before writing.

### Connection (`src/lib/server/db/client.ts`)

```ts
getDb() → @libsql/client/web singleton client
```

### Helpers (`src/lib/server/db/utils.ts`)

- `nextSeq("table")` → `COALESCE(MAX(seq), 0) + 1`
- `scopedFindById`, `scopedDelete`, `insertRow`, `applyUpdate`, `now`, `SqlValue`

### Schema (`db/schemas/`)

The 14 files create missing tables and indexes with `IF NOT EXISTS`. Existing tables keep their structure and data.

| # | File | Tables |
|---|---|---|
| 01 | `01-users.sql` | `users` |
| 02 | `02-cards.sql` | `cards` |
| 03 | `03-categories.sql` | `categories` |
| 04 | `04-installments.sql` | `installments` |
| 05 | `05-transactions.sql` | `transactions` |
| 06 | `06-pantry.sql` | `pantry_items` |
| 07 | `07-notes.sql` | `notes`, `note_tags`, `notes_tags` |
| 08 | `08-events.sql` | `events` |
| 09 | `09-recurring-payments.sql` | `recurring_payments`, `recurring_payment_monthly` |
| 10 | `10-cashback.sql` | `cashback` |
| 11 | `11-shopping.sql` | `shopping_lists`, `shopping_items` |
| 12 | `12-tasks.sql` | `tasks` |
| 13 | `13-payment-methods.sql` | `payment_methods` |
| 14 | `14-card-monthly.sql` | `card_monthly` |

**Production changes**: deliver the migration SQL (`ALTER TABLE`, `CREATE INDEX`) to the user **and** update the corresponding `.sql` file in `db/schemas/` to reflect the final schema.

### Seed (`db/seed.js`)

The owner runs `pnpm run db:seed:dev --dry-run` and, after confirming the target, `pnpm run db:seed:dev`. For production use `pnpm run db:seed:prod --dry-run` and `pnpm run db:seed:prod`. Node requires the target file even for `--help`.

[package.json](package.json) loads `.env.development` and `.env.production` respectively with `node --env-file`. Do not supply file paths on the command line. The seed stops if the process Turso URL or token differs from the file. It requires a remote `libsql://` or `https://` URL without embedded credentials and a nonempty token. A dry run checks these values and local inputs without creating a client, executing SQL or checking permissions. The filename cannot confirm database identity.

Without `--dry-run`, the seed applies each complete file in order 01–14 and then writes the catalog in a batch. Failure stops execution with a nonzero exit code. Earlier schemas may already be applied. Correct the cause before repeating. Only missing global names (`user_id IS NULL` and `type = 'global'`) are added, preserving existing IDs, sequences and personal records. Migrations are separate.

The global Health category (`health`, 🏥) is available in Pantry, Transactions, Events and Installments.

The catalog contains 3 global payment methods (payroll, transfer, cash) and 31 predefined categories in 6 sections (pantry, tasks, transactions, installments, recurring-payments, events). The global Clothing category (`clothing`) is available in Transactions and Installments. Pets (`pets`, 🐾) is available in Pantry, Transactions, Installments and Recurring payments. Seasonings (`seasonings`, 🧂) is available only in Pantry.

Gifts is available in Transactions and Installments. Loan is available in both sections and in Recurring payments. Hygiene is available in Pantry and Transactions. Transactions, Installments and Pantry offer a “No category” filter (`category_id=uncategorized`).

## API and integrations

### REST API

#### Factories (`src/lib/server/api-routes.ts`)

- **`createIdRoutes(repo, { get?, patch?, put?, delete?, notFoundCode?, validateUpdate? })`** → `GET`/`PATCH`/`PUT`/`DELETE` handlers for `/api/*/[id]`. `repo` must expose `findById`/`update`/`delete` (scoped by `userId`). Variants: `{ get: false }` (payment-methods), `{ patch: false }` (pantry), `{ patch: false, notFoundCode: "not-found" }` (recurring-payments).
- **`createIndexRoutes(repo, { buildFilter?, validateCreate?, usePreferredCurrency? })`** → `GET`/`POST` handlers for `/api/*/`. `buildFilter(params, context)` builds the repo filter; `validateCreate(body, userId)` returns `ApiErrorCode | null` directly or through a promise. Without `buildFilter`, the GET calls `findAll(uid)` (payment-methods, recurring-payments, cards).

Usage: `export const { GET, PATCH, PUT, DELETE } = createIdRoutes(new XRepository())`. Astro resolves the handlers by reading `mod[method]`.

All factory handlers are wrapped in `withErrorHandling` and read the body with `readJsonBody` (invalid body → `400 "invalid-body"`), casting `as unknown as U`/`C` to the repo's typed inputs.

#### Custom routes (no factory)

`categories/index.ts` (409 on duplicate names), `pantry/index.ts` (default `category_id`), `recurring-payment-monthly/index.ts` (by month, PATCH/DELETE via query param), `card-monthly/*` (statement calculation, payment and reads), `notes/tags/*`, `pantry/categories/*`, `users/currency.ts`, `users/created-at.ts`, `shopping/toggle.ts`, `tasks/toggle.ts`, `shopping/lists/[id]/complete.ts`, `recurring-payments/[id]/monthly.ts`. Routes use `withErrorHandling`, and routes accepting JSON use `readJsonBody`.

#### Special endpoints

| Route | Action |
|---|---|
| `GET /api/health` | Checks database availability, returns 503 on failure |
| `GET /api/installments/summary?month=YYYY-MM` | Active installments for an available month |
| `GET /api/card-monthly?month=YYYY-MM` | Monthly statements for the signed-in user |
| `GET /api/recurring-payment-monthly/history` | Recurring payment history with an optional month filter |
| `POST /api/card-monthly/calculate` | Calculates debt on an owned credit card and saves the open statement |
| `POST /api/card-monthly/pay` | Records the payment and remaining balance for the next statement in one transaction |
| `GET /api/card-monthly/history` | Card payment history |
| `POST /api/recurring-payments/[id]/monthly` | Monthly snapshot upsert |
| `GET/PATCH/DELETE /api/recurring-payment-monthly` | Snapshots by month (`?month=`) |
| `POST /api/shopping/toggle` | Toggle item check |
| `POST /api/tasks/toggle` | Toggle task completion |
| `GET/POST /api/shopping/lists` | Shopping lists |
| `PATCH/DELETE /api/shopping/lists/[id]` | Rename / delete list |
| `POST /api/shopping/lists/[id]/complete` | Finish list |
| `GET/PUT /api/users/currency` | Currency preference |
| `GET /api/users/created-at` | User signup date |

#### Helpers (`src/lib/server/api-helpers.ts`)

- `jsonResponse(data, status?)` — standard JSON response `{ success, data }`
- `errorResponse(code, status?, params?)` — JSON error `{ success: false, error: ApiErrorCode, params? }`; the client localizes the message
- `requireUserId(context)` — extracts `locals.userId` or returns a 401 `Response`
- `getSearchParams(context)` — typed query params
- `parsePageParams(url)` — `page`/`pageSize` with clamps
- `parseBoolParam(value)` — `?x=true|false` → `boolean | undefined`
- `getDateRange(params, createdAt)` — "Last year" window (see [month filter](#month-filter))
- `withErrorHandling(handler)` — wraps an `APIRoute`; any throw → JSON `500 "internal-error"` with `console.error` (instead of Astro's HTML 500)
- `readJsonBody(context)` — parses the body as an object; `Record<string, unknown> | null` if malformed/array/primitive

### Error handling

- **API**: CRUD handlers use `withErrorHandling` and `readJsonBody` (400 `invalid-body`); card calculations and health use their own JSON catches. Unexpected errors return stable codes without exposing internal exception messages.
- **Client API**: `src/lib/ui/api-client.ts` centralizes all JSON requests. `apiFetch<T>` checks HTTP status and the `{ success, data, error, params? }` envelope; `apiData<T>` returns `data`, and `fetchList<T>` accepts plain or paginated lists. Failures throw `ApiError` with `kind`, `status`, `code` and `params`; `apiErrorMessage(error, t)` resolves `t.error.api[code]` in the active language. Duplicate categories use `category-exists` and `{ name }`, preserving user text. Unknown codes use a localized fallback. Domain fields are not validated at runtime.
- **Cancellation and errors**: reads accept `AbortSignal`, preserve previous data on failure and discard cancelled responses. Histories, recurring payments, cards, shopping and modals display errors with `role="alert"`; currency changes only after the API saves it. Never turn failures into empty lists or automatically retry mutations. The payment and its carryover are saved in one transaction.
- **SSR refresh**: the `fetch` in `src/lib/ui/data-refresh.ts` remains separate because it receives HTML fragments rather than the JSON API envelope.
- **Hooks**: `useFilteredData` returns `error` (string) that `*Filterable` components show as a `role="alert"` banner. Never silence fetch errors.
- **React**: `ErrorBoundary` in `src/components/ui/`.
- **Delete confirmation**: `ConfirmDelete` (no native `confirm()`). Form errors inline with `role="alert"`.

`rate-limiter-flexible` counts authenticated API writes per user, method and route pattern. `RATE_LIMIT_POINTS` and `RATE_LIMIT_DURATION` accept positive integers. Requests over the limit receive HTTP 429 and `Retry-After` in seconds. Reads and automatic card calculations are excluded. Each Netlify instance maintains its own in-memory counter, which resets on restart.

## Security and privacy

Home, login, private navigation and error pages link directly to `#terms`, `#privacy` and `#cookies` at `/es/legal/` and `/en/legal/`. The HTML is prerendered without a session, with `noindex`, no canonical or SEO alternates and no sitemap entry. The legal language switch preserves only those fragments. See the [inventory and date](src/lib/legal.ts) and [evidence and release blockers](docs/legal.md).

The Clerk client starts on login and app pages. The server links identity to a Turso profile holding currency and records. Signing out or deleting the identity does not erase local history. Removing a recurring template preserves records through the current month and all paid records. The browser remembers your chosen theme and Astro restores reading positions. Charts summarize account data.

Before publishing, replace the alias and temporary LinkedIn contact by setting `PRIVACY_CONTACT` in `src/lib/site.ts` to the legal identity, country and a monitored public email. Review `legal.privacy` and `legal.cookies` in both dictionaries against the legal bases, actual retention periods (including logs and backups), regions, transfer safeguards and the separate erasure procedures for Clerk and Turso.

Clerk client telemetry is disabled. Check requests, cookies and storage in a clean browser before and after sign-in, including on the home page. If a deployment adds technologies requiring consent, block them until consent is given and allow refusal and withdrawal.

Private endpoints require a Clerk session (401 without a user). Repositories scope operations by `userId`. Keep secrets on the server and exclude credentials and personal data from screenshots, logs and commits. Git ignores `.env*` except [`.env.example`](.env.example).

<a id="sitemap-and-crawling"></a>

## SEO and crawling

With `SITE_URL` set, Astro uses that origin for `site` and generates the sitemap with `@astrojs/sitemap`. `BaseLayout.astro` links to `/sitemap-index.xml` and `robots.txt` advertises it. Without this variable, both landing pages declare `noindex` and omit canonical links, `hreflang`, Open Graph, Twitter Cards and JSON-LD. The build skips the sitemap and its links.

The landing page includes an Astro-rendered monthly summary with fictional data, features and frequently asked questions. Open Graph and Twitter Cards use `public/social-es.png` and `public/social-en.png` (1200 × 630). JSON-LD describes the website and web application. The manifest and mobile icons are served from `public/`.

With `SITE_URL` set, the sitemap includes the two prerendered landing pages, `/es` and `/en`. Each publishes a localized title, description and Open Graph metadata, its own canonical URL, and `hreflang` links to both versions. The app and sign-in page declare `noindex`. Review the sitemap filter in `astro.config.mjs` when adding public content.

Missing routes display a custom Open PRP page with HTTP 404, `noindex`, and a link back to the home page in the route's language.

`robots.txt` allows crawling with `Allow: /` in both modes. There is currently no RSS feed or `@astrojs/rss` integration.

<a id="tests"></a>

## Verification

Before pushing, run the same commands as GitHub Actions from the repository root.

```sh
pnpm run ci
pnpm run security
```

`test`, `test:site`, `ci` and `security` use `node --env-file=scripts/checks/test.env`. This tracked file defaults to `NODE_ENV=test` and must never contain secrets. Process variables take precedence.

`ci` stops at the first failure. The final build in `dist/` uses a dummy origin and publishable key. Rebuild with your own settings before publishing. Seed tests use temporary dummy files, a mock client and in-memory libSQL.

`security` checks Docker and exits with a nonzero status if any scan fails. Retry one check with `pnpm run security audit`, `pnpm run security bearer` or `pnpm run security trufflehog`. Only audit works without Docker. If the engine is unreachable, start Docker Desktop or Docker Engine and check `docker info`.

Bearer scans a temporary copy of working files, including new files Git does not ignore. TruffleHog scans **commits only**. Run it after committing and before pushing. Locally it starts at the upstream tracking ref if it points to an ancestor distinct from HEAD. GitHub uses the push or pull request base. Without a distinct valid base, it scans all available history.

`node:test` loads `tests/helpers/register-aliases.mjs` to resolve `@/`. `tests/unit/` covers isolated logic and `tests/integration/` checks currency, write limits and persistence in libSQL `:memory:` with fictitious accounts. These tests require no network, credentials or `dist/`.

CI tests two builds, one without `SITE_URL` to verify `noindex` and the absence of domain metadata and the sitemap, and another with a dummy origin. With `SITE_URL` set, after `pnpm run build`, run `pnpm run test:site` (`tests/site/`) to check the language, main heading, skip link, canonical and alternate URLs, and social images of both landing pages in `dist/`. It also checks that `robots.txt` points to the sitemap and that the sitemap lists only those two pages. It also checks anchor targets, unique IDs, structured data, and social image alt text and dimensions.

On every push and pull request, [Site integrity](.github/workflows/ci.yml) installs dependencies with a frozen lockfile, runs the tests, builds with a dummy Clerk publishable key, and checks the generated site. CI skips `pnpm run check` until `astro check` has been validated with TypeScript 7. [Security](.github/workflows/security.yml) runs `pnpm audit --audit-level high`, Bearer, and TruffleHog. Secret scanning skips online verification.

### Pending checks

- [ ] Evaluate moving `@types/react` and `@types/react-dom` from `dependencies` to `devDependencies` together with a lockfile update and installation by the owner.
- [ ] Audit the Spanish and English landing pages with Lighthouse and axe on mobile and desktop. Review contrast, accessible labels, and performance.
- [ ] Sign in with a test account and verify that the Dashboard loads and switches months without errors.
- [ ] Create, view, edit, and delete sample records in the app. Verify that changes persist after a reload and that canceling a modal leaves the data unchanged.
- [ ] Run `pnpm run check` once `astro check` supports TypeScript 7 and review the diagnostics before adding it to CI.

## Deployment

- Build: `pnpm run build` → `dist/`.
- Adapter: `@astrojs/netlify` (serverless functions).
- `@libsql/client/web` compatible with Netlify Functions.
- Recommended production origin (`SITE_URL`) for the current Open PRP domain, `https://oprp.marcvspt.tech`.

Select Node 26 for the Netlify build. Configure build and Functions variables separately in Netlify. Deployment does not run the seed.

## Troubleshooting

- **Missing sitemap or failing site test.** Check the exported `SITE_URL` origin and repeat the build and test in the same shell.
- **Seed rejects configuration.** Check file access for the selected target, URL and token. Repeat with `--dry-run`.
- **App returns 503.** Check server secrets and Turso availability. Retry the read from the app notice.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contributions and [AGENTS.md](AGENTS.md) for agent instructions (both in Spanish).

## License

[GNU General Public License v3.0 only (GPL-3.0-only)](LICENSE)
