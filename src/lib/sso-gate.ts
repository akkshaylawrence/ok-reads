let secret: string | undefined;

export function ssoGateSecret(): string {
  if (secret) return secret;
  const value = process.env.SALT_SSO_GATE;
  if (!value) throw new Error("SALT_SSO_GATE is not set. Copy the gate secret from salt-sso's Caddy config.");
  secret = value;
  return secret;
}
