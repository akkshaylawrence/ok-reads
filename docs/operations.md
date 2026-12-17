# Operations guide

## Production setup

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD`, `CF_ACCESS_TEAM_DOMAIN` (for example `https://your-team.cloudflareaccess.com`), and `CF_ACCESS_AUD`, the audience tag on the application's Overview tab in Cloudflare Zero Trust. The web container exits at startup without them.
3. Start with `docker compose up -d --build`.
4. Wait for `docker compose ps` to report both services healthy, then open the app through its public hostname.

The application runs as a non-root user, applies versioned Drizzle migrations before startup, writes structured lifecycle/health errors to stdout, and stores downloaded covers in the `media_data` volume.

## Reverse proxy and TLS

Compose publishes the app on `127.0.0.1:9006` only. Point a Cloudflare Tunnel public hostname at `http://localhost:9006`, and protect that hostname with a self-hosted Access application whose policy lists who may read. Keep PostgreSQL private to the Compose network.

The app trusts only requests that carry a valid Access token for its audience tag. A request that skips Access, such as a LAN client or a tunnel route without an Access application, gets the sign-in page.

With the whole hostname behind Access, visitors see the Cloudflare sign-in before the landing page. Signed-in readers who open `/` go straight to `/library`.

Sign-out goes to `/cdn-cgi/access/logout`, which Cloudflare handles.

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

Verify `/api/health`, open the app through its public hostname, compare the library count with the source deployment, and open at least one locally cached cover. The CSV export at `/api/export` is useful for human-readable verification but is not a complete backup.
