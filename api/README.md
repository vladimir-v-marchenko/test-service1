# API service

This Node.js service exposes a small PostgreSQL-backed items API. It listens
on port `8000` by default and requires `DATABASE_URL`.

## Endpoints

- `GET /health` checks that the database is reachable.
- `GET /api/items` returns all items.
- `POST /api/items` creates an item from a JSON body such as
  `{"name":"Example item"}`. Names must contain 1–200 characters.

## Run locally

```sh
npm ci
npm run build
npm test
DATABASE_URL=postgres://app:change-me@localhost:5432/app npm start
```

The service creates the `items` table on startup if it does not exist. The
Docker image exposes port `8000`.

Use `npm run dev` to restart the service automatically when source files change.
