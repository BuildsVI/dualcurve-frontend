import Link from "next/link";
import { StatsGrid } from "./components/StatsGrid";
import { BuyPanel } from "./components/BuyPanel";
import { SmallCurvePanel } from "./components/SmallCurvePanel";
import { LargeCurvePanel } from "./components/LargeCurvePanel";
import { HoldersTable } from "./components/HoldersTable";
import { RoundsList } from "./components/RoundsList";
import { SystemParams } from "./components/SystemParams";
import { Section } from "./components/Section";
import { BuyCTA } from "./components/BuyCTA";

import { CABanner } from "./components/CABanner";
import { YourPosition } from "./components/YourPosition";
import { TheProblem } from "./components/marketing/TheProblem";
import { Mechanism } from "./components/marketing/Mechanism";
import { TheMath } from "./components/marketing/TheMath";
import { DefenseInDepth } from "./components/marketing/DefenseInDepth";
import { Thesis } from "./components/marketing/Thesis";

/**
 * Single-page narrative.
 *
 *   01  hero                — headline + 4 stat squares + CTAs
 *   02  the problem         — why memecoins fail their holders
 *   03  the mechanism       — compact flow diagram
 *   04  the curves          — PROMINENT live charts (the centre of gravity)
 *
 *   ── live · on-chain · in real time ──
 *
 *   05  top holders         — live ranking
 *   06  distribution rounds — small + large rounds history
 *
 *   07  how it works        — 3 numbered steps
 *   08  the math            — two plain worked examples
 *   09  defense in depth    — 6 mechanism cards
 *   10  why it works        — 5 thesis bullets
 *   11  system              — immutable parameters + addresses
 *   12  buy                 — full BuyPanel
 */
export default function Page() {
  return (
    <>
      <Hero />

      <TheProblem />

      <Mechanism />

      <CurvesSection />

      <SectionDivider label="live · on-chain · in real time" />

      <StatsGrid />

      <Section id="holders" title="top holders" meta="live ranking · 30s refresh">
        <HoldersTable topN={12} />
      </Section>

      <Section id="rounds" title="distribution rounds" meta="small + large history">
        <RoundsList />
      </Section>

      <HowItWorks />

      <TheMath />

      <DefenseInDepth />

      <Thesis />

      <Section id="system" title="system" meta="immutable parameters">
        <SystemParams />
      </Section>

      <Section id="buy" title="buy DCRV" meta="BNB → DCRV via uniswap v4">
        <BuyPanel />
      </Section>
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="pt-10 sm:pt-14 pb-2">
      <h1 className="font-display text-[36px] sm:text-[64px] leading-[1.04] tracking-tight text-text max-w-[920px]" style={{ fontWeight: 600 }}>
        A holding game
        <br />
        <span className="text-text-secondary">for people who </span>
        <s
          className="mr-2"
          style={{
            color: "rgba(255,255,255,0.18)",
            textDecorationColor: "#F0B90B",
            textDecorationThickness: "4px",
            textDecorationSkipInk: "none",
          }}
        >
          flip
        </s>
        <br />
        <span style={{ color: "#F0B90B" }}>stay</span>
        <span className="text-text-secondary">.</span>
      </h1>

      <p className="mt-7 max-w-2xl text-sm sm:text-[15px] text-text-secondary leading-[1.7] mono">
        DualCurve is an on-chain coordination project. Every trade pays into
        two reward pools that distribute back to the holders who hold the most,
        for the longest. Two timescales of incentive, one ERC-20, no promises
        beyond the math.
      </p>

      <div className="mt-7 flex flex-wrap items-stretch gap-3">
        <BuyCTA size="md" />
        <Link href="/docs" className="cta-buy cta-buy--ghost inline-flex items-center">
          Read the whitepaper
        </Link>
      </div>

      <div className="mt-4">
        <CABanner />
      </div>

      {/* 4 stat squares directly under the hero */}
      <div className="mt-10 sm:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border">
        <Stat label="Supply" value="1B" unit="DCRV" />
        <Stat label="Tax / buy · sell" value="5% / 5%" accent="primary" />
        <Stat label="Small curve" value="5 BNB" accent="primary" />
        <Stat label="Large curve" value="500 BNB" accent="secondary" />
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: "primary" | "secondary";
}) {
  const valueCls = accent === "primary"
    ? "text-accent-primary"
    : accent === "secondary"
    ? "text-accent-secondary"
    : "text-text";
  return (
    <div className="bg-surface px-5 py-5 sm:py-6">
      <p className="text-[10px] uppercase tracking-wider text-text-muted">{label}</p>
      <p className={`mt-3 sm:mt-4 mono leading-none ${valueCls}`}>
        <span className="text-2xl sm:text-[28px]">{value}</span>
        {unit ? <span className="ml-2 text-[11px] text-text-muted">{unit}</span> : null}
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */

function HowItWorks() {
  const steps = [
    {
      n: "01",
      t: "buy & hold DCRV on BNB",
      d: (
        <>
          every swap on the official DCRV/BNB pool pays a 5% hook fee in BNB.
          there is no tax on regular transfers — only swaps through the
          official pool. fully composable with the rest of DeFi.
        </>
      ),
    },
    {
      n: "02",
      t: "wait for thresholds to fill",
      d: (
        <>
          75% of every fee feeds <span className="text-accent-primary">SmallCurve</span>;
          each time it crosses <span className="mono text-text">5 BNB</span>,
          the protocol pushes BNB pro-rata to the top 100 holders. 25% feeds{" "}
          <span className="text-accent-secondary">LargeCurve</span>; each time
          it crosses <span className="mono text-text">500 BNB</span>, the top 20
          holders get a merkle round to claim for 30 days.
        </>
      ),
    },
    {
      n: "03",
      t: "receive BNB directly",
      d: (
        <>
          SmallCurve pushes BNB to your wallet automatically via a low-gas call;
          failed pushes are saved as a pull-claim. LargeCurve gives you a merkle
          proof to claim manually. distributions stop the moment you fall out
          of the top — accumulating supply early is what compounds the return.
        </>
      ),
    },
  ];
  return (
    <section className="py-10 sm:py-14 space-y-6">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <span className="eyebrow-dash">How it works</span>
          <h2 className="mt-5 mkt-title">Three steps. No surprises.</h2>
        </div>
        <Link
          href="/docs"
          className="text-[11px] uppercase tracking-wider text-text-secondary hover:text-accent-primary whitespace-nowrap"
        >
          Full whitepaper →
        </Link>
      </div>
      <ol className="space-y-4 mt-2">
        {steps.map((s) => (
          <li key={s.n} className="grid grid-cols-[auto_1fr] gap-4 items-start">
            <span className="step-num">{s.n}</span>
            <div className="pt-1">
              <p className="text-sm text-text">{s.t}</p>
              <p className="mt-1.5 text-xs sm:text-[14px] text-text-secondary leading-[1.7] max-w-3xl">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */

function SectionDivider({ label }: { label: string }) {
  return (
    <div className="py-10 sm:py-12 flex items-center gap-4">
      <div className="flex-1 border-t border-dashed border-border" />
      <span className="text-[10px] uppercase tracking-wider text-accent-primary shrink-0">
        // {label}
      </span>
      <div className="flex-1 border-t border-dashed border-border" />
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */

/**
 * The curves section is the centre of gravity of the whole page. Bigger
 * marketing-style header, more vertical air, two prominent live panels, and a
 * "buy DCRV" rail tying volume → distributions → holders.
 */
function CurvesSection() {
  return (
    <section id="curves" className="scroll-mt-20 py-14 sm:py-20 border-y border-border bg-gradient-to-b from-transparent via-surface/30 to-transparent">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <span className="eyebrow-dash">The curves</span>
          <h2 className="mt-5 mkt-title-lg max-w-[920px]">
            Where the redistribution happens.
          </h2>
          <p className="mt-5 max-w-3xl text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
            Two engines, two timescales.{" "}
            <span className="text-accent-primary">SmallCurve</span> fires fast
            and pays the top 100 every 5 BNB.{" "}
            <span className="text-accent-secondary">LargeCurve</span> fires
            rarely and pays the top 20 every 500 BNB. Both run live,
            on-chain, every block.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-[10px] uppercase tracking-wider text-text-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-primary animate-blink" />
          Live data
        </div>
      </div>

      {/* Your position — connect wallet to see balance/rank/eligibility */}
      <div className="mt-7 sm:mt-9">
        <YourPosition />
      </div>

      <div className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <SmallCurvePanel />
        <LargeCurvePanel />
      </div>

      <div className="mt-6 sm:mt-7 border border-border bg-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-text">Every swap feeds these curves.</p>
          <p className="text-[11px] text-text-secondary leading-snug">
            More volume → more frequent distributions to holders. That&rsquo;s the loop.
          </p>
        </div>
        <BuyCTA size="sm" />
      </div>
    </section>
  );
}
