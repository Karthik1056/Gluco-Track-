# Repository Guidelines

## Project Structure & Module Organization

GlucoTrack is a JavaScript full-stack app. `backend/src/modules/` contains Express API modules (auth, readings, reports, doctor), with shared configuration, middleware, database migrations, and utilities under `backend/src/`. Backend API and unit tests live in `backend/tests/`. The React/Vite client is in `frontend/src/`, organized into `pages/`, `components/`, `api/`, `context/`, and `utils/`. Docker configuration and PostgreSQL initialization are in `docker/`; `docker-compose.yml` runs the stack.

## Build, Test, and Development Commands

- `docker compose up --build -d` builds and starts PostgreSQL, API, and web client.
- `docker compose up -d postgres` starts the database for local development and tests.
- In `backend/`, run `npm install`, `npm run migrate`, `npm run seed`, then `npm run dev` to start the API with file watching.
- In `backend/`, `npm test` runs the Vitest suite; `npm run test:watch` runs it interactively.
- In `frontend/`, `npm install` prepares dependencies, `npm run dev` starts Vite, and `npm run build` creates the production bundle.

## Coding Style & Naming Conventions

Use JavaScript ES modules. Follow the existing two-space indentation and semicolon style. Use camelCase for variables and functions, PascalCase for React components, and descriptive module filenames such as `readings.service.js` and `ReportsPage.jsx`. Keep API concerns grouped by feature under `backend/src/modules/<feature>/`; put shared behavior in the existing `utils/` or `middleware/` directories. No standalone lint or formatter command is configured.

## Testing Guidelines

Backend tests use Vitest and Supertest. Name test files `*.test.js` and keep shared database helpers in `backend/tests/helpers/`. Tests use the isolated `glucotrack_test` database; ensure PostgreSQL is running before `npm test`. Add or update coverage for changed validation, access control, and API behavior.

## Commit & Pull Request Guidelines

The repository does not expose Git history here, so no established commit convention can be confirmed. Use concise, imperative commit subjects (for example, `Add report date validation`). PRs should explain user-visible and API changes, list verification commands and results, link related issues when available, and include screenshots for frontend changes.

## Security & Configuration

Copy `.env.example` to `.env` for local settings. Keep secrets and local credentials out of commits. Preserve patient ownership checks, doctor role restrictions, and SQL migration ordering when changing database or API behavior.
