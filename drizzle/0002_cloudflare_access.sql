-- Cloudflare Access issues its own subject ids. Unlink every account so each
-- reader relinks by email on their first request through Access.
UPDATE "user" SET "sso_sub" = NULL;
