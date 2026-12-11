export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)
RUN = docker compose run --rm app

.PHONY: up down logs install test lint build

up: ## Start on http://localhost:3000/dashbot/
	docker compose up -d

down: ## Stop
	docker compose down

logs: ## Follow logs
	docker compose logs -f

install: ## Add a package: make install p=mathlive
	$(RUN) npm install $(p)

test: ## Run tests
	$(RUN) npm test

lint: ## Check the code
	$(RUN) npm run lint

build: ## Type-check and build into dist/
	$(RUN) npm run build
