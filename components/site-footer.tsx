import Link from "next/link";

const showSystemStatus = process.env.NODE_ENV !== "production";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground">
          Lucent — Clear answers for your website&apos;s search health.
        </p>
        {showSystemStatus ? (
          <Link
            href="/health"
            className="inline-flex min-h-[44px] items-center rounded-md px-2 text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            System status
          </Link>
        ) : null}
      </div>
    </footer>
  );
}
