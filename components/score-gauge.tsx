import { scoreTone } from "@/lib/audit-types";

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

const toneText = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
} as const;

export function ScoreGauge({
  value,
  label,
  size = 160,
}: {
  value: number;
  label: string;
  size?: number;
}) {
  const isUnavailable = value < 0;
  const clamped = isUnavailable ? 0 : Math.max(0, Math.min(100, value));
  const tone = scoreTone(clamped);
  const strokeWidth = Math.round(size * 0.07);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="flex flex-col items-center gap-2"
      role="img"
      aria-label={
        isUnavailable
          ? `${label}: N/A (not measured)`
          : `${label}: ${clamped} out of 100, ${toneLabels[tone]}`
      }
    >
      <div className="relative" aria-hidden="true">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-muted"
          />
          {!isUnavailable ? (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              stroke={toneColors[tone]}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          ) : null}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          {isUnavailable ? (
            <span className="text-2xl font-semibold text-muted-foreground">
              N/A
            </span>
          ) : (
            <span className={`text-4xl font-semibold tabular-nums ${toneText[tone]}`}>
              {clamped}
            </span>
          )}
        </div>
      </div>
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
    </div>
  );
}