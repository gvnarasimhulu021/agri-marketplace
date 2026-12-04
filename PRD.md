# PRD — AgriMarket: Agriculture Products Marketplace

**Document version:** 1.1
**Status:** Implemented — Step 3 with cash-on-delivery checkout
**Author:** Senior Java Full-Stack Architect
**Last updated:** 2026-12-03

---

## 1. Overview

AgriMarket is a three-role marketplace that connects **Farmers (sellers)** with **Buyers (consumers)** under the supervision of a **Top Admin / Manager**.

The application must:

1. Run **locally today** with zero external infrastructure (no PostgreSQL/MySQL install, no Docker requirement).
2. Keep database access behind JPA so moving to a managed cloud database later is a **properties-only change**.
3. Follow a clean **Controller → Service → Repository** backend architecture and a **feature-folder** React frontend.

Core commercial rule: **cash on delivery (COD).** Payment is collected by the farmer when the order is delivered; there is no advance or online payment step.

### 1.1 Goals

| # | Goal | Success measure |
|---|------|-----------------|
| G1 | End-to-end purchase works locally | Buyer can register → add to cart → checkout (cash on delivery) → farmer updates status → buyer sees DELIVERED |
| G2 | Role isolation is real, not cosmetic | A buyer calling a farmer endpoint gets `403`; a farmer cannot read another farmer's orders |
| G3 | Admin has platform-wide visibility | Dashboard counters + user/product/order moderation all functional |
| G4 | Hosting migration is low-risk | Switching to PostgreSQL touches only `application-prod.properties` + env vars |
| G5 | Clean layering | No JPA entity leaked from controllers; no repository calls from controllers |

### 1.2 Non-goals (v1)

- Online card/UPI checkout, complex invoicing, GST/tax engine and automated payout/KYC are out of scope.
- Real-time chat or push notifications (polling is acceptable).
- Multi-currency, multi-language.
- Multi-warehouse inventory, variants (size/grade) per product.
- Rider/delivery-partner role and route optimisation.
- Email/SMS delivery (verification links are out of scope; dev-mode logging only).

---

## 2. Personas

### 2.1 Admin / Manager
Platform operator. Needs a single pane of glass: counts, user approvals, product moderation, and the state of every order. Has no cart and cannot buy.

### 2.2 Farmer (Seller)
Smallholder or co-operative seller. Publishes produce with price, stock, harvest location. Fulfils orders physically and advances status as the delivery progresses. Low technical literacy → UI must be form-driven and explicit.

### 2.3 Buyer (Consumer)
Searches produce by category and location, builds a cart, pays cash on delivery, and tracks delivery status. Expects a marketplace-style browsing experience.

---

## 3. Scope Summary

| Area | Farmer | Buyer | Admin |
|------|--------|-------|-------|
| Auth / registration | ✅ | ✅ | Seeded only |
| Product CRUD | ✅ own products | 👁 browse/search | ✅ view + moderate |
| Cart | — | ✅ | — |
| Checkout | — | ✅ Cash on delivery | — |
| Order status updates | ✅ own orders (`PENDING→DELIVERED`) | ✅ cancel while `PENDING` | 👁 monitor (override available) |
| User management | 👁 own profile | 👁 own profile | ✅ view / approve / block |
| Dashboard metrics | own counts | — | ✅ platform-wide |

---

## 4. Technical Stack & Decisions

| Layer | Choice | Notes |
|-------|--------|-------|
| Language | **Java 21 (LTS)** | Records for DTOs, sealed-free simple enums, virtual-thread friendly. |
| Framework | **Spring Boot 3.4.x** | Spring Web, Validation, Data JPA, Security. |
| Auth | **Spring Security + JWT (HS256)** | `jjwt` 0.12.x. Stateless. |
| DB (local) | **H2 file-based** | `jdbc:h2:file:./data/agrimarket;MODE=PostgreSQL`. Survives restarts, zero install. In-memory only for tests. (`AUTO_SERVER` is intentionally omitted: H2 2.3 rejects it together with `DB_CLOSE_ON_EXIT=FALSE`, and a single process does not need it.) |
| DB (alt local) | SQLite | Optional profile; requires `hibernate-community-dialects`. H2 is the default because it needs no extra dependency. |
| DB (prod) | PostgreSQL or MySQL | Driver + datasource properties only. |
| Migrations | **Flyway** | `V1__init.sql`, `V2__seed_reference.sql`. JPA runs with `ddl-auto=validate`. Prevents entity/schema drift and is the same mechanism in prod. |
| Mapping | Manual DTO mappers (no MapStruct) | Fewer moving parts for a learning codebase. |
| API docs | springdoc-openapi (`/swagger-ui.html`) | Dev profile only. |
| Frontend | **React 18 + Vite** | TypeScript. |
| Styling | **Tailwind CSS v4** (`@tailwindcss/vite`) | No `tailwind.config.js` required by default; theme via `@theme` in `index.css`. |
| Routing | React Router v6/7 | Route guards per role. |
| Server state | **TanStack Query v5** | Caching, invalidation after mutations, loading/error states. |
| Client state | React Context (`AuthContext`, `CartContext` badge count) | Keep global state minimal. |
| Forms | React Hook Form + Zod | Mirrors backend validation rules. |
| Icons | lucide-react | Lightweight. |
| Build tool | Maven Wrapper (`mvnw`) | No global Maven install needed. |

### 4.1 Environment check (performed in this workspace, 2026-12-03)

| Tool | Status |
|------|--------|
| JDK 21 | ✅ Present but **not on PATH** — Temurin `21.0.9+10-LTS` bundled at `C:\Users\venka\Downloads\eclipse-jee-2025-12-R-win32-x86_64\eclipse\plugins\org.eclipse.justj.openjdk.hotspot.jre.full.win32.x86_64_21.0.9.v20251105-0741\jre` (includes `javac`). |
| Maven | ❌ Not installed — not required, we commit the **Maven Wrapper**. |
| Node.js / npm | ❌ Not installed — **must be installed before Step 3**. |
| Git | ✅ `C:\Program Files\Git`. |

**Before Step 1:** set `JAVA_HOME` to the Temurin 21 path above (or install a standalone JDK 21 and set `JAVA_HOME` + PATH). `.\mvnw` will then bootstrap Maven automatically.
**Before Step 3:** install **Node.js 20 LTS+** (bundles npm).

> Verification: `java -version`, `node -v`, `npm -v`, then `.\mvnw -v` inside `/backend`.

---

## 5. Local Runtime Topology

```
┌────────────────────────────┐        ┌──────────────────────────────┐
│  Vite dev server :5173     │  /api  │  Spring Boot :8080           │
│  React + Tailwind          │ ─────► │  Security → Controller →     │
│  (proxy /api → :8080)      │        │  Service → Repository        │
└────────────────────────────┘        └──────────────┬───────────────┘
                                                     │ JDBC
                                      ┌──────────────▼───────────────┐
                                      │ H2 file DB  ./backend/data/  │
                                      │ agrimarket.mv.db             │
                                      └──────────────────────────────┘
                                      ┌──────────────────────────────┐
                                      │ Local uploads ./backend/     │
                                      │ uploads/**  → /uploads/**    │
                                      └──────────────────────────────┘
```

CORS: allow `http://localhost:5173` only (configurable via `app.cors.allowed-origins`).
Vite proxy is preferred so the browser sees a single origin in dev; CORS config exists as a safety net.

---

## 6. Repository Layout

```
/                          # repo root
├─ PRD.md
├─ README.md
├─ .gitignore
├─ backend/
│  ├─ mvnw / mvnw.cmd / .mvn/
│  ├─ pom.xml
│  └─ src/
│     ├─ main/
│     │  ├─ java/com/agrimarket/...
│     │  └─ resources/
│     │     ├─ application.properties           # shared defaults
│     │     ├─ application-dev.properties       # H2 + seed + swagger
│     │     ├─ application-prod.properties      # env-driven Postgres/MySQL
│     │     └─ db/migration/
│     │        ├─ V1__init.sql
│     │        └─ V2__seed_demo_data.sql
│     └─ test/java/com/agrimarket/...
├─ frontend/
│  ├─ package.json
│  ├─ vite.config.ts
│  ├─ index.html
│  └─ src/...
└─ docs/
   ├─ api.http            # IntelliJ/VS Code REST client collection
   └─ screenshots/
```

`/backend` and `/frontend` are independent deployables. No shared npm/java module. The API contract in §9 is the only coupling.

---

## 7. Backend Package Structure

Base package: `com.agrimarket`

```
com.agrimarket
├─ AgriMarketApplication.java
├─ config/
│  ├─ SecurityConfig.java              # filter chain, CORS, password encoder, auth manager
│  ├─ OpenApiConfig.java               # dev only
│  ├─ WebConfig.java                   # static /uploads/** handler, Jackson config
│  ├─ JpaAuditingConfig.java           # @EnableJpaAuditing
│  ├─ DataInitializer.java             # idempotent demo seed (dev profile only)
│  └─ AppProperties.java               # @ConfigurationProperties("app")
├─ controller/
│  ├─ AuthController.java
│  ├─ PublicProductController.java
│  ├─ FarmerProductController.java
│  ├─ FarmerOrderController.java
│  ├─ FarmerDashboardController.java
│  ├─ CartController.java
│  ├─ BuyerOrderController.java
│  ├─ AdminDashboardController.java
│  ├─ AdminUserController.java
│  ├─ AdminProductController.java
│  ├─ AdminOrderController.java
│  └─ FileController.java              # optional image upload
├─ dto/
│  ├─ auth/       RegisterRequest, LoginRequest, AuthResponse, UserSummary
│  ├─ product/    ProductRequest, ProductResponse, ProductCardResponse, ProductFilter
│  ├─ cart/       AddCartItemRequest, UpdateCartItemRequest, CartResponse, CartItemResponse
│  ├─ order/      CheckoutRequest, OrderResponse, OrderItemResponse, UpdateOrderStatusRequest, StatusHistoryResponse
│  └─ admin/      DashboardResponse, AdminUserResponse, UserStatusRequest, PageResponse<T>
├─ entity/
│  ├─ BaseEntity.java                  # id, createdAt, updatedAt, version
│  ├─ User.java
│  ├─ Product.java
│  ├─ CartItem.java
│  ├─ Order.java
│  ├─ OrderItem.java
│  └─ OrderStatusHistory.java
├─ enums/
│  ├─ Role.java                        # ADMIN, FARMER, BUYER
│  ├─ AccountStatus.java               # PENDING, ACTIVE, BLOCKED
│  ├─ ProductCategory.java             # VEGETABLES, FRUITS, GRAINS, SEEDS, PULSES, DAIRY, OTHER
│  ├─ ProductUnit.java                 # KG, QUINTAL, DOZEN, PIECE, LITRE, BUNCH
│  ├─ ProductStatus.java               # ACTIVE, OUT_OF_STOCK, BLOCKED
│  └─ OrderStatus.java                 # PENDING, CONFIRMED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, REJECTED
├─ exception/
│  ├─ ApiException.java                # abstract: status + code
│  ├─ BadRequestException.java
│  ├─ ResourceNotFoundException.java
│  ├─ ForbiddenOperationException.java
│  ├─ ConflictException.java           # duplicate email, duplicate cart row, stock conflict
│  ├─ InvalidStatusTransitionException.java
│  └─ GlobalExceptionHandler.java      # RFC 7807 ProblemDetail
├─ mapper/
│  ├─ UserMapper.java
│  ├─ ProductMapper.java
│  ├─ OrderMapper.java
│  └─ CartMapper.java
├─ repository/
│  ├─ UserRepository.java
│  ├─ ProductRepository.java
│  ├─ CartItemRepository.java
│  ├─ OrderRepository.java
│  ├─ OrderItemRepository.java
│  └─ OrderStatusHistoryRepository.java
├─ security/
│  ├─ JwtService.java                  # issue / parse / validate
│  ├─ JwtAuthenticationFilter.java     # OncePerRequestFilter
│  ├─ CustomUserDetailsService.java
│  ├─ UserPrincipal.java               # id, email, role, status
│  ├─ SecurityUtils.java               # currentUserId(), requireSelf()
│  └─ RestAuthenticationEntryPoint.java
│  └─ RestAccessDeniedHandler.java
└─ service/
   ├─ AuthService.java
   ├─ ProductService.java              # public browse + farmer CRUD
   ├─ CartService.java
   ├─ OrderService.java                # checkout, list, status machine
   ├─ AdminService.java                # dashboard aggregates, moderation
   └─ FileStorageService.java          # optional, local filesystem
```

**Layering rules**

- Controllers: HTTP concerns only (bind, validate, `@PreAuthorize`, return DTOs + status codes). No `Repository`.
- Services: transactions, business rules, ownership checks, entity→DTO mapping.
- Repositories: Spring Data JPA interfaces + `@Query` where derived queries are unreadable.
- DTOs never reference entities; entities are never returned by controllers.
- `@Transactional(readOnly = true)` by default on read methods; write methods declare `@Transactional`.

---

## 8. Domain Model

### 8.1 ERD

```mermaid
erDiagram
    USER ||--o{ PRODUCT : "sells"
    USER ||--o{ CART_ITEM : "owns"
    USER ||--o{ ORDER : "places (buyer)"
    USER ||--o{ ORDER : "fulfils (farmer)"
    PRODUCT ||--o{ CART_ITEM : "referenced by"
    PRODUCT ||--o{ ORDER_ITEM : "snapshot of"
    ORDER ||--|{ ORDER_ITEM : "contains"
    ORDER ||--o{ ORDER_STATUS_HISTORY : "audit trail"

    USER {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar phone
        varchar role
        varchar status
        varchar farm_name
        varchar farm_address
        varchar city
        varchar state
        timestamp created_at
    }
    PRODUCT {
        bigint id PK
        bigint farmer_id FK
        varchar title
        varchar description
        varchar category
        numeric price_per_unit
        varchar unit
        int stock_quantity
        varchar harvest_location
        varchar image_url
        varchar status
    }
    CART_ITEM {
        bigint id PK
        bigint buyer_id FK
        bigint product_id FK
        int quantity
    }
    ORDER {
        bigint id PK
        varchar order_number UK
        bigint buyer_id FK
        bigint farmer_id FK
        varchar status
        numeric subtotal
        numeric delivery_fee
        numeric total_amount
        varchar delivery_address
        varchar delivery_phone
        varchar payment_method
        varchar payment_status
        varchar payment_reference
        timestamp placed_at
        timestamp delivered_at
    }
    ORDER_ITEM {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        varchar product_title
        numeric unit_price
        varchar unit
        int quantity
        numeric line_total
    }
    ORDER_STATUS_HISTORY {
        bigint id PK
        bigint order_id FK
        varchar from_status
        varchar to_status
        bigint changed_by FK
        varchar note
        timestamp created_at
    }
```

### 8.2 `User`

| Field | Type | Constraints |
|-------|------|-------------|
| id | Long | PK, identity |
| name | String(100) | not null |
| email | String(160) | not null, **unique**, lower-cased, `@Email` |
| passwordHash | String(100) | not null, BCrypt |
| phone | String(15) | `^[6-9]\d{9}$` (India) or E.164; nullable for users, mandatory on checkout DTO |
| role | `Role` | not null, `@Enumerated(STRING)` |
| status | `AccountStatus` | not null, default `PENDING` for farmers if approval flag on, else `ACTIVE` |
| farmName | String(120) | farmer only, nullable |
| farmAddress | String(255) | farmer only, nullable |
| city / state | String(80) | used for buyer defaults & farmer display |
| createdAt / updatedAt | Instant | `@CreatedDate` / `@LastModifiedDate` |
| version | Long | `@Version` (optimistic lock) |

Design note: one `users` table with role + nullable farmer fields, rather than a `FarmerProfile` join. It keeps auth, admin listing, and login trivial. If farmer-specific fields grow past ~8 columns, split into `farmer_profiles` with a 1:1 relation (documented as a future migration).

Admin is **not** publicly registrable — only seeded/provisioned.

### 8.3 `Product`

| Field | Type | Constraints |
|-------|------|-------------|
| id | Long | PK |
| farmer | `User` | `@ManyToOne(fetch=LAZY, optional=false)`, FK `farmer_id` |
| title | String(140) | not null, 3–140 chars |
| description | String(2000) | nullable |
| category | `ProductCategory` | not null, indexed |
| pricePerUnit | BigDecimal(10,2) | not null, `> 0` |
| unit | `ProductUnit` | not null, default `KG` |
| stockQuantity | int | not null, `>= 0` |
| harvestLocation | String(120) | not null, indexed (filter target) |
| imageUrl | String(500) | nullable; either external URL or `/uploads/...` |
| status | `ProductStatus` | not null; auto-set `OUT_OF_STOCK` at 0 stock, `BLOCKED` by admin |
| version | Long | optimistic lock for stock decrements |

Indexes: `(category)`, `(harvest_location)`, `(farmer_id)`, `(status, category)`.

### 8.4 `CartItem`

| Field | Type | Constraints |
|-------|------|-------------|
| id | Long | PK |
| buyer | `User` | FK `buyer_id` |
| product | `Product` | FK `product_id` |
| quantity | int | `>= 1` |

Unique constraint `(buyer_id, product_id)` — adding the same product again increments quantity instead of duplicating. Cart is server-side so it survives refresh and device change. Cart items are deleted at successful checkout.

### 8.5 `Order`

| Field | Type | Constraints |
|-------|------|-------------|
| id | Long | PK |
| orderNumber | String(24) | unique, `AGM-YYYYMMDD-XXXX` |
| buyer | `User` | FK `buyer_id`, indexed |
| farmer | `User` | FK `farmer_id`, indexed |
| status | `OrderStatus` | not null, default `PENDING` |
| paymentMethod | String | always `COD` |
| paymentStatus | PaymentStatus | `PENDING` until delivered, then `PAID` |
| deliveredAt | Instant | set when the order reaches `DELIVERED` |
| subtotal | BigDecimal(12,2) | sum of line totals |
| deliveryFee | BigDecimal(12,2) | config-driven, default ₹49, free ≥ ₹500 |
| totalAmount | BigDecimal(12,2) | subtotal + deliveryFee |
| deliveryAddress | String(500) | not null, snapshot at checkout |
| deliveryPhone | String(15) | not null, snapshot at checkout |
| deliveryNotes | String(300) | optional |
| placedAt | Instant | set at creation |
| updatedAt | Instant | auto |
| version | Long | optimistic lock |

**Key decision — one order per farmer.** If a cart contains products from three farmers, checkout creates **three orders sharing one checkout group id** (`checkoutGroupId`, UUID). Rationale: each farmer independently confirms and advances status; a single mixed-farmer order cannot have one coherent status. The buyer UI groups them under one "checkout" visually but each has its own status timeline.

### 8.6 `OrderItem`

| Field | Type | Constraints |
|-------|------|-------------|
| id | Long | PK |
| order | `Order` | FK `order_id`, `@OneToMany` cascade ALL |
| product | `Product` | FK `product_id` (kept for link-back; may be blocked later) |
| productTitle | String(140) | **snapshot** |
| unitPrice | BigDecimal(10,2) | **snapshot** |
| unit | `ProductUnit` | snapshot |
| quantity | int | `>= 1` |
| lineTotal | BigDecimal(12,2) | unitPrice × quantity |

Snapshots are mandatory: a farmer editing price after an order must not rewrite history.

### 8.7 `OrderStatusHistory`

Append-only audit trail powering the buyer's "live delivery status" timeline and the admin order view.

| Field | Type | Constraints |
|-------|------|-------------|
| id | Long | PK |
| order | `Order` | FK |
| fromStatus | `OrderStatus` | nullable for creation row |
| toStatus | `OrderStatus` | not null |
| changedBy | `User` | FK, nullable (system) |
| note | String(300) | optional |
| createdAt | Instant | not null |

### 8.8 Status state machine

```
                 ┌────────────► CANCELLED (buyer, only from PENDING; farmer/admin any pre-delivery)
                 │
PENDING ──► CONFIRMED ──► OUT_FOR_DELIVERY ──► DELIVERED   (terminal)
   │             │
   └────────────►REJECTED (farmer/admin, from PENDING or CONFIRMED; restores stock)
```

Rules enforced in `OrderService`:

- Only forward transitions as drawn are legal; anything else → `422 InvalidStatusTransition`.
- `DELIVERED`, `CANCELLED`, `REJECTED` are terminal.
- Buyer may only `CANCELLED` from `PENDING` and only on their own order.
- Farmer may `CONFIRMED`, `REJECTED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED` on their own orders.
- Admin may perform any legal transition on any order (documented override, recorded in history with `changedBy = admin`).
- `CANCELLED` / `REJECTED` restock the products (bounded by `@Version` retry).
- Stock is decremented **at checkout**, not at delivery. This reserves inventory and prevents overselling.
- Product `status` becomes `OUT_OF_STOCK` when stock hits 0 and back to `ACTIVE` when restocked (unless `BLOCKED`).

---

## 9. REST API Specification

**Base URL:** `/api`
**Auth header:** `Authorization: Bearer <jwt>`
**Content type:** `application/json; charset=utf-8`
**Dates:** ISO-8601 UTC (`2026-12-03T10:15:30Z`)
**Money:** JSON string/number with 2 decimals — frontend formats as `₹1,250.00`
**Pagination envelope:**

```json
{ "content": [], "page": 0, "size": 12, "totalElements": 47, "totalPages": 4, "last": false }
```

**Error envelope (RFC 7807 `ProblemDetail`):**

```json
{
  "type": "https://agrimarket.local/errors/validation",
  "title": "Validation failed",
  "status": 400,
  "detail": "One or more fields are invalid",
  "instance": "/api/auth/register",
  "code": "VALIDATION_ERROR",
  "errors": { "email": "must be a well-formed email address" },
  "timestamp": "2026-12-03T10:15:30Z"
}
```

### 9.1 Auth (public)

| Method | Path | Body | Response | Notes |
|--------|------|------|----------|-------|
| POST | `/auth/register` | `{name,email,password,phone,role:"FARMER"\|"BUYER",farmName?,farmAddress?,city?,state?}` | `201 AuthResponse` | `ADMIN` rejected. Email unique → `409`. Farmer may be `PENDING` if flag on. |
| POST | `/auth/login` | `{email,password}` | `200 AuthResponse` | `401` on bad creds, `403 ACCOUNT_BLOCKED` / `403 ACCOUNT_PENDING`. |
| GET | `/auth/me` | — | `200 UserSummary` | Any authenticated role. |

`AuthResponse`:

```json
{ "token": "eyJ...", "tokenType": "Bearer", "expiresIn": 86400,
  "user": { "id": 7, "name": "Ravi", "email": "ravi@farm.in", "role": "FARMER", "status": "ACTIVE" } }
```

### 9.2 Public catalog

| Method | Path | Query params | Response |
|--------|------|--------------|----------|
| GET | `/products` | `q, category, location, minPrice, maxPrice, farmerId, sort=price_asc\|price_desc\|newest\|title, page=0, size=12` | `Page<ProductCardResponse>` |
| GET | `/products/{id}` | — | `ProductResponse` |
| GET | `/products/categories` | — | `[{value,label,count}]` |
| GET | `/products/locations` | — | `[{value,label,count}]` (distinct harvest locations of ACTIVE products) |
| GET | `/products/{id}/reviews` | — | `501 Not Implemented` in v1 (reserved) |

Only `ACTIVE` products of `ACTIVE` farmers are listed publicly. `q` matches title/description/harvestLocation case-insensitively.

### 9.3 Farmer — products (role `FARMER`)

| Method | Path | Body | Response |
|--------|------|------|----------|
| GET | `/farmer/products` | `q, category, status, page, size` | `Page<ProductResponse>` (own only) |
| POST | `/farmer/products` | `ProductRequest` | `201 ProductResponse` |
| GET | `/farmer/products/{id}` | — | `ProductResponse` (owner check) |
| PUT | `/farmer/products/{id}` | `ProductRequest` | `200 ProductResponse` |
| PATCH | `/farmer/products/{id}/stock` | `{stockQuantity}` | `200 ProductResponse` |
| DELETE | `/farmer/products/{id}` | — | `204` soft-delete (status `BLOCKED` + `deleted=true`) if referenced by any order; hard delete otherwise |
| POST | `/farmer/products/{id}/image` | `multipart/form-data file` | `200 {imageUrl}` |

`ProductRequest`:

```json
{ "title": "Organic Tomatoes", "description": "Farm-fresh, no pesticides",
  "category": "VEGETABLES", "pricePerUnit": 32.50, "unit": "KG",
  "stockQuantity": 120, "harvestLocation": "Nashik, Maharashtra",
  "imageUrl": "https://..." }
```

Validation: title 3–140; price `>0` and `<=1,000,000`; stock `0..100000`; imageUrl must be `http(s)://` or start with `/uploads/`.

### 9.4 Farmer — orders (role `FARMER`)

| Method | Path | Body | Response |
|--------|------|------|----------|
| GET | `/farmer/orders` | `status, q, from, to, page, size` | `Page<OrderResponse>` (own orders) |
| GET | `/farmer/orders/{id}` | — | `OrderResponse` with history |
| PATCH | `/farmer/orders/{id}/status` | `{status, note?}` | `200 OrderResponse` |
| GET | `/farmer/dashboard` | — | `{activeProducts,totalOrders,pendingOrders,deliveredOrders,revenueDelivered}` |

### 9.5 Buyer — cart & orders (role `BUYER`)

| Method | Path | Body | Response |
|--------|------|------|----------|
| GET | `/cart` | — | `CartResponse {items[], itemCount, subtotal}` |
| POST | `/cart/items` | `{productId, quantity}` | `200 CartResponse` (upsert; caps at stock) |
| PATCH | `/cart/items/{itemId}` | `{quantity}` | `200 CartResponse` |
| DELETE | `/cart/items/{itemId}` | — | `200 CartResponse` |
| DELETE | `/cart` | — | `204` |
| POST | `/orders/checkout` | `CheckoutRequest` | `201 {orders:[OrderResponse], checkoutGroupId}` |
| GET | `/orders` | `status, page, size` | `Page<OrderResponse>` (own) |
| GET | `/orders/{id}` | — | `OrderResponse` (owner check) |
| PATCH | `/orders/{id}/cancel` | `{reason?}` | `200 OrderResponse` (only from `PENDING`) |

`CheckoutRequest`:

```json
{ "deliveryAddress": "12, MG Road, Pune 411001", "deliveryPhone": "9876543210",
  "deliveryNotes": "Call before arriving" }
```

Checkout contract:

1. Cart must be non-empty.
2. Re-validate every line against current price and stock inside one transaction.
3. Group items by farmer → create one `Order` per farmer, all sharing `checkoutGroupId`.
4. Decrement stock with optimistic locking; on conflict retry up to 2×, then `409 STOCK_CONFLICT` with the offending product.
5. Append `null → PENDING` history rows.
6. Clear cart.
7. Delivery fee applied per order (flat ₹49, free if that order's subtotal ≥ ₹500). Configurable.

### 9.6 Admin (role `ADMIN`)

| Method | Path | Body / Query | Response |
|--------|------|--------------|----------|
| GET | `/admin/dashboard` | — | `DashboardResponse` |
| GET | `/admin/users` | `role, status, q, page, size` | `Page<AdminUserResponse>` |
| GET | `/admin/users/{id}` | — | `AdminUserResponse` + counts |
| PATCH | `/admin/users/{id}/status` | `{status:"ACTIVE"\|"BLOCKED", reason?}` | `200 AdminUserResponse` |
| PATCH | `/admin/users/{id}` | `{name?, phone?, farmName?, city?}` | `200 AdminUserResponse` |
| DELETE | `/admin/users/{id}` | — | `204` (block, never hard-delete; orders must survive) |
| GET | `/admin/products` | `q, category, farmerId, status, page, size` | `Page<ProductResponse>` |
| PATCH | `/admin/products/{id}/status` | `{status:"ACTIVE"\|"BLOCKED"}` | `200 ProductResponse` |
| GET | `/admin/orders` | `status, farmerId, buyerId, from, to, page, size` | `Page<OrderResponse>` |
| GET | `/admin/orders/{id}` | — | `OrderResponse` + history |
| PATCH | `/admin/orders/{id}/status` | `{status, note?}` | `200 OrderResponse` (override) |

`DashboardResponse`:

```json
{ "totalUsers": 42, "totalFarmers": 11, "totalBuyers": 30, "totalAdmins": 1,
  "totalProducts": 86, "activeProducts": 71, "blockedProducts": 4, "outOfStockProducts": 11,
  "totalOrders": 128, "codOrders": 128,
  "ordersByStatus": {"PENDING":12,"CONFIRMED":9,"OUT_FOR_DELIVERY":5,"DELIVERED":88,"CANCELLED":10,"REJECTED":4},
  "revenueDelivered": 154320.50,
  "recentOrders": [ /* 5 latest OrderResponse summaries */ ],
  "recentUsers": [ /* 5 latest users */ ] }
```

Every counter is a single aggregate query in `AdminService` (no N+1, no loading collections).

### 9.7 Files

| Method | Path | Notes |
|--------|------|-------|
| GET | `/uploads/{filename}` | Static, public read. Content-type sniffed, `..` rejected. |
| POST | `/farmer/products/{id}/image` | Max 2 MB, `image/png\|jpeg\|webp`, randomized filename. |

### 9.8 HTTP status conventions

| Status | When |
|--------|------|
| 200 / 201 / 204 | Success |
| 400 | Validation / malformed body / bad enum |
| 401 | Missing, expired, or invalid token |
| 403 | Authenticated but wrong role, blocked account, or non-owner |
| 404 | Resource missing (also used for cross-owner access to avoid ID probing, in farmer product/order reads) |
| 409 | Duplicate email, stock conflict, duplicate resource |
| 422 | Illegal status transition |
| 500 | Unexpected — generic message, details logged only |

---

## 10. Security Rules

### 10.1 Authentication flow

1. `POST /auth/register` → BCrypt(10) hash → user saved → **token issued immediately** (no email verification in v1).
2. `POST /auth/login` → `AuthenticationManager` → `UserPrincipal` → `JwtService.issue()`.
3. Token claims: `sub` = user id, `email`, `role`, `status`, `iat`, `exp` (24 h). Secret from `app.jwt.secret` (≥ 32 bytes; env var in prod). **No refresh token in v1** — re-login on expiry; documented as a follow-up.
4. Every request: `JwtAuthenticationFilter` parses the token, loads the user (or trusts claims + verifies status from DB for block immediacy), sets `SecurityContext`.
5. Blocked users are rejected on the **next request** even with a valid token (status re-checked per request). This is deliberate: blocking must be effective immediately.

### 10.2 Authorization matrix

| Path pattern | Public | BUYER | FARMER | ADMIN |
|--------------|:------:|:-----:|:------:|:-----:|
| `POST /api/auth/register`, `/login` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/auth/me` | — | ✅ | ✅ | ✅ |
| `GET /api/products/**` | ✅ | ✅ | ✅ | ✅ |
| `/api/uploads/**` | ✅ | ✅ | ✅ | ✅ |
| `/api/cart/**` | — | ✅ | — | — |
| `POST /api/orders/checkout`, `GET /api/orders/**`, `PATCH /api/orders/{id}/cancel` | — | ✅ | — | — |
| `/api/farmer/products/**`, `/api/farmer/orders/**`, `/api/farmer/dashboard` | — | — | ✅ | — |
| `/api/admin/**` | — | — | — | ✅ |
| `/api/**` (anything else) | — | — | — | — |
| `/swagger-ui/**`, `/v3/api-docs/**` | dev only | dev | dev | dev |
| `/h2-console/**` | dev only, same-origin, `frameOptions` disabled | dev | dev | dev |

### 10.3 Ownership rules (service layer, not just URL matching)

| Resource | Rule |
|----------|------|
| Farmer product read/update/delete | `product.farmer.id == principal.id` else `404` |
| Farmer order read/status | `order.farmer.id == principal.id` else `404` |
| Buyer order read/cancel | `order.buyer.id == principal.id` else `404` |
| Cart item mutation | `item.buyer.id == principal.id` else `404` |
| Admin endpoints | role gate only; no ownership filter |
| Self-block | Admin cannot block/delete their own account → `409 SELF_ACTION_FORBIDDEN` |
| Public product visibility | Only `ACTIVE` product + `ACTIVE` farmer; blocked/out-of-stock hidden from buyers but still visible to owner/admin |

### 10.4 Transport & hardening

- Stateless session (`SessionCreationPolicy.STATELESS`), CSRF disabled (token-based API), CORS locked to configured origins.
- All endpoints HTTPS-only in prod (reverse proxy / platform TLS); `Strict-Transport-Security` at proxy.
- Passwords: BCrypt strength 10, never logged, never returned. `passwordHash` excluded from all DTOs.
- JWT secret and DB credentials strictly from environment in prod; startup fails if secret is the dev default.
- Rate limiting: not in v1; documented follow-up (login brute-force).
- Request size limits: 2 MB multipart, 256 KB JSON.
- SQL injection: impossible via JPA parameter binding; no string-concatenated JPQL.
- XSS: React escapes by default; `imageUrl` scheme-validated (blocks `javascript:`).
- IDOR: ownership checks return `404`, not `403`, to avoid existence leaks.
- Actuator: only `health` exposed, admin-only or internal in prod.

---

## 11. Frontend Specification

### 11.1 Structure

```
frontend/src/
├─ main.tsx
├─ App.tsx                          # Router + providers
├─ index.css                        # @import "tailwindcss"; @theme tokens
├─ api/
│  ├─ client.ts                     # fetch wrapper: baseURL, bearer, 401 handler, ProblemDetail parse
│  ├─ auth.api.ts
│  ├─ products.api.ts
│  ├─ cart.api.ts
│  ├─ orders.api.ts
│  └─ admin.api.ts
├─ components/
│  ├─ ui/          Button, Input, Select, Textarea, Badge, Modal, Spinner, EmptyState, Pagination, Toast
│  ├─ layout/      Navbar, Footer, DashboardShell, Sidebar
│  ├─ product/     ProductCard, ProductGrid, ProductFilters, CategoryPills, StockBadge
│  ├─ cart/        CartDrawer, CartLine, CartSummary
│  ├─ order/       OrderCard, OrderStatusBadge, StatusTimeline, StatusStepper
│  └─ guards/      ProtectedRoute, RoleRoute
├─ features/
│  ├─ auth/        LoginPage, RegisterPage, AuthContext
│  ├─ catalog/     CatalogPage, ProductDetailPage, useProductFilters
│  ├─ cart/        CartPage, CheckoutPage
│  ├─ buyer/       MyOrdersPage, OrderDetailPage
│  ├─ farmer/      FarmerDashboardPage, FarmerProductsPage, ProductFormPage, FarmerOrdersPage
│  └─ admin/       AdminDashboardPage, AdminUsersPage, AdminProductsPage, AdminOrdersPage
├─ hooks/          useDebounce, useAuth, useCart, usePagination
├─ lib/            format.ts (currency/date), validation.ts (zod schemas), constants.ts
└─ types/          user.ts, product.ts, cart.ts, order.ts, api.ts
```

Feature folders own their pages; shared primitives live in `components/ui`. No cross-feature imports except through `api/`, `types/`, `lib/`, `components/`.

### 11.2 Routes

| Route | Access | Screen |
|-------|--------|--------|
| `/` | Public | Catalog: hero, search, category pills, location filter, price sort, grid, pagination |
| `/products/:id` | Public | Detail: image, price/unit, stock, harvest location, farmer card, qty stepper, "Add to cart" (buyers only) |
| `/login` | Public | Email + password |
| `/register` | Public | Tabs: Buyer / Farmer; farmer adds farm fields |
| `/cart` | BUYER | Lines, qty edit, remove, subtotal, "Proceed to checkout" |
| `/checkout` | BUYER | Address, phone, notes, cash-on-delivery summary, place order |
| `/orders` | BUYER | History list with status badges + filter |
| `/orders/:id` | BUYER | Status stepper, timeline, items, totals, cancel (if PENDING) |
| `/farmer` | FARMER | Cards: active products, pending orders, delivered, revenue |
| `/farmer/products` | FARMER | Table + search + add button |
| `/farmer/products/new`, `/farmer/products/:id/edit` | FARMER | Shared product form with image URL or upload |
| `/farmer/orders` | FARMER | Table; row action "Advance status" with confirm modal |
| `/farmer/orders/:id` | FARMER | Detail + status controls |
| `/admin` | ADMIN | KPI cards, orders-by-status chart/bars, recent orders & users |
| `/admin/users` | ADMIN | Table with role/status filters, approve/block action |
| `/admin/products` | ADMIN | Table with block/unblock |
| `/admin/orders` | ADMIN | Table with status filter + override |
| `/403`, `*` | Public | Forbidden / Not found |

### 11.3 UX rules

- **Role-aware navbar:** guest → Browse, Login, Register; buyer → Browse, Cart (badge), My Orders, avatar menu; farmer → Dashboard, Products, Orders; admin → Dashboard, Users, Products, Orders.
- **Status colours:** PENDING amber, CONFIRMED blue, OUT_FOR_DELIVERY indigo, DELIVERED green, CANCELLED grey, REJECTED red.
- **Buyer status view:** stepper `Placed → Confirmed → Out for delivery → Delivered`, with timestamps from history. Cancelled/rejected renders as a terminal banner with reason.
- **Farmer status update:** only the next legal action is offered plus cancel/reject where allowed — the UI cannot generate an illegal transition.
- **Empty and error states** on every list; optimistic UI only for cart quantity, server is source of truth.
- **Accessibility:** semantic landmarks, labelled inputs, visible focus rings, ≥ 4.5:1 contrast, keyboard-operable modals, `aria-live` for toasts.
- **Responsive:** mobile-first; catalog 1/2/3/4 columns; dashboards collapse sidebar into a sheet.
- **Numbers:** `Intl.NumberFormat('en-IN', {style:'currency', currency:'INR'})`; quantities shown with unit.
- **Token handling:** `localStorage` for v1 (documented XSS trade-off); on `401` → clear session, redirect to `/login?next=...`.
- **TanStack Query keys:** `['products', filters]`, `['product', id]`, `['cart']`, `['orders', filters]`, `['farmer','orders']`, `['admin','dashboard']`; mutations invalidate the narrowest affected keys.

---

## 12. Configuration & Cloud Readiness

`application.properties` (shared):

```properties
spring.application.name=agrimarket
spring.profiles.default=dev
server.port=8080
spring.jpa.open-in-view=false
spring.jpa.properties.hibernate.jdbc.time_zone=UTC
app.jwt.expiration-minutes=1440
app.cors.allowed-origins=http://localhost:5173
app.marketplace.delivery-fee=49.00
app.marketplace.free-delivery-threshold=500.00
app.marketplace.farmer-requires-approval=false
app.upload.dir=./uploads
spring.servlet.multipart.max-file-size=2MB
```

`application-dev.properties` (local, zero setup):

```properties
spring.datasource.url=jdbc:h2:file:./data/agrimarket;MODE=PostgreSQL;DB_CLOSE_ON_EXIT=FALSE
spring.datasource.username=sa
spring.datasource.password=
spring.datasource.driver-class-name=org.h2.Driver
spring.jpa.hibernate.ddl-auto=validate
spring.flyway.enabled=true
spring.h2.console.enabled=true
spring.h2.console.path=/h2-console
app.jwt.secret=${AGRIMARKET_JWT_SECRET:dev-only-secret-change-me-please-32bytes-minimum}
springdoc.api-docs.enabled=true
```

`application-prod.properties` (hosting — properties only):

```properties
spring.datasource.url=${DATABASE_URL}
spring.datasource.username=${DATABASE_USERNAME}
spring.datasource.password=${DATABASE_PASSWORD}
spring.datasource.driver-class-name=${DATABASE_DRIVER:org.postgresql.Driver}
spring.jpa.hibernate.ddl-auto=validate
spring.flyway.enabled=true
spring.h2.console.enabled=false
springdoc.api-docs.enabled=false
app.jwt.secret=${AGRIMARKET_JWT_SECRET}
app.cors.allowed-origins=${APP_CORS_ORIGINS}
app.upload.dir=${UPLOAD_DIR:/var/data/uploads}
```

Switching to PostgreSQL: add the `postgresql` dependency (kept `runtime` in `pom.xml` from day one), set env vars, done. Same for MySQL with driver + `jdbc:mysql://` URL. Flyway migrations are written in ANSI-ish SQL with `MODE=PostgreSQL` compatibility so they run on H2 dev and Postgres prod.

Cloud packaging: multi-stage `Dockerfile` (Temurin 21 JRE, non-root user, `-XX:MaxRAMPercentage=75`), `frontend` built to static assets served by a static host or by Spring's `static/` folder in a single-container deployment. Both documented in README during Step 3.

---

## 13. Seed Data (dev profile)

`DataInitializer` is idempotent (runs only if `userRepository.count() == 0`) and creates:

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| ADMIN | `admin@agrimarket.local` | `Admin@123` | Cannot self-block |
| FARMER | `ravi@farm.local` | `Farmer@123` | Nashik, Maharashtra — vegetables |
| FARMER | `meena@farm.local` | `Farmer@123` | Ratnagiri, Maharashtra — fruits |
| FARMER | `gurpreet@farm.local` | `Farmer@123` | Ludhiana, Punjab — grains/seeds |
| BUYER | `buyer@demo.local` | `Buyer@123` | Pune |
| BUYER | `priya@demo.local` | `Buyer@123` | Mumbai |

~15 products across all categories with realistic prices, stock (including one at 0), and placeholder images. Two demo orders (one `PENDING`, one `DELIVERED`) with history rows so every dashboard and timeline has content on first boot.

Credentials are printed to the console once at startup in the dev profile.

---

## 14. 3-Step Build Plan

Each step is independently demoable and leaves the app runnable. No step leaves `main` broken.

---

### Step 1 — Backend foundation: schema, security, auth (≈ Day 1–2)

**Goal:** A running Spring Boot API where a user can register, log in, and call `/auth/me` with real role data; the schema is migration-managed.

**Deliverables**
1. `/backend` Maven project: Java 21, Spring Boot 3.4, Web, Validation, Data JPA, Security, H2, Flyway, jjwt, Lombok-free (explicit getters/setters or records for DTOs), springdoc (dev).
2. `application*.properties` exactly as §12; H2 file DB created on first run.
3. `BaseEntity`, `User`, all enums, `UserRepository`.
4. `V1__init.sql` for `users` (+ all remaining tables created in Step 2's `V2`, or create the full schema now — **decision: create the full schema in Step 1** so `ddl-auto=validate` never surprises us later).
5. Security: `SecurityConfig`, `JwtService`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, `UserPrincipal`, entry point/access-denied handlers returning ProblemDetail JSON.
6. `AuthController` + `AuthService` + DTOs; BCrypt; duplicate-email `409`; blocked/pending login `403`.
7. `GlobalExceptionHandler` with the error envelope from §9.
8. `DataInitializer` seeding admin + demo users.
9. `docs/api.http` with the three auth calls.

**Verification**
- `.\mvnw spring-boot:run` → app on `:8080`, `data/agrimarket.mv.db` created.
- Register buyer → `201` + token; register with same email → `409`; login wrong password → `401`.
- `GET /api/auth/me` with token → correct role; without token → `401` JSON.
- `GET /api/admin/dashboard` as buyer → `403` (stub controller proves the gate).
- Restart app → user still exists (file DB), Flyway reports schema up to date.

**Definition of done:** All 9 verification points pass; no entity returned from any controller; secrets not hardcoded outside dev defaults.

---

### Step 2 — Marketplace domain APIs (≈ Day 3–5)

**Goal:** Complete, tested business surface: products, cart, cash-on-delivery checkout, order state machine, and admin operations. Frontend-agnostic, verified via `api.http`/Swagger.

**Deliverables**
1. `Product`, `CartItem`, `Order`, `OrderItem`, `OrderStatusHistory` entities + repositories (with aggregate queries for dashboard, distinct categories/locations).
2. `ProductService` + public `PublicProductController` (search/filter/sort/pagination) and `FarmerProductController` (CRUD, stock patch, optional image upload via `FileStorageService` + static handler).
3. `CartService` + `CartController` (upsert semantics, stock caps, unique constraint).
4. `OrderService`: checkout grouping by farmer, price/stock re-validation, optimistic stock decrement with retry, order number generation, history rows, delivery-fee rules, cancel/restock, state machine enforcement, farmer status transitions.
5. `AdminService` + admin controllers: dashboard aggregates, user list/approve/block, product moderation, order monitoring/override.
6. Seed products + two demo orders with history.
7. Integration tests (MockMvc + H2 in-memory): auth happy path, role denial, cross-farmer access returns 404, checkout splits by farmer and decrements stock, illegal transition → 422, cancel restocks, block takes effect on next request.
8. Error cases mapped to the §9.8 codes.

**Verification (scripted in `docs/api.http`)**
- Farmer creates 3 products; public list shows them; filter by category + location returns correct subsets; search by `q` works.
- Buyer adds 2 products from 2 farmers → cart `itemCount=2`; re-add same product increments qty.
- Checkout → **2 orders** sharing a `checkoutGroupId`, stock decremented, cart empty, totals correct with delivery fee.
- Farmer A sees only their order; farmer B's ID request → `404`.
- Status walk `PENDING→CONFIRMED→OUT_FOR_DELIVERY→DELIVERED` succeeds; `PENDING→DELIVERED` → `422`.
- Buyer cancel on `PENDING` → `CANCELLED` and stock restored.
- Admin blocks a buyer → that buyer's very next request → `403`.
- `GET /api/admin/dashboard` counters match the seeded + created data.
- `.\mvnw test` green.

**Definition of done:** Every endpoint in §9 exists, is authorized, validated, documented in Swagger, and covered by at least one integration test or scripted request.

---

### Step 3 — React frontend + integration + local run docs (≈ Day 6–9)

**Goal:** A polished, fully clickable three-role app running side-by-side with the backend, with a README a stranger can follow.

**Deliverables**
1. `/frontend` Vite + TS + Tailwind v4 + Router + TanStack Query; `vite.config.ts` proxy `/api` and `/uploads` → `:8080`.
2. `api/client.ts` (bearer injection, ProblemDetail → typed error, 401 redirect), typed API modules mirroring §9.
3. `AuthContext` (persist token + user, hydrate on load, logout), `RoleRoute` guards, role-aware navbar.
4. Buyer flow: catalog with search/category/location/price/sort/pagination, detail page, cart, cash-on-delivery checkout with address form (Zod validation mirroring backend), order history, order detail with status stepper + timeline + cancel.
5. Farmer flow: dashboard cards, product table, create/edit form (image URL + optional upload, client validation), stock quick-edit, incoming orders table with only-legal "advance status" actions + confirm modal.
6. Admin flow: KPI dashboard with orders-by-status bars and recent activity, users table with role/status filters and approve/block confirm, products moderation, and orders table with filter + override.
7. Shared UI kit, toasts, loading skeletons, empty states, 403/404 pages, responsive layout.
8. README: prerequisites, `backend` and `frontend` start commands, seeded credentials, how to switch DB, troubleshooting (port in use, DB reset by deleting `data/`, CORS).
9. Optional: root `Dockerfile` + `docker-compose.yml` (app + Postgres) proving the properties-only migration.

**Verification (manual E2E, the acceptance script)**
1. Fresh clone → start backend → start frontend → catalog shows seeded products.
2. Register a new buyer → browse → filter by `VEGETABLES` + `Nashik` → add 2 items → checkout with address/phone → see 2 grouped orders.
3. Log in as that farmer → dashboard counts update → advance order to CONFIRMED → OUT_FOR_DELIVERY.
4. Buyer refreshes order detail → sees live timeline at OUT_FOR_DELIVERY; advance to DELIVERED → buyer sees DELIVERED with timestamps.
5. Farmer edits price → existing order still shows original unit price (snapshot verified).
6. Farmer sets stock to 0 → product shows OUT_OF_STOCK and cannot be added to cart.
7. Log in as admin → dashboard totals match reality → block the new buyer → buyer's next action returns to `/login` with "account blocked".
8. Hard refresh on any deep link (`/farmer/orders/5`) works (Vite SPA fallback).
9. Mobile viewport 390 px: navbar, catalog, cart, dashboards usable.
10. `npm run build` + backend `package` both succeed.

**Definition of done:** The 10-point script passes on a clean machine with only JDK 21 and Node installed; no console errors; no hardcoded API URLs; README accurate.

---

## 15. Acceptance Criteria (v1)

| ID | Criterion |
|----|-----------|
| AC-1 | App runs locally with only JDK 21 + Node; no external DB/broker/Docker required. |
| AC-2 | Three roles with distinct login landings and route protection; blocked/pending accounts cannot authenticate or continue. |
| AC-3 | Farmer can full-CRUD own products; cannot touch others' (404). |
| AC-4 | Buyer can search/filter by category and location, cart, and checkout with cash on delivery plus address + phone validation. |
| AC-5 | Checkout creates one order per farmer, decrements stock atomically, and never oversells. |
| AC-6 | Order status follows the state machine only; illegal transitions rejected; every change audited with actor + timestamp. |
| AC-7 | Buyer sees live status + timeline; farmer sees only their orders. |
| AC-8 | Admin dashboard shows total users, farmers, buyers, products, COD order count, and status breakdown. |
| AC-9 | Admin can approve/block users and block/unblock products; effects are immediate. |
| AC-10 | Switching datasource to PostgreSQL requires only properties/env changes plus the shipped driver dependency. |
| AC-11 | No entity leaks from controllers; validation errors return field-level ProblemDetail; passwords/JWT never logged. |
| AC-12 | Seeded demo data makes every screen non-empty on first run. |

---

## 16. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Overselling under concurrent checkout | Wrong stock, angry farmers | `@Version` + transaction + retry; 409 with offending product; integration test with parallel threads |
| Mixed-farmer cart confusion | Unclear status | One order per farmer + shared `checkoutGroupId`, grouped UI |
| Price changes after order | Disputes | Immutable `OrderItem` snapshots; UI labels "price at time of order" |
| JWT in localStorage | XSS token theft | Strict React escaping, validated image URLs, CSP header at proxy; httpOnly-cookie upgrade documented |
| No refresh token | Re-login after 24 h | Acceptable v1; documented follow-up |
| H2 vs PostgreSQL SQL drift | Prod migration failure | Flyway from day 1, `ddl-auto=validate`, H2 `MODE=PostgreSQL`, CI job against Postgres in Step 3 |
| Local image uploads not durable on cloud | Lost images | `FileStorageService` interface so S3/Cloudinary adapter is a drop-in later |
| Farmer approval friction | Slow local demo | Flag defaults to `false` locally, `true` in prod |

## 17. Future Enhancements (post-v1)

Reviews & ratings · managed image storage (S3) · refresh tokens + httpOnly cookies · email/SMS OTP · delivery-partner role · order chat · coupons · multi-language (Marathi/Hindi) · Elasticsearch search · analytics exports.

---

## 18. Open Decisions (defaults chosen, confirm if you want otherwise)

1. **Local DB:** H2 file mode (chosen) vs SQLite. H2 wins on zero extra dependencies and PostgreSQL compatibility.
2. **Cart storage:** server-side (chosen, survives devices) vs localStorage.
3. **Order granularity:** one order per farmer (chosen) vs one order with mixed farmers.
4. **Farmer approval:** off by default locally, on in prod (chosen).
5. **Delivery fee:** flat ₹49, free ≥ ₹500, configurable (chosen).
6. **JWT lifetime:** 24 h, no refresh token in v1 (chosen).
7. **Token storage:** localStorage in v1 (chosen, with documented upgrade path).
8. **Currency/locale:** INR, `en-IN` formatting (chosen).

**Next action:** approve this PRD (or adjust §18), then I will execute **Step 1** of the build plan.
