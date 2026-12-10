# Day 19: Hardening, Documentation and Deployment Basics

A product management application initialized independently from the Day 18 full-stack implementation. It connects an Angular frontend to an Express REST API backed by PostgreSQL.

This stage establishes the Day 19 project structure and configuration. Hardening implementation is handled in later stages.

## Architecture

- `frontend/`: Angular standalone application; `ProductsService` uses `HttpClient` to call the API.
- `backend/`: Express 5 API with request validation, parameterized PostgreSQL queries, CORS, and centralized JSON errors.
- `database/schema.sql`: PostgreSQL product table definition.

The API uses `{ "success": true, "data": ... }` for successful responses and `{ "success": false, "error": { "message": "..." } }` for errors. Paginated product lists also include `meta.pagination`.

## Prerequisites

- Node.js 20.19+ (or a compatible current LTS release) and npm
- PostgreSQL 14+
- A PostgreSQL role permitted to connect to the application database

## PostgreSQL setup

Create a dedicated database and apply the schema:

```sql
CREATE DATABASE day19_products;
```

From the repository root, apply the schema (adjust the host, role, or executable path if needed):

```powershell
psql -h localhost -U postgres -d day19_products -f .\Day-19-Hardening-Documentation-and-Deployment\database\schema.sql
```

The schema creates `public.products` with an identity key, non-empty name, positive two-decimal price, description, and timestamps.

## Environment configuration

Create `backend/.env` from `backend/.env.example` and set your PostgreSQL connection details. `.env` is ignored by Git.

```powershell
Copy-Item .\Day-19-Hardening-Documentation-and-Deployment\backend\.env.example .\Day-19-Hardening-Documentation-and-Deployment\backend\.env
```

`frontend/src/environments/environment.ts` configures the API base URL for development. Update it if the API is served from a different host or port. The production environment has its own configurable base URL.

## Install and start

Install backend and frontend dependencies:

```powershell
Set-Location .\Day-19-Hardening-Documentation-and-Deployment\backend
npm install

Set-Location ..\frontend
npm install
```

Start the API in one terminal:

```powershell
Set-Location .\Day-19-Hardening-Documentation-and-Deployment\backend
npm run dev
```

The API checks its database connection before listening on `http://localhost:3000`.

Start Angular in a second terminal:

```powershell
Set-Location .\Day-19-Hardening-Documentation-and-Deployment\frontend
npm start
```

Open `http://localhost:4200`. The API allows both standard Angular development origins (`http://localhost:4200` and `http://127.0.0.1:4200`) by default; configure `CORS_ORIGIN` as a comma-separated allowlist when needed.

## API endpoints

All endpoints are under `/api/products`.

| Method | Path | Description | Success |
| --- | --- | --- | --- |
| GET | `/api/products?page=1&limit=10` | List products; page is 1-based and limit is 1–100 | `200`, `data` array, pagination metadata |
| GET | `/api/products/:id` | Fetch one product | `200`, `data` product |
| POST | `/api/products` | Create `{ "name": "...", "description": "...", "price": 12.5 }` | `201`, `data` product |
| PUT | `/api/products/:id` | Update one or more product fields | `200`, `data` product |
| DELETE | `/api/products/:id` | Delete a product | `200`, `data` deleted product |

Validation errors and invalid IDs return `400`; missing products return `404`; unexpected database/server errors return a sanitized `500` JSON response. Names are required (up to 120 characters), descriptions are strings, and prices must be positive with at most two decimal places.

Example list response:

```json
{
  "success": true,
  "data": [],
  "meta": { "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } }
}
```

## CRUD workflow

The Angular screen loads the current page from the API, validates product fields, and submits create/update requests through `ProductsService`. Editing populates the form; deleting asks for confirmation. Successful changes refresh the list, while loading, empty, validation, and network/API error states are shown in the interface.

## Tests

Run backend API tests (they exercise the HTTP routes and SQL service boundary using a test pool):

```powershell
Set-Location .\Day-19-Hardening-Documentation-and-Deployment\backend
npm test
```

Run Angular unit tests:

```powershell
Set-Location .\Day-19-Hardening-Documentation-and-Deployment\frontend
npm test -- --watch=false
```

Build the frontend:

```powershell
npm run build
```

The backend startup `SELECT 1` verifies a live PostgreSQL connection. To exercise the complete CRUD workflow against PostgreSQL, configure `backend/.env`, apply `database/schema.sql`, start both applications, and use the Angular interface or call the API endpoints above.
