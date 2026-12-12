import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Globe, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Health",
  description: "Health status of the deployed service and its integrations.",
};

export const dynamic = "force-dynamic";

/**
 * Health endpoint is a dev-only operational tool. In production it 404s so
 * it can't be probed or indexed, keeping deployment details off the public
 * surface. The footer link to /health is already gated to non-production.
 */
export default async function HealthPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  let data: HealthData | null = null;

type HealthData = {
  status: string;
  timestamp: string;
  region: string;
  env: {
    geminiConfigured: boolean;
    psiConfigured: boolean;
  };
};

async function getHealth(): Promise<HealthData> {
  const headersList = await headers();
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol = headersList.get("x-forwarded-proto") ?? "http";
  const res = await fetch(`${protocol}://${host}/api/health`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Health endpoint returned ${res.status}`);
  }
  return res.json() as Promise<HealthData>;
}

function StatusItem({
  label,
  value,
  tone = "info",
  icon: CustomIcon,
}: {
  label: string;
  value: string;
  tone?: "ok" | "error" | "info";
  icon?: typeof CheckCircle2;
}) {
  const Icon =
    CustomIcon ?? (tone === "ok" ? CheckCircle2 : tone === "error" ? XCircle : Globe);

  return (
    <div className="flex items-center gap-3.5 py-4">
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
          tone === "ok"
            ? "bg-success-bg text-success"
            : tone === "error"
              ? "bg-danger-bg text-danger"
              : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-0.5 truncate text-sm font-semibold",
            tone === "ok"
              ? "text-success"
              : tone === "error"
                ? "text-danger"
                : "text-foreground",
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export default async function HealthPage() {
  let data: HealthData | null = null;
  let fetchError: string | null = null;

  try {
    data = await getHealth();
  } catch (err) {
    fetchError = err instanceof Error ? err.message : "Unknown error";
  }

  return (
    <div className="flex flex-col items-start gap-8 pb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          System health
        </h1>
        <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
          Status of the deployed service and its external integrations.
        </p>
      </div>

      {data ? (
        <div className="grid w-full gap-x-8 divide-y divide-border/70 border-y border-border/70 sm:grid-cols-2 lg:grid-cols-3">
          <StatusItem
            label="Status"
            value={data.status}
            tone={data.status.toLowerCase() === "ok" ? "ok" : "error"}
          />
          <StatusItem label="Region" value={data.region} icon={Globe} />
          <StatusItem
            label="Checked at"
            value={new Date(data.timestamp).toLocaleString()}
            icon={Clock}
          />
          <StatusItem
            label="Gemini API key"
            value={data.env.geminiConfigured ? "Configured" : "Not set"}
            tone={data.env.geminiConfigured ? "ok" : "error"}
          />
          <StatusItem
            label="PageSpeed API key"
            value={data.env.psiConfigured ? "Configured" : "Not set"}
            tone={data.env.psiConfigured ? "ok" : "error"}
          />
        </div>
      ) : (
        <div
          role="alert"
          className="flex w-full items-center gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-danger"
        >
          <XCircle aria-hidden="true" className="size-5 shrink-0" />
          <p className="text-sm">
            Failed to reach health endpoint: {fetchError}
          </p>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Fetched server-side from /api/health — reports booleans only, never key
        values.
      </p>
    </div>
  );
}