import { BuyCTA } from "../BuyCTA";

/**
 * Opening "problem" hook — direct, plain-English statement of the unfairness
 * in standard memecoins, which DCRV's mechanism flips.
 */
export function TheProblem() {
  return (
    <section className="py-10 sm:py-14">
      <span className="eyebrow-dash">The problem</span>

      <h2 className="mt-5 mkt-title max-w-[920px]">
        In most memecoins,
        <br />
        <span className="text-text-secondary">only the people who </span>
        <span className="text-warn">sell first</span>
        <span className="text-text-secondary"> win.</span>
      </h2>

      <div className="mt-6 max-w-3xl space-y-3.5 text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
        <p>
          Early buyers extract value from later buyers. The only thing the
          mechanics reward is being fast on the exit. If you hold, you get
          nothing for it — you just become the bag for the next round of
          sellers.
        </p>
        <p>
          DCRV flips that. Every swap pays a 5% tax in BNB, and that BNB gets
          routed straight back to the people still holding the token. Sellers
          fund the holders. The longer you stay, the larger your stake, the
          more rounds you collect from.
        </p>
        <p className="text-text">
          On-chain math, open source, no team in the middle.
        </p>
      </div>

      <div className="mt-6">
        <BuyCTA size="md" />
      </div>
    </section>
  );
}
