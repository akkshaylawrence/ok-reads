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

Ok Reads has no login of its own. Caddy authenticates each request against Authentik (salt-sso) and forwards the user as `X-Authentik-*` headers plus the `X-Salt-SSO-Gate` secret. The app trusts those headers only when the gate matches `SALT_SSO_GATE`. Members of the Authentik group `ok-reads-admins` are administrators; everyone else is a member.

On a user's first request, the app links an existing account with the same email, or creates a new one.

To use the app locally without Caddy, send the headers yourself:

```sh
curl -H "X-Salt-SSO-Gate: $SALT_SSO_GATE" -H "X-Authentik-Uid: dev" -H "X-Authentik-Email: dev@example.com" \
  -H "X-Authentik-Username: dev" -H "X-Authentik-Name: Dev" http://localhost:9006/library
```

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
