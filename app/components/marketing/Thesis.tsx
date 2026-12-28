import { BuyCTA } from "../BuyCTA";

/**
 * The bullish thesis as 4 punchy bullet cards. Frames DualCurve as a
 * positive feedback loop, not zero-sum extraction.
 */

const points: Array<{ k: string; title: string; body: React.ReactNode }> = [
  {
    k: "01",
    title: "sell pressure becomes the protocol's fuel",
    body: (
      <>
        every sell taxes 5%. most of that goes back to the people who didn&rsquo;t
        sell. sellers aren&rsquo;t just losing position — they&rsquo;re funding
        the people who kept theirs. the <em className="text-text">exit door has
        a turnstile</em> that pays the people staying in the room.
      </>
    ),
  },
  {
    k: "02",
    title: "holding becomes competitive, not passive",
    body: (
      <>
        holding isn&rsquo;t just &ldquo;don&rsquo;t sell&rdquo;. it&rsquo;s about <em className="text-text">ranking</em>.
        are you in the top 100? are you climbing toward the top 20? every other
        holder&rsquo;s behavior affects your position. the leaderboard creates a
        game where the optimal move is to <span className="text-text">accumulate</span>,
        not flip.
      </>
    ),
  },
  {
    k: "03",
    title: "volume compounds rewards which incentivizes holding",
    body: (
      <>
        more volume → more tax → bigger pool → bigger payouts → stronger reason
        to hold → fewer sells → higher floor → more confident buying → more volume.
        the loop isn&rsquo;t infinite, but it&rsquo;s self-reinforcing in normal
        conditions.
      </>
    ),
  },
  {
    k: "04",
    title: "the large curve is asymmetric upside, baked in",
    body: (
      <>
        every BNB that lands in the large pool is a deferred claim. you
        don&rsquo;t know when it triggers. you don&rsquo;t know exactly how big
        it gets. but if you&rsquo;re in the top 20 when it does, the payout can{" "}
        <em className="text-text">dwarf months of small-curve drips</em>. that
        asymmetry is rare in token mechanics — usually the home run lives
        outside the protocol. here it lives inside it.
      </>
    ),
  },
  {
    k: "05",
    title: "no team unlocks, no extractive design",
    body: (
      <>
        there is no team allocation that vests later and dumps. there is no VC
        cap table with a 6-month cliff. the only outflows from the protocol are
        rewards back to holders. everything that enters, returns.
      </>
    ),
  },
];

export function Thesis() {
  return (
    <section className="py-10 sm:py-14">
      <span className="eyebrow-dash">Why it works</span>
      <h2 className="mt-5 mkt-title max-w-[920px]">
        The loop that <span className="text-accent-secondary">pays itself</span>.
      </h2>
      <p className="mt-5 max-w-3xl text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
        Most token mechanics are zero-sum games dressed up as financial products.
        DCRV is a positive feedback loop between trading activity and holder
        retention — five mechanics, one direction.
      </p>

      <ol className="mt-6 space-y-3">
        {points.map((p) => (
          <li
            key={p.k}
            className="grid grid-cols-[auto_1fr] gap-4 sm:gap-5 items-start panel p-5"
          >
            <span className="mono text-text-muted text-xs pt-0.5">→ {p.k}</span>
            <div>
              <p className="text-sm sm:text-base text-text leading-snug">{p.title}</p>
              <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed">{p.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <BuyCTA size="lg" />
        <span className="text-[11px] text-text-muted">
          // every block accumulated early is a slot in future distributions
        </span>
      </div>
    </section>
  );
}
