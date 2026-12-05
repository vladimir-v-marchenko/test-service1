# test-service1

## Build and run

Build all container images:

```sh
docker compose -f compose.yml build
```

Start the web page, API, and PostgreSQL database:

```sh
docker compose -f compose.yml up --build
```

The web page is available at [http://localhost:3000](http://localhost:3000),
and the API at [http://localhost:8000](http://localhost:8000). Stop the
services with `docker compose -f compose.yml down`.

For API-only development and checks, run these from the `api` directory:

```sh
npm ci
npm run build
npm test
npm run dev
```
