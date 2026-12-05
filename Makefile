COMPOSE ?= docker compose -f compose.yml

.PHONY: help build up down logs ps api-install api-build api-test api-dev api-start

help:
	@printf '%s\n' \
		'build       Build all container images' \
		'up          Build and start the full stack' \
		'down        Stop the full stack' \
		'logs        Follow service logs' \
		'ps          Show service status' \
		'api-install Install API dependencies' \
		'api-build   Run the API build check' \
		'api-test    Run API tests in the API container' \
		'api-dev     Start the API in watch mode' \
		'api-start   Start the API'

build:
	$(COMPOSE) build

up:
	$(COMPOSE) up --build

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f

ps:
	$(COMPOSE) ps

api-install:
	cd api && npm ci

api-build:
	cd api && npm run build

api-test:
	$(COMPOSE) build api
	mkdir -p reports
	$(COMPOSE) run --rm --no-deps \
		-v "$(CURDIR)/reports:/reports" \
		-e TEST_REPORT_PATH=/reports/api-test-report.html \
		api sh -c 'npm run build && npm test'

api-dev:
	cd api && npm run dev

api-start:
	cd api && npm start
