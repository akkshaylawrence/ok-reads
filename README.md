# Ok Reads

A private, self-hosted reading journal built with Next.js 16, React 19, PostgreSQL, Drizzle, Better Auth, Tailwind CSS 4, and Radix-backed shadcn/ui components.

## Local development

Requirements: Node.js 24, pnpm 10, and PostgreSQL 18.

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev
```

Open `http://localhost:9006/setup`. The first account becomes administrator; later accounts require a single-use invitation created under Admin.

## Useful commands

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
docker compose up -d --build
```

Metadata lookup works with Open Library by default. Set `GOOGLE_BOOKS_API_KEY` for fallback lookup. Imported metadata remains editable and selected cover files are stored locally.

See [the operations guide](docs/operations.md) for TLS, backup, and restore procedures.
