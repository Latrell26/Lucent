"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { scoreTone, type PsiMetric } from "@/lib/audit-types";

const toneColors = {
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
} as const;

const toneLabels = {
  success: "Good",
  warning: "Needs improvement",
  danger: "Poor",
} as const;

export function SpeedChart({ metrics }: { metrics: PsiMetric[] }) {
  if (metrics.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No PageSpeed lab metrics available for this run.
      </p>
    );
  }

  const data = metrics.map((m) => ({
    ...m,
    tone: scoreTone(m.score),
  }));

  return (
    <div className="min-w-0 w-full">
      <div
        role="img"
        aria-label="PageSpeed lab metrics chart"
        className="h-56 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
            barCategoryGap={12}
          >
            <XAxis
              type="number"
              domain={[0, 100]}
              hide
            />
            <YAxis
              type="category"
              dataKey="label"
              width={152}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as {
                  label: string;
                  value: string;
                  score: number;
                };
                return (
                  <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
                    <p className="font-semibold text-card-foreground">
                      {row.label}
                    </p>
                    <p className="mt-0.5 tabular-nums text-muted-foreground">
                      Score: {row.score} / 100
                      {row.value ? ` · ${row.value}` : ""}
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="score" radius={4} barSize={18}>
              {data.map((entry) => (
                <Cell key={entry.id} fill={toneColors[entry.tone]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="sr-only">
        {metrics.map((m) => (
          <li key={m.id}>
            {m.label}: {m.value} — score {m.score} out of 100 ({toneLabels[scoreTone(m.score)]})
          </li>
        ))}
      </ul>
    </div>
  );
}