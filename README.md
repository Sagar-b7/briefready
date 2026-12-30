# BriefReady

**Turn a client message into a reviewable project brief.** Keep the original wording beside the requirements, resolve open questions with the customer, then export a versioned Software Requirements Specification (SRS).

[Local setup](#local-setup) · [API contract](docs/API.md) · [Deployment](docs/DEPLOYMENT.md) · [Acceptance checks](docs/ACCEPTANCE.md) · [Contributing](CONTRIBUTING.md)

## One request, two ways to work

> I want a modern clothing store. Customers should log in, view products and pay online. I need it quickly.

| Review | Example | Next step |
| --- | --- | --- |
| Confirmed | “view products” | Include product browsing in the draft. |
| Unclear | “quickly” | Ask for a target date. |
| Missing | No content owner specified | Ask who supplies product photos and descriptions. |

- **Public draft** — Open `/try`, paste a request and review the questions. Edit the brief, tick the checklist and copy it. Treat public exports as drafts.
- **Shared project** — A registered customer and a developer work from stored requirements. Customer sign-off unlocks developer SRS generation. Download PDF, DOCX or Markdown and review the version history.

## Architecture

| Layer | Implementation | Deployment |
| --- | --- | --- |
| Web | React, Vite, Tailwind CSS, Three.js | Vercel, `client/` |
| HTTP API | Express, bearer tokens, role checks | Render, `server/` |
| Data | MySQL-compatible schema, mysql2 | MySQL 8 or TiDB Cloud with TLS |
| Analysis | Local rules and quote checks, optional model providers | Inside the API |

## Local setup

Use Node.js 24 and npm. Run from the repository root.

```sh
npm ci
npm run install:all
npm run dev
```

Open [the public draft](http://localhost:5173/try). Vite forwards `/api` to port 3001. Public drafting works without a database or model key.

For accounts and persistence, stop the development process. Copy `.env.example` to `.env`, fill in the database settings, a random JWT secret and a dedicated developer email and password. Use an empty project database. Run the following commands and restart the app.

```sh
npm run db:init
npm run db:seed
npm run dev
```

Register customers at `/register`. The seeded owner signs in at `/developer-login`. Seeding skips existing developer accounts and adds sample portfolio entries to an empty portfolio. See [deployment](docs/DEPLOYMENT.md) for the hosted configuration.

## Verification

```sh
npm test
npm test --prefix client
npm run build
```

For the database-backed integration test, see [testing](docs/TESTING.md). It creates disposable customer and project records. Run it only against a local test database.

## Team Synaptix

| Member | Area |
| --- | --- |
| Ajay Mallappa Batagurki | Planning, requirements, sample requests and acceptance |
| Sagar B | Backend, authentication, database and deployment |
| Shrihari Kesthi | Analysis, verification, SRS and UML generation, evaluation |
| Naveen S Kalmath | Web interface, dashboards, voice input and API integration |

Read the [scope and ownership plan](docs/PLAN.md) before starting a change. Use synthetic project requests during demos. Optional live model processing sends request data to the configured provider.
