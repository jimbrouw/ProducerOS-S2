import { NextResponse } from "next/server";
import { buildYouTubeAuthorizationUrl, createOAuthState, getOAuthConfiguration } from "@/lib/youtube-oauth";

const stateCookie = "producer_os_youtube_oauth_state";

export function GET() {
  const config = getOAuthConfiguration();
  if (!config) {
    return NextResponse.json({ error: "Google OAuth is not configured. Add the server-only OAuth and token-encryption environment variables first." }, { status: 503 });
  }

  const state = createOAuthState();
  const response = NextResponse.redirect(buildYouTubeAuthorizationUrl(config, state));
  response.cookies.set(stateCookie, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60,
    path: "/api/integrations/youtube",
  });
  return response;
}
