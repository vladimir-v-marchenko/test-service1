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

## Jenkins

The root [Jenkinsfile](Jenkinsfile) validates the Compose configuration, runs
the API build and tests in a container, and builds the application images.
Configure a Jenkins agent with Docker Compose and `make`. The Jenkins
HTML Publisher plugin is required to publish the test report; the report is
also archived as a build artifact.

To publish a release, run the Jenkins job with `RELEASE_VERSION` (for example
`v1.2.3`), `GITHUB_REPOSITORY` (`owner/name`), and `RELEASE_NOTES` set. With
`RELEASE_VERSION` empty, the pipeline runs CI only. A release builds and pushes
`ghcr.io/owner/name-api` and `ghcr.io/owner/name-web` with the release tag, then
creates a GitHub release for the checked-out commit. Configure the Jenkins
username/password credential `github-package-token` with a GitHub username and
a token that can publish GHCR packages and create repository releases. The
agent also needs the GitHub CLI (`gh`).
