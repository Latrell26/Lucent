"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface RouteErrorViewProps {
  error: Error & { digest?: string };
  logLabel: string;
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
  secondaryHref: string;
  secondaryLabel: string;
  secondaryIcon: ReactNode;
  align?: "center" | "start";
}

export function RouteErrorView({
  error,
  logLabel,
  title,
  description,
  retryLabel,
  onRetry,
  secondaryHref,
  secondaryLabel,
  secondaryIcon,
  align = "center",
}: RouteErrorViewProps) {
  useEffect(() => {
    console.error(logLabel, error);
  }, [logLabel, error]);

  const isCentered = align === "center";

  return (
    <div
      role="alert"
      className={cn(
        "flex max-w-xl flex-col gap-4 motion-safe:animate-in motion-safe:fade-in-0",
        isCentered
          ? "mx-auto w-full items-center py-12 text-center"
          : "items-start",
      )}
    >
      <span className="inline-flex size-11 items-center justify-center rounded-full bg-danger-bg text-danger">
        <TriangleAlert aria-hidden="true" className="size-5" />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p
          className={cn(
            "mt-2 max-w-prose text-sm text-muted-foreground",
            isCentered && "mx-auto",
          )}
        >
          {description}
        </p>
      </div>
      <div
        className={cn(
          "flex flex-wrap gap-3",
          isCentered && "items-center justify-center",
        )}
      >
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          {retryLabel}
        </button>
        <Link
          href={secondaryHref}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
        >
          {secondaryIcon}
          {secondaryLabel}
        </Link>
      </div>
    </div>
  );
}
