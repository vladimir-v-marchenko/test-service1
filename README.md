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

The project provides separate [CI](Jenkinsfile.ci), [release](Jenkinsfile),
and [deployment](Jenkinsfile.deploy) pipelines. Configure Jenkins agents with
Docker Compose and `make`; the Jenkins Git, Pipeline, Credentials Binding,
HTML Publisher, and SSH Agent plugins are needed for all jobs.

To create or update all three Jenkins jobs, push these files to SCM and run
[`scripts/jenkins/create-jobs.sh`](scripts/jenkins/create-jobs.sh) on a trusted
machine. It prompts for the Jenkins URL, SCM details, username, and API token;
the token prompt is hidden and the script does not save credentials. The
Jenkins user needs permission to create and configure jobs. A private SCM
repository requires an existing Jenkins SCM credential ID.

Run the release job with `RELEASE_VERSION` (for example `v1.2.3`),
`GITHUB_REPOSITORY` (`owner/name`), and `RELEASE_NOTES` set. It builds and
pushes `ghcr.io/owner/name-api` and `ghcr.io/owner/name-web`, then creates a
GitHub release for the checked-out commit. Configure the Jenkins
username/password credential `github-package-token` with a GitHub username and
a token that can publish GHCR packages and create repository releases. The
agent also needs the GitHub CLI (`gh`).

Run the deployment job with `RELEASE_VERSION`, `GITHUB_REPOSITORY`,
`DEPLOY_HOST` (`user@host`), and `DEPLOY_PATH`. Configure the
`compose-deploy-ssh-key` Jenkins credential and preload the remote host's
SSH known-host key on the agent. The remote host must have Docker Compose, be
authenticated to GHCR for image pulls, and have a protected `.env` file in
`DEPLOY_PATH` with a strong URL-safe `POSTGRES_PASSWORD` (for example, generate
one with `openssl rand -hex 32`). The deployment pipeline does not send
registry or database credentials to the host.
