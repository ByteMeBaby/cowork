import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Radio, Sparkles, Waves } from "lucide-react";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-12 px-6 py-16">
      {/* Hero */}
      <section className="flex flex-col items-start gap-6">
        <span className="inline-flex items-center gap-2 rounded-full border border-border-strong/50 bg-surface-2 px-3 py-1 text-xs font-medium text-muted-foreground">
          <span
            aria-hidden
            className="inline-block h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]"
          />
          A measurement tool, not a dashboard
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Antenna patterns,
          <br />
          <span className="text-muted-foreground">finally readable.</span>
        </h1>
        <p className="max-w-xl text-base text-muted-foreground">
          co-work is a quiet, dense, RF-engineer-first workspace for browsing,
          comparing, and combining antenna radiation patterns. Drive the table
          from chat. Compare two MSI files in one sentence. See the half-power
          ring without squinting.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Link
            to="/antenna-patterns"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            Open the pattern library
            <ArrowRight className="size-3.5" strokeWidth={2.25} />
          </Link>
          <span className="text-xs text-muted-foreground">
            or press <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px]">Tab</kbd>
          </span>
        </div>
      </section>

      {/* Feature row */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <FeatureCard
          icon={Radio}
          title="Pattern library"
          body="One dense table. Sort, filter, select two for compare or combine. Client-side filtering, no pagination dance."
        />
        <FeatureCard
          icon={Waves}
          title="Polar charts"
          body="Custom-rendered SVG with smooth splines, soft glow, half-power ring, and a hover scrubber. 0° at top, clockwise — the way RF expects."
        />
        <FeatureCard
          icon={Sparkles}
          title="Ask Alice"
          body="A chat assistant that calls real tools — compare patterns by name, look up model specs, or filter the table from a token."
        />
      </section>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  body: string;
}

function FeatureCard({ icon: Icon, title, body }: FeatureCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:bg-surface-2">
      <div className="mb-3 inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-primary">
        <Icon className="size-4" strokeWidth={1.75} />
      </div>
      <h3 className="text-sm font-semibold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {body}
      </p>
    </div>
  );
}
