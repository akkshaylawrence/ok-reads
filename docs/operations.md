# Operations guide

## Production setup

1. Copy `.env.example` to `.env` and generate a secret with `openssl rand -base64 48`.
2. Set `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, and the public HTTPS `BETTER_AUTH_URL`.
3. Start with `docker compose up -d --build`.
4. Wait for `docker compose ps` to report both services healthy, then open `http://localhost:9006/setup` (or your configured HTTPS URL) to create the first administrator.

The application runs as a non-root user, applies versioned Drizzle migrations before startup, writes structured lifecycle/health errors to stdout, and stores downloaded covers in the `media_data` volume.

## Reverse proxy and TLS

Expose only ports 80 and 443 publicly. Keep PostgreSQL private to the Compose network. A minimal Caddy configuration is:

```caddyfile
reads.example.com {
  reverse_proxy 127.0.0.1:9006
  encode zstd gzip
  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
  }
}
```

Set `BETTER_AUTH_URL=https://reads.example.com`. Caddy provisions and renews TLS automatically when DNS points at the host.

If the instance is also accessed through a LAN address, Tailscale address, or secondary hostname, add every exact browser origin to the comma-separated allowlist and recreate the web container:

```env
BETTER_AUTH_TRUSTED_ORIGINS=http://192.168.1.20:9006,http://100.64.0.10:9006
```

For Cloudflare Tunnel, make the public HTTPS hostname the canonical `BETTER_AUTH_URL` and optionally keep localhost or Tailscale origins in `BETTER_AUTH_TRUSTED_ORIGINS`. Do not disable Better Auth's origin checks.

## Backup

A complete backup has three parts: database records, local cover files, and deployment configuration. PostgreSQL 18's volume is mounted at `/var/lib/postgresql` so its major-version subdirectory can be upgraded safely. Stop writes during a cold backup, or use the consistent `pg_dump` custom format while the service is running.

```sh
mkdir -p backups/2026-08-03
docker compose exec -T db pg_dump -U okreads -d okreads --format=custom > backups/2026-08-03/okreads.dump
docker run --rm -v ok-reads_media_data:/source:ro -v "$PWD/backups/2026-08-03:/backup" alpine tar -czf /backup/media.tar.gz -C /source .
cp compose.yaml .env backups/2026-08-03/
```

Protect backup directories like production secrets. Automate this daily and test restores regularly.

## Restore

Restore to an empty deployment using the same application version:

```sh
docker compose down
docker compose up -d db
docker compose exec -T db pg_restore -U okreads -d okreads --clean --if-exists < backups/2026-08-03/okreads.dump
docker run --rm -v ok-reads_media_data:/target -v "$PWD/backups/2026-08-03:/backup:ro" alpine sh -c 'cd /target && tar -xzf /backup/media.tar.gz'
docker compose up -d --build web
```

Verify `/api/health`, sign in, compare the library count with the source deployment, and open at least one locally cached cover. The CSV export at `/api/export` is useful for human-readable verification but is not a complete backup.
