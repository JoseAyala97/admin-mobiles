# Repository Guidelines

## Project Structure & Module Organization

The Go API starts in `cmd/api/main.go`. Business code follows Clean Architecture under `internal/phone`: `domain` contains entities and rules, `application` contains use cases and repository interfaces, and `infrastructure` contains PostgreSQL adapters. Shared configuration, database, and HTTP setup live in `internal/platform`. The React/TypeScript client is in `web/src`, database changes are paired `*.up.sql`/`*.down.sql` files in `migrations`, and CI is defined in `.github/workflows/ci.yml`.

Keep dependencies pointing inward: application code may depend on domain types, while domain and application code must not import PostgreSQL or HTTP concerns.

## Build, Test, and Development Commands

- `docker compose up --build` (`make up`): build and run the full stack; open `http://localhost:3000`.
- `make dev`: run the API locally with configuration from the environment.
- `cd web && npm install && npm run dev`: install frontend dependencies and start Vite.
- `make test`: run all Go tests.
- `make lint`: run `go vet ./...` and frontend ESLint.
- `make build`: compile the API and run the TypeScript/Vite production build.

Copy `.env.example` to `.env` for local development. Do not commit secrets or local environment files.

## Coding Style & Naming Conventions

Follow `.editorconfig`: LF endings, final newlines, two-space indentation generally, and tabs for Go. Format Go changes with `gofmt`; use idiomatic exported `PascalCase` and unexported `camelCase` names. React components use `PascalCase`, while functions and variables use `camelCase`. Add new backend modules under `internal/<module>` with the existing domain/application/infrastructure split. Store monetary amounts as integers in the smallest currency unit.

## Testing Guidelines

Use Go's `testing` package and name files `*_test.go`; prefer table-driven tests for multiple cases. Place tests beside the package under test, as in `internal/phone/application/service_test.go`. Before submitting, run `go test -race ./...`, `go vet ./...`, and `cd web && npm run lint && npm run build`. No numeric coverage threshold is enforced, but new behavior and regressions should have focused tests.

## Commit & Pull Request Guidelines

Use imperative Conventional Commits without a trailing period: `feat(web): add stock filter` or `fix(api): validate IMEI`. Allowed types include `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, and `build`. Branch from `main` using `feat/short-name` or `fix/short-name`. Keep commits small and avoid mixing refactors, formatting, and features. Pull requests should explain the change, link relevant issues, report verification commands, and include screenshots for visible UI changes.
