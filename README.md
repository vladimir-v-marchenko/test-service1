# test-service1

## Build and run

Build all container images:

```sh
make build
```

Start the web page, API, and PostgreSQL database:

```sh
make up
```

The web page is available at [http://localhost:3000](http://localhost:3000),
and the API at [http://localhost:8000](http://localhost:8000). Stop the
services with `make down`.

Run `make help` to list all available targets.

For API-only development and checks, run these from the project root:

```sh
make api-install
make api-build
make api-test
make api-dev
```
