# Ok Reads

A private, self-hosted reading journal built with Next.js 16, React 19, PostgreSQL, Drizzle, Tailwind CSS 4, and Radix-backed shadcn/ui components.

## Local development

Requirements: Node.js 24, pnpm 10, and PostgreSQL 18.

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev
```

Ok Reads has no login of its own. Cloudflare Access signs readers in and sends each request with a signed `Cf-Access-Jwt-Assertion` token. The app verifies the token against your team's public keys and the application's audience tag (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`), then reads the reader's email from it.

On a reader's first request, the app links an existing account with the same email, or creates a new one.

Locally, `pnpm test:e2e` runs the app against a stand-in key server and signs its own tokens with `e2e/access-key.json`, a key used only by tests.

## Useful commands

```sh
pnpm typecheck
pnpm lint
pnpm test   # set TEST_DATABASE_URL to a disposable database to run the session tests
pnpm build
docker compose up -d --build
```

Metadata lookup works with Open Library by default. Set `GOOGLE_BOOKS_API_KEY` for fallback lookup. Imported metadata remains editable and selected cover files are stored locally.

See [the operations guide](docs/operations.md) for TLS, backup, and restore procedures.
