# Next.js E-Commerce Catalog (SSR + NextAuth + Prisma)

This project is a multi-page e-commerce catalog built with the Next.js Pages Router. It includes:

- Server-side rendering for product list and product details.
- Server-side search and pagination using URL query parameters.
- NextAuth.js authentication with Prisma adapter.
- Protected shopping cart API routes with Zod validation.
- Middleware route protection for `/cart`.
- Dockerized app + PostgreSQL setup with `docker-compose`.

## Tech Stack

- Next.js (Pages Router)
- Prisma + PostgreSQL
- NextAuth.js
- Zod
- SWR
- Tailwind CSS
- Docker / Docker Compose

## Required Environment Variables

Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

Set values for:

- `DATABASE_URL`
- `NEXTAUTH_URL`
- `NEXTAUTH_SECRET`
- `GITHUB_ID`
- `GITHUB_SECRET`

## Run with Docker (Recommended)

```bash
docker-compose up --build
```

This starts:

- `db`: PostgreSQL 15 with a healthcheck.
- `app`: Next.js app waiting on database health.

On app startup, Prisma schema is pushed and seed data is inserted automatically.

## Run Locally (Without Docker)

1. Start PostgreSQL and set `DATABASE_URL` in `.env`.
2. Install dependencies:

```bash
npm install
```

3. Apply schema and seed:

```bash
npm run db:push
npm run db:seed
```

4. Start dev server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Main Routes

- `/` - SSR product listing, search, pagination.
- `/products/[id]` - SSR product detail page (404 for invalid IDs).
- `/cart` - Protected cart page.
- `/api/auth/*` - NextAuth routes.
- `/api/cart` - Protected cart APIs (GET, POST, DELETE).

## Test User

Seeded user information is available in `submission.json`:

- Email: `test.user@example.com`
- Name: `Test User`

## API Validation

`POST /api/cart` and `DELETE /api/cart` validate payloads using Zod.

- Invalid body returns `400 Bad Request` with an error message.
- Unauthenticated access to cart APIs returns `401 Unauthorized`.
