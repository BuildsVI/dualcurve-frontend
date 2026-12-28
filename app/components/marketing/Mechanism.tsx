import Link from "next/link";

/**
 * "The mechanism" section. Matches the reference screenshot exactly:
 *   - eyebrow-dash green label
 *   - sentence-case headline
 *   - intro paragraph with green key terms inline
 *   - the flow diagram: ON SWAP → FEE ROUTER ─( 75% / 25% )─→ SMALL / LARGE
 *     with colored output boxes (green for Small, orange for Large)
 *   - a tax-only-on-official-pool note below
 *   - an autonomy paragraph below the diagram with an inline "Read the
 *     technical paper" link in green
 */
export function Mechanism() {
  return (
    <section className="py-10 sm:py-14">
      <span className="eyebrow-dash">The mechanism</span>

      <h2 className="mt-5 mkt-title">Every swap feeds two engines.</h2>

      <p className="mt-5 max-w-3xl text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
        A <span className="text-accent-primary">5% tax on every buy and sell</span> routes
        through a fee router contract. The router splits incoming BNB between
        two reward pools that run on completely different timescales:
      </p>

      <FlowDiagram />

      <p className="mt-7 max-w-3xl text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
        Once deployed, the token, hook, and fee router are{" "}
        <span className="text-text font-medium">fully renounced</span> — the tax
        rate, the split, and the math are immutable forever. The two distributors
        retain a single permissioned function: an{" "}
        <span className="text-text">inactivity-gated safety valve</span> that
        prevents BNB from being permanently stranded if the protocol stops
        receiving deposits for 7 consecutive days. The safety valve cannot be
        triggered during normal operation — any swap on the official pool resets
        the timer.{" "}
        <Link href="/docs" className="text-accent-primary hover:underline underline-offset-2">
          Read the technical paper
        </Link>{" "}
        for the full architecture.
      </p>
    </section>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */

function FlowDiagram() {
  return (
    <div className="mt-7 panel px-5 sm:px-7 py-7 sm:py-9 overflow-x-auto">
      <div className="min-w-[680px] sm:min-w-0">
        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-4 sm:gap-5">
          <Box
            topLabel="On swap"
            value="5% tax"
            subtitle="buy or sell"
          />
          <Arrow />
          <Box
            topLabel="Fee router"
            value="splits BNB"
            subtitle="75 / 25"
          />
          <SplitArrows />
          <div className="grid grid-cols-1 gap-3">
            <Box
              topLabel="Small curve"
              value="10 BNB"
              valueAccent="primary"
              subtitle="→ top 100 · push"
              accent="primary"
            />
            <Box
              topLabel="Large curve"
              value="950 BNB"
              valueAccent="secondary"
              subtitle="→ top 20 · claim"
              accent="secondary"
            />
          </div>
        </div>

        {/* Separator + caption */}
        <div className="mt-7 pt-4 border-t border-border/80">
          <p className="text-center text-[10px] sm:text-[11px] text-text-muted">
            Tax is collected only on the official Uniswap V4 pool ·{" "}
            <span className="text-text-secondary">direct wallet transfers are tax-free</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function Box({
  topLabel,
  value,
  subtitle,
  accent,
  valueAccent,
}: {
  topLabel: string;
  value: string;
  subtitle: string;
  accent?: "primary" | "secondary";
  valueAccent?: "primary" | "secondary";
}) {
  const borderCls = accent === "primary"
    ? "border-accent-primary"
    : accent === "secondary"
    ? "border-accent-secondary"
    : "border-border-active";
  const bgCls = accent === "primary"
    ? "bg-accent-primary/[0.06]"
    : accent === "secondary"
    ? "bg-accent-secondary/[0.06]"
    : "bg-surface-elevated";
  const valueCls = valueAccent === "primary"
    ? "text-accent-primary"
    : valueAccent === "secondary"
    ? "text-accent-secondary"
    : "text-text";
  return (
    <div className={`border ${borderCls} ${bgCls} px-3 sm:px-4 py-4 sm:py-5 text-center`}>
      <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-text-muted">{topLabel}</p>
      <p className={`mt-2.5 mono text-lg sm:text-[20px] leading-none ${valueCls}`}>
        {value}
      </p>
      <p className="mt-2.5 text-[10px] text-text-muted">{subtitle}</p>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex items-center justify-center">
      <span aria-hidden className="mono text-text-muted text-xl sm:text-2xl select-none">→</span>
    </div>
  );
}

function SplitArrows() {
  return (
    <div className="flex flex-col justify-center gap-4 sm:gap-5 px-1">
      <div className="flex items-center gap-1.5">
        <span className="mono text-[10px] text-accent-primary">75%</span>
        <span aria-hidden className="mono text-accent-primary text-base leading-none select-none">→</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="mono text-[10px] text-accent-secondary">25%</span>
        <span aria-hidden className="mono text-accent-secondary text-base leading-none select-none">→</span>
      </div>
    </div>
  );
}
