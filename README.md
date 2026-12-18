# Moda Store - Full Stack Clothing E-commerce

Production-ready clothing e-commerce app with React (Vite), PHP MVC API, and MySQL.

## Pages
- Home
- Products (search below header, filter drawer with Save/Cancel)
- Categories
- Product Details
- Cart
- Checkout
- Login/Register

## API Endpoints
- GET `/api/products` — filters: `search`, `min_price`, `max_price`, `category_id`, `subcategory`, `sort`
- GET `/api/products/suggest?q=` — bilingual search suggestions (products only)
- GET `/api/products/{id}`
- GET `/api/categories`
- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/auth/me`
- POST `/api/auth/logout`
- GET `/api/cart`
- POST `/api/cart`

## Database
- New installs: import `backend/database/schema.sql` then `backend/database/seed.sql`.
- Existing databases created from an older schema: run `backend/database/migration_bilingual_products.sql` once, then re-seed or update rows to fill `name_ar` and `description_ar`.

Products store **English + Arabic** (`name`, `name_ar`, `description`, `description_ar`) for catalog and search. The rest of the storefront UI is English.

## Backend autoload
- `backend/vendor/autoload.php` provides PSR-4 loading for the `App\` namespace when Composer is not installed.
- `backend/composer.json` is included if you prefer `composer dump-autoload` for IDE tooling.

## Setup
1. Import SQL (see Database above).
2. Configure backend env vars from `backend/.env.example`.
3. Set frontend `.env` from `frontend/.env.example` (`VITE_API_BASE_URL` must match your API origin for sessions/CORS).
4. Run frontend:
   - `cd frontend`
   - `npm install`
   - `npm run dev`

## Production Notes
- Frontend build: `npm run build`
- Backend document root: `backend/public` (see `.htaccess`)
- Keep `backend/config` and `backend/app` outside the public web root when possible
