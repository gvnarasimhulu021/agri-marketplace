# AgriMarket

Agriculture products marketplace: **Spring Boot 3.4 + Java 21** backend, **React + Vite + Tailwind** frontend (Step 3).
Cash-on-delivery commerce across three roles: Admin, Farmer, Buyer.

**Current status: Step 3 complete** — schema, security, JWT authentication, products,
cart, cash-on-delivery checkout, order state machine, admin operations, demo seed,
and the React buyer/farmer/admin app.
Full specification: [PRD.md](PRD.md).

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| JDK | 21 | `JAVA_HOME` must point to a JDK (not just a JRE). |
| Maven | — | Not required. Use the committed wrapper (`mvnw` / `mvnw.cmd`). |
| Node.js | 20 LTS+ | Required for the frontend (`npm`). |

This machine has a JDK 21 bundled with Eclipse. Set it for the current shell:

```powershell
$env:JAVA_HOME = "C:\Users\venka\Downloads\eclipse-jee-2025-12-R-win32-x86_64\eclipse\plugins\org.eclipse.justj.openjdk.hotspot.jre.full.win32.x86_64_21.0.9.v20251105-0741\jre"
```

## Run the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

First start will download Maven + dependencies and create the local database.
The app listens on **http://localhost:8080**.

Useful URLs (dev profile only):

| URL | What |
|-----|------|
| `http://localhost:8080/swagger-ui.html` | OpenAPI / Swagger UI |
| `http://localhost:8080/h2-console` | H2 console — JDBC URL `jdbc:h2:file:./data/agrimarket`, user `sa`, empty password |
| `http://localhost:8080/api/auth/me` | Should return `401` when anonymous |

Stop with `Ctrl+C`. The database survives restarts in `backend/data/agrimarket.mv.db`.

## Run the frontend

Keep the backend running, then in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The React app opens on **http://localhost:5173**. Vite proxies `/api` and
`/uploads` to `http://localhost:8080`, so the browser talks to one origin and no
CORS setup is needed locally.

Production build:

```powershell
npm run build
npm run preview
```

`npm run build` runs `tsc --noEmit` first, then Vite. This machine's Application
Control policy blocks Rollup's native `.node` binary, so `package.json` maps
`rollup` to the portable `@rollup/wasm-node` package. The build is slightly slower
but output is identical. Remove that devDependency on machines that allow native
Rollup binaries.

### Frontend routes

| Area | Routes |
|------|--------|
| Public | `/`, `/products/:id`, `/login`, `/register` |
| Buyer | `/cart`, `/checkout`, `/orders`, `/orders/:id` |
| Farmer | `/farmer`, `/farmer/products`, `/farmer/products/new`, `/farmer/products/:id/edit`, `/farmer/orders`, `/farmer/orders/:id` |
| Admin | `/admin`, `/admin/users`, `/admin/products`, `/admin/orders`, `/admin/orders/:id` |
| Errors | `/403`, any unknown path renders the 404 page |

The navbar and all guarded routes are role-aware. Sign in with the buyer, farmer
and admin demo accounts to walk the full flow: add produce to the cart, place a
cash-on-delivery order, advance it from the farmer dashboard, and watch the buyer
page refresh. Payment is collected in cash when the order arrives.

## Demo accounts (seeded once, dev profile)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@agrimarket.local` | `Admin@123` |
| Farmer | `ravi@farm.local` | `Farmer@123` |
| Farmer | `meena@farm.local` | `Farmer@123` |
| Farmer | `gurpreet@farm.local` | `Farmer@123` |
| Buyer | `buyer@demo.local` | `Buyer@123` |
| Buyer | `priya@demo.local` | `Buyer@123` |

These credentials are intentionally not displayed in the application UI. They
exist only in the dev-profile seed for local testing and in this document.

The same seed adds 16 products across three farms and two demo orders (one
`PENDING`, one `DELIVERED` with full history). Seed orders are snapshots and do
not change product stock.

## Try the API

Open [docs/api.http](docs/api.http) in VS Code (REST Client) or IntelliJ and run the requests in order.
Or use `curl`:

```powershell
curl.exe -s -X POST http://localhost:8080/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@agrimarket.local\",\"password\":\"Admin@123\"}"
```

Copy the returned `token` and call:

```powershell
curl.exe -s http://localhost:8080/api/admin/dashboard -H "Authorization: Bearer <token>"
```

## Tests

```powershell
cd backend
.\mvnw.cmd test
```

Step 1 covers 13 tests: registration, login, validation, JWT authentication,
role denial, blocked/pending account enforcement, admin access.
Step 2 adds 5 marketplace tests (18 total): catalog search/filter/facets and
cross-owner access, checkout split across farmers with stock decrement and the
full COD status walk, illegal transitions and cancel-restock, admin moderation
with immediate block enforcement, and cart caps and checkout validation.

Frontend checks:

```powershell
cd frontend
npm run typecheck
npm run build
```

The React app was also smoke-tested against the live backend: catalog filters,
login for all three roles, add-to-cart, cash-on-delivery checkout split per farmer,
the full `PENDING → CONFIRMED → OUT_FOR_DELIVERY → DELIVERED` walk, buyer live
order view, farmer product create, admin dashboard/users/products/orders, and the
403/404 pages.

## What the API does

| Area | Endpoints |
|------|-----------|
| Public catalog | `GET /api/products` (search, category, location, price, farmer, sort, paging), `GET /api/products/{id}`, `/categories`, `/locations` |
| Farmer products | `GET/POST /api/farmer/products`, `GET/PUT/DELETE /api/farmer/products/{id}`, `PATCH .../stock`, `POST .../image` |
| Farmer orders | `GET /api/farmer/dashboard`, `GET /api/farmer/orders`, `GET /api/farmer/orders/{id}`, `PATCH .../status` |
| Buyer cart | `GET /api/cart`, `POST /api/cart/items`, `PATCH/DELETE /api/cart/items/{id}`, `DELETE /api/cart` |
| Buyer orders | `POST /api/orders/checkout` (cash on delivery), `GET /api/orders`, `GET /api/orders/{id}`, `PATCH /api/orders/{id}/cancel` |
| Admin | `GET /api/admin/dashboard`, users list/detail/status/edit/block, product moderation, order monitoring/override |

Rules enforced server-side: one order per farmer per checkout (shared
`checkoutGroupId`), cash on delivery for every order, ₹49 delivery fee waived at
₹500+, price/title snapshots on order items,
`PENDING → CONFIRMED → OUT_FOR_DELIVERY → DELIVERED` state machine, restock on
cancellation, optimistic stock decrement with retry (`409 STOCK_CONFLICT`), and
only `ACTIVE` products from `ACTIVE` farmers in the public catalog. A COD order is
marked paid when the farmer advances it to `DELIVERED`. Uploaded images are
limited to PNG/JPEG/WebP, 2 MB, validated by content type and magic bytes, and
served from `/uploads/<file>`.

## Configuration

- `application.properties` — shared defaults.
- `application-dev.properties` — H2 file DB, seed, Swagger, H2 console.
- `application-prod.properties` — everything from environment variables:
  `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `AGRIMARKET_JWT_SECRET`,
  `APP_CORS_ORIGINS`, `UPLOAD_DIR`, `SPRING_PROFILES_ACTIVE=prod`.

**Cloud switch is properties-only**: point `DATABASE_URL` at PostgreSQL and set
`SPRING_PROFILES_ACTIVE=prod`. The PostgreSQL driver already ships in the jar and the
same Flyway migrations run in both environments.

### Reset the local database

Stop the app, then delete `backend/data/`. The next start re-creates the schema and seed.

## Project layout

```
backend/
  src/main/java/com/agrimarket/
    config/      security, typed properties, seeding, web/OpenAPI config
    controller/  HTTP layer only
    dto/         request/response records (no entities leave the API)
    entity/      JPA entities
    enums/       roles, statuses, categories, units
    exception/   ApiException hierarchy + RFC 7807 handler
    mapper/      entity -> DTO
    repository/  Spring Data JPA
    security/    JWT filter/service, principal, 401/403 JSON writers
    service/     business logic, transactions
  src/main/resources/db/migration/   Flyway SQL (single source of truth)
frontend/
  src/
    api/         fetch client + one module per backend area
    components/  layout, guards, order/product widgets, UI kit
    features/    auth, catalog, cart, buyer, farmer, admin, error pages
    hooks/       cart + debounce helpers
    lib/         constants, formatting, Zod schemas
    types/       API contracts (kept in sync with backend DTOs)
    App.tsx      providers + role-aware router
docs/api.http  request collection
```
"# agri-marketplace" 
