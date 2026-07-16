.PHONY: dev test lint build up down
dev:
	go run ./cmd/api
test:
	go test ./...
lint:
	go vet ./...
	cd web && npm run lint
build:
	go build ./cmd/api
	cd web && npm run build
up:
	docker compose up --build
down:
	docker compose down

