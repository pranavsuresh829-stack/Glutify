import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { documentCsp } from "./lib/securityHeaders";

export function proxy(request: NextRequest) {
  const nonce = randomBytes(18).toString("base64");
  const policy = documentCsp(nonce, process.env.NODE_ENV === "development", true);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);
  requestHeaders.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  // Each HTML response receives a new nonce; do not cache/replay across visitors.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/((?!api(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|ocr(?:/|$)|manifest\\.json$|robots\\.txt$|sitemap\\.xml$|(?:apple-touch-icon|apple-icon|icon(?:-192|-512)?|opengraph-image)\\.png$|favicon\\.ico$).*)"] };
