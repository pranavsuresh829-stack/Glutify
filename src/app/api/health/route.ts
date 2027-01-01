// Liveness only. Deliberately avoids external requests, secrets and user data.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" }, {
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
