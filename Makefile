export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)
RUN = docker compose run --rm app

.PHONY: up site down logs install test lint build

up: ## Start on http://localhost:3000/dashbot/
	docker compose --profile site down
	docker compose up -d

site: ## Build and serve for the domain: run again after every change
	docker compose stop app
	docker compose --profile site up -d --build site

down: ## Stop
	docker compose --profile site down

logs: ## Follow logs
	docker compose --profile site logs -f

install: ## Add a package: make install p=mathlive
	$(RUN) npm install $(p)

test: ## Run tests
	$(RUN) npm test

lint: ## Check the code
	$(RUN) npm run lint

build: ## Type-check and build into dist/
	$(RUN) npm run build
