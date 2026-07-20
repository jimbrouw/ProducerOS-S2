import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const YOUTUBE_CHANNELS_URL = "https://www.googleapis.com/youtube/v3/channels";
const tokenDirectory = path.join(process.cwd(), ".producer-os");
const tokenPath = path.join(tokenDirectory, "youtube-token.enc.json");

export const youtubeScopes = [
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
  "https://www.googleapis.com/auth/youtube.force-ssl",
] as const;

export type YouTubeConnection = {
  channelId: string;
  channelTitle: string;
  connectedAt: string;
  refreshedAt: string;
  scopes: string[];
};

export type StoredConnectionState = {
  state: "connected" | "expired" | "disconnected" | "failed" | "not-configured";
  connection?: YouTubeConnection;
  note?: string;
};

type StoredToken = YouTubeConnection & {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
};

type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  encryptionKey: Buffer;
};

type EncryptedPayload = {
  version: 1;
  iv: string;
  tag: string;
  ciphertext: string;
};

export function getOAuthConfiguration(): OAuthConfig | null {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_OAUTH_REDIRECT_URI, GOOGLE_TOKEN_ENCRYPTION_KEY } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_OAUTH_REDIRECT_URI || !GOOGLE_TOKEN_ENCRYPTION_KEY) return null;
  if (GOOGLE_CLIENT_ID.startsWith("your-") || GOOGLE_CLIENT_SECRET.startsWith("your-") || GOOGLE_TOKEN_ENCRYPTION_KEY.startsWith("your-")) return null;

  const encryptionKey = Buffer.from(GOOGLE_TOKEN_ENCRYPTION_KEY, "base64");
  if (encryptionKey.length !== 32) return null;

  return {
    clientId: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    redirectUri: GOOGLE_OAUTH_REDIRECT_URI,
    encryptionKey,
  };
}

export function createOAuthState() {
  return randomBytes(32).toString("base64url");
}

export function isValidOAuthState(expected: string | undefined, received: string | null) {
  if (!expected || !received) return false;
  const expectedValue = Buffer.from(expected);
  const receivedValue = Buffer.from(received);
  return expectedValue.length === receivedValue.length && timingSafeEqual(expectedValue, receivedValue);
}

export function isTokenExpired(expiresAt: string, now = Date.now()) {
  const timestamp = Date.parse(expiresAt);
  return !Number.isFinite(timestamp) || timestamp <= now;
}

export type OAuthCallbackFailure = "denied" | "state" | "missing-code" | null;

export function classifyOAuthCallback(input: { providerError?: string | null; expectedState?: string; receivedState?: string | null; code?: string | null }): OAuthCallbackFailure {
  if (input.providerError) return "denied";
  if (!isValidOAuthState(input.expectedState, input.receivedState ?? null)) return "state";
  if (!input.code) return "missing-code";
  return null;
}

/**
 * Keep provider error details out of the local audit trail and export payload.
 * Google may echo request metadata or other provider-specific detail in an
 * error description; the producer only needs a stable recovery category.
 */
export function safeOAuthFailure(category: "denied" | "state" | "missing-code" | "exchange" | "refresh" | "disconnect") {
  switch (category) {
    case "denied":
      return "Google authorisation was denied or cancelled.";
    case "state":
      return "The Google authorisation state could not be verified.";
    case "missing-code":
      return "Google did not return an authorisation code.";
    case "exchange":
      return "Google token exchange or owned-channel lookup failed.";
    case "refresh":
      return "Google access-token refresh failed.";
    case "disconnect":
      return "Google token revocation failed; the local token was kept for a safe retry.";
  }
}

export function buildYouTubeAuthorizationUrl(config: OAuthConfig, state: string) {
  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: youtubeScopes.join(" "),
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent",
    state,
  }).toString();
  return url;
}

export async function exchangeCodeAndConnect(code: string): Promise<YouTubeConnection> {
  const config = getOAuthConfiguration();
  if (!config) throw new Error("Google OAuth is not configured. Check all four server-only environment variables.");

  const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const tokenPayload = await tokenResponse.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error_description?: string };
  if (!tokenResponse.ok || !tokenPayload.access_token || !tokenPayload.refresh_token) {
    throw new Error("Google token exchange failed; retry the connection from ProducerOS.");
  }

  const channelResponse = await fetch(`${YOUTUBE_CHANNELS_URL}?part=id%2Csnippet&mine=true`, {
    headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
    cache: "no-store",
  });
  const channelPayload = await channelResponse.json() as { items?: Array<{ id?: string; snippet?: { title?: string } }>; error?: { message?: string } };
  const channel = channelPayload.items?.[0];
  if (!channelResponse.ok || !channel?.id || !channel.snippet?.title) {
    throw new Error("Google owned-channel lookup failed; confirm the authorisation has access to a YouTube channel.");
  }

  const now = new Date();
  const token: StoredToken = {
    accessToken: tokenPayload.access_token,
    refreshToken: tokenPayload.refresh_token,
    expiresAt: new Date(now.getTime() + (tokenPayload.expires_in ?? 3600) * 1000).toISOString(),
    channelId: channel.id,
    channelTitle: channel.snippet.title,
    connectedAt: now.toISOString(),
    refreshedAt: now.toISOString(),
    scopes: tokenPayload.scope?.split(" ").filter(Boolean) ?? [...youtubeScopes],
  };
  await writeStoredToken(token, config);
  return toConnection(token);
}

export async function getStoredConnection(): Promise<YouTubeConnection | null> {
  const config = getOAuthConfiguration();
  if (!config) return null;
  try {
    return toConnection(await readStoredToken(config));
  } catch {
    return null;
  }
}

export async function getStoredConnectionState(): Promise<StoredConnectionState> {
  const config = getOAuthConfiguration();
  if (!config) return { state: "not-configured", note: "Google OAuth is not configured." };
  try {
    const token = await readStoredToken(config);
    const connection = toConnection(token);
    return isTokenExpired(token.expiresAt) ? { state: "expired", connection, note: "The stored access token has expired; a refresh will be attempted on the next authorised request." } : { state: "connected", connection };
  } catch (error: unknown) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return { state: "disconnected", note: "No encrypted local YouTube token is stored." };
    return { state: "failed", note: "The encrypted local YouTube token could not be read safely." };
  }
}

export async function getAuthorizedAccessToken(): Promise<string> {
  const config = getOAuthConfiguration();
  if (!config) throw new Error("Google OAuth is not configured.");
  const token = await readStoredToken(config);
  if (!isTokenExpired(token.expiresAt, Date.now() + 5 * 60 * 1000)) return token.accessToken;

  const refreshResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: token.refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  const refreshPayload = await refreshResponse.json() as { access_token?: string; expires_in?: number; error_description?: string };
  if (!refreshResponse.ok || !refreshPayload.access_token) {
    throw new Error("Google access-token refresh failed; reconnect the YouTube channel from ProducerOS.");
  }

  const now = new Date();
  const refreshedToken: StoredToken = {
    ...token,
    accessToken: refreshPayload.access_token,
    expiresAt: new Date(now.getTime() + (refreshPayload.expires_in ?? 3600) * 1000).toISOString(),
    refreshedAt: now.toISOString(),
  };
  await writeStoredToken(refreshedToken, config);
  return refreshedToken.accessToken;
}

export async function disconnectYouTube() {
  const config = getOAuthConfiguration();
  let token: StoredToken | null = null;
  if (!config) {
    try {
      await readFile(tokenPath, "utf8");
      throw new Error("Google OAuth configuration is missing; the encrypted local token was kept so it can be revoked safely after configuration is restored.");
    } catch (error: unknown) {
      if (error instanceof Error && error.message.startsWith("Google OAuth configuration is missing")) throw error;
      if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
      return;
    }
  }
  try {
    token = await readStoredToken(config);
  } catch (error: unknown) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") token = null;
    else throw new Error("The encrypted local YouTube token could not be read; it was kept so the connection can be repaired safely.");
  }
  if (token) {
    const revokeResponse = await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: token.refreshToken }),
      cache: "no-store",
    });
    if (!revokeResponse.ok && revokeResponse.status !== 400) throw new Error("Google did not confirm token revocation. The local connection was kept so it can be retried safely.");
  }
  try {
    await unlink(tokenPath);
  } catch (error: unknown) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
  }
}

async function writeStoredToken(token: StoredToken, config: OAuthConfig) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", config.encryptionKey, iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(token), "utf8"), cipher.final()]);
  const payload: EncryptedPayload = { version: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ciphertext: ciphertext.toString("base64") };
  await mkdir(tokenDirectory, { recursive: true, mode: 0o700 });
  const temporaryPath = `${tokenPath}.${randomBytes(6).toString("hex")}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(payload), { encoding: "utf8", mode: 0o600 });
  await rename(temporaryPath, tokenPath);
}

async function readStoredToken(config: OAuthConfig): Promise<StoredToken> {
  const payload = JSON.parse(await readFile(tokenPath, "utf8")) as EncryptedPayload;
  if (payload.version !== 1) throw new Error("Unsupported token store version.");
  const decipher = createDecipheriv("aes-256-gcm", config.encryptionKey, Buffer.from(payload.iv, "base64"));
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const plaintext = Buffer.concat([decipher.update(Buffer.from(payload.ciphertext, "base64")), decipher.final()]).toString("utf8");
  return JSON.parse(plaintext) as StoredToken;
}

function toConnection(token: StoredToken): YouTubeConnection {
  return {
    channelId: token.channelId,
    channelTitle: token.channelTitle,
    connectedAt: token.connectedAt,
    refreshedAt: token.refreshedAt,
    scopes: token.scopes,
  };
}
