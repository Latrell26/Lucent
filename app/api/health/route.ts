export const dynamic = "force-dynamic";

export async function GET() {
  // Health endpoint is dev-only. In production it 404s so it can't be
  // probed or indexed, keeping deployment details off the public surface.
  if (process.env.NODE_ENV === "production") {
    return new Response(null, { status: 404 });
  }

  return Response.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    region: process.env.VERCEL_REGION ?? "local",
    env: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      psiConfigured: Boolean(process.env.GOOGLE_PAGESPEED_API_KEY),
    },
  });
}
