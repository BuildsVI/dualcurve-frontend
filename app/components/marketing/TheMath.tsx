import { BuyCTA } from "../BuyCTA";

/**
 * Plain-English worked examples of what a holder would actually receive.
 * No formula box, no jargon. The micro-print at the bottom mentions that
 * shares are proportional, but the heavy lifting is the two examples.
 */
export function TheMath() {
  return (
    <section className="py-10 sm:py-14">
      <span className="eyebrow-dash">The math, in plain words</span>
      <h2 className="mt-5 mkt-title max-w-[920px]">
        What you actually get for holding.
      </h2>
      <p className="mt-5 max-w-3xl text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
        The bigger your share of the top, the bigger your slice of every
        distribution. Two concrete examples, using DCRV&rsquo;s real parameters.
      </p>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Example
          tag="small curve · top 100"
          accent="primary"
          assumption={
            <>
              you own <span className="text-text">2,000,000 DCRV</span> (0.2% of
              supply). that lands you somewhere mid-table inside the top 100,
              which collectively holds ~620M DCRV.
            </>
          }
          result={
            <>
              every time SmallCurve fills <span className="text-text mono">10 BNB</span>,
              you get roughly{" "}
              <span className="text-accent-primary mono">0.0322 BNB</span>.
              at ~3–4 rounds/day at $250k volume, that&rsquo;s around{" "}
              <span className="text-text mono">0.10–0.14 BNB per day</span>{" "}
              dripping into your wallet — automatically.
            </>
          }
        />
        <Example
          tag="large curve · top 20"
          accent="secondary"
          assumption={
            <>
              you own <span className="text-text">50,000,000 DCRV</span> (5% of
              supply). that puts you inside the top 20, which collectively holds
              ~400M DCRV (40% of supply).
            </>
          }
          result={
            <>
              when LargeCurve fires its <span className="text-text mono">950 BNB</span>{" "}
              round, your share is roughly{" "}
              <span className="text-accent-secondary mono">118.75 BNB</span>,
              claimable in a single transaction within a 30-day window.
              one event can be worth months of SmallCurve drips.
            </>
          }
        />
      </div>

      <p className="mt-6 text-[11px] text-text-muted max-w-3xl leading-relaxed">
        // numbers depend on real protocol volume and how supply ends up
        distributed — DCRV pays only what flows through it. shares are{" "}
        <span className="text-text-secondary">proportional</span> to balance
        inside the top: holding twice as much earns twice as much. the formula
        and full economic analysis live in the{" "}
        <a href="/docs" className="text-text-secondary hover:text-text underline-offset-2 underline decoration-text-faint">
          whitepaper
        </a>
        .
      </p>

      <div className="mt-7">
        <BuyCTA size="md" />
      </div>
    </section>
  );
}

function Example({
  tag,
  accent,
  assumption,
  result,
}: {
  tag: string;
  accent: "primary" | "secondary";
  assumption: React.ReactNode;
  result: React.ReactNode;
}) {
  const dot = accent === "primary" ? "text-accent-primary" : "text-accent-secondary";
  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <span className={dot}>■</span>
        <p className="text-xs uppercase tracking-wider text-text">{tag}</p>
      </div>
      <p className="mt-4 text-xs sm:text-sm text-text-secondary leading-relaxed">
        <span className="text-text-muted">assumption · </span>
        {assumption}
      </p>
      <p className="mt-4 text-xs sm:text-sm text-text leading-relaxed border-t border-border/60 pt-4">
        <span className="text-text-muted">you receive · </span>
        {result}
      </p>
    </div>
  );
}
