# Product Backend API

A Node.js + Express REST API for browsing and searching a large product catalog, backed by PostgreSQL (Neon). Includes a built-in browser UI.

**Live:** https://product-backend-api-keyo.onrender.com

---

## Tech Stack

| Layer    | Technology          |
|----------|---------------------|
| Runtime  | Node.js             |
| Framework| Express 5           |
| Database | PostgreSQL via Neon  |
| Driver   | pg (node-postgres)  |
| Hosting  | Render              |

---

## Project Structure

```
product-backend-api/
├── src/
│   ├── app.js              # Express server, routes, query logic
│   ├── public/
│   │   └── index.html      # Browser UI
│   ├── db/
│   │   ├── schema.sql      # Table + index definitions
│   │   ├── pool.js         # Postgres connection pool
│   │   ├── initDb.js       # Runs schema.sql against the DB
│   │   └── testConnection.js
│   └── scripts/
│       └── seedProducts.js # Seeds 200,000 products
├── .env
└── package.json
```

---

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create `.env`

```env
DATABASE_URL=postgresql://<user>:<password>@<host>/<db>?sslmode=require
PORT=5000
```

### 3. Initialize the database

```bash
node src/db/initDb.js
```

### 4. Seed products (optional — inserts 200,000 products)

```bash
node src/scripts/seedProducts.js
```

### 5. Start the server

```bash
# development (auto-reload)
npm run dev

# production
npm start
```

Visit `http://localhost:5000`

---

## Database Schema

```sql
CREATE TABLE products (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(255)   NOT NULL,
    category   VARCHAR(100)   NOT NULL,
    price      NUMERIC(10,2)  NOT NULL,
    created_at TIMESTAMP      NOT NULL,
    updated_at TIMESTAMP      NOT NULL
);
```

### Indexes

```sql
-- Used for cursor pagination (default sort)
CREATE INDEX idx_products_created_id
ON products(created_at DESC, id DESC);

-- Used when filtering by category + paginating
CREATE INDEX idx_products_category_created_id
ON products(category, created_at DESC, id DESC);
```

---

## API

### `GET /products`

Returns a paginated list of products sorted by newest first.

#### Query Parameters

| Parameter  | Type   | Description                                                  |
|------------|--------|--------------------------------------------------------------|
| `limit`    | number | Products per page. Default: `20`                             |
| `category` | string | Filter by category (exact match)                             |
| `search`   | string | Filter by product name (case-insensitive partial match)      |
| `cursor`   | string | Cursor from previous response for next page                  |
| `snapshot` | string | ISO timestamp to freeze result set (prevents duplicates)     |

#### Example Requests

```
GET /products
GET /products?limit=20
GET /products?category=Electronics
GET /products?search=phone
GET /products?cursor=2024-01-15T10:00:00.000Z|150
GET /products?snapshot=2024-01-15T10:00:00.000Z
GET /products?category=Electronics&search=phone&limit=10
```

#### Response

```json
{
  "products": [
    {
      "id": 199999,
      "name": "Product 199999",
      "category": "Electronics",
      "price": "1299.99",
      "created_at": "2024-06-01T10:00:00.000Z",
      "updated_at": "2024-06-01T10:00:00.000Z"
    }
  ],
  "nextCursor": "2024-06-01T10:00:00.000Z|199998",
  "hasMore": true
}
```

| Field        | Description                                          |
|--------------|------------------------------------------------------|
| `products`   | Array of product objects for the current page        |
| `nextCursor` | Pass this as `cursor` to fetch the next page. `null` if no more pages |
| `hasMore`    | `true` if more pages exist                           |

---

## Cursor Pagination

Pagination is cursor-based using `(created_at, id)` as a compound cursor. This is more efficient than `OFFSET` on large datasets because it uses the index directly.

**How it works:**

1. First request — no cursor, returns first page + `nextCursor`
2. Next page — pass `nextCursor` as `cursor` param
3. Repeat until `hasMore` is `false`

**Cursor format:** `<ISO timestamp>|<id>`
```
2024-06-01T10:00:00.000Z|199998
```

**SQL generated:**
```sql
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 21
```

---

## Snapshot Isolation

When a user starts browsing, the frontend captures the current timestamp as `snapshot` and sends it with every request:

```
WHERE created_at <= <snapshot>
```

This freezes the result set to products that existed at the time browsing started. Any products added or updated after that point are excluded, so the user will never:
- See the same product twice across pages
- Miss a product between pages

The snapshot resets when the user clicks **Reset** or changes filters.

---

## Browser UI

The built-in UI is served at `/` from `src/public/index.html`.

**Features:**
- Product card grid — name, category badge, price, date
- Search by product name (300ms debounce)
- Filter by category
- Cursor-based pagination with Prev / Next and page counter
- Snapshot isolation — consistent browsing even when new products are added
- Prefetch cache — next page is fetched in background for instant navigation
- Reset button — clears all filters and refreshes the snapshot

---

## Deployment (Render)

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service → connect your repo
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add environment variable: `DATABASE_URL=<your neon connection string>`
6. Deploy

---

## Environment Variables

| Variable       | Description                        |
|----------------|------------------------------------|
| `DATABASE_URL` | PostgreSQL connection string       |
| `PORT`         | Port to run the server (default 5000) |
