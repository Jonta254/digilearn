export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { status: "live", workspace: "local-first" },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
