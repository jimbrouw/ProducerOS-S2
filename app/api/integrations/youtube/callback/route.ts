import { NextRequest, NextResponse } from "next/server";
import { classifyOAuthCallback, exchangeCodeAndConnect, safeOAuthFailure } from "@/lib/youtube-oauth";
import { addAuditEvent, updateWorkspaceStore } from "@/lib/local-store";

const stateCookie = "producer_os_youtube_oauth_state";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const response = (body: Record<string, string>, status = 200) => {
    const next = NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
    next.cookies.set(stateCookie, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 0, path: "/api/integrations/youtube" });
    return next;
  };

  const providerError = requestUrl.searchParams.get("error");
  const callbackFailure = classifyOAuthCallback({ providerError, expectedState: request.cookies.get(stateCookie)?.value, receivedState: requestUrl.searchParams.get("state"), code: requestUrl.searchParams.get("code") });
  if (callbackFailure === "denied") {
    await recordFailure(safeOAuthFailure("denied"));
    return response({ error: `${safeOAuthFailure("denied")} Start the connection again from ProducerOS.` }, 400);
  }
  if (callbackFailure === "state") {
    await recordFailure(safeOAuthFailure("state"));
    return response({ error: `${safeOAuthFailure("state")} Start the connection again from ProducerOS.` }, 400);
  }

  const code = requestUrl.searchParams.get("code");
  if (callbackFailure === "missing-code" || !code) {
    await recordFailure(safeOAuthFailure("missing-code"));
    return response({ error: `${safeOAuthFailure("missing-code")} Start the connection again from ProducerOS.` }, 400);
  }

  try {
    const connection = await exchangeCodeAndConnect(code);
    return response({ message: `Connected ${connection.channelTitle}. You can close this tab and return to ProducerOS.` });
  } catch {
    await recordFailure(safeOAuthFailure("exchange"));
    return response({ error: "Unable to connect the YouTube channel. Retry from ProducerOS; no token was returned to the browser." }, 502);
  }
}

async function recordFailure(note: string) {
  await updateWorkspaceStore((store) => ({ ...store, connectionState: { state: "failed", occurredAt: new Date().toISOString(), note } }));
  await addAuditEvent({ action: "connect", note: `YouTube connection failed: ${note}` });
}
