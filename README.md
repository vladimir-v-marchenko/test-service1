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

`make api-test` writes a formatted HTML test report to
[`reports/api-test-report.html`](reports/api-test-report.html), even when a test
fails. The command still returns a non-zero status when tests fail.
