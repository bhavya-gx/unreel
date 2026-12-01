import "./lib/error-capture";
import { randomBytes } from "node:crypto";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} - try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const nonce = randomBytes(18).toString("base64");
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-unreel-nonce", nonce);
      const safeRequest = new Request(request, { headers: requestHeaders });
      const handler = await getServerEntry();
      const response = await normalizeCatastrophicSsrResponse(
        await handler.fetch(safeRequest, env, ctx),
      );
      response.headers.set("X-Content-Type-Options", "nosniff");
      response.headers.set("X-Frame-Options", "DENY");
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
      response.headers.set("Cache-Control", "private, no-store");
      if (new URL(request.url).pathname.startsWith("/m/"))
        response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      if (process.env["NODE_ENV"] === "production") {
        const supabaseOrigin = new URL(process.env["SUPABASE_URL"] || "https://invalid.supabase.co")
          .origin;
        response.headers.set(
          "Content-Security-Policy",
          [
            "default-src 'self'",
            "base-uri 'none'",
            "object-src 'none'",
            "frame-ancestors 'none'",
            "form-action 'self'",
            `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://maps.googleapis.com https://maps.gstatic.com https://challenges.cloudflare.com`,
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com data:",
            `img-src 'self' data: blob: ${supabaseOrigin} https://*.googleapis.com https://*.gstatic.com https://*.google.com https://tiles.openfreemap.org`,
            `connect-src 'self' ${supabaseOrigin} ${supabaseOrigin.replace("https:", "wss:")} https://*.googleapis.com https://*.gstatic.com https://tiles.openfreemap.org https://challenges.cloudflare.com`,
            "worker-src 'self' blob:",
            `media-src 'self' blob: ${supabaseOrigin}`,
            "frame-src https://www.instagram.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
            "upgrade-insecure-requests",
          ].join("; "),
        );
      }
      return response;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
