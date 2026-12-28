/**
 * Defense-in-depth cards. Each card states a defense mechanism with its
 * concrete on-chain parameter. Reframes the protocol's anti-attack design as
 * a feature — credibility marketing.
 */

const defenses = [
  {
    tag: "anti-sybil · min holding",
    title: "min 0.1% supply",
    body: "to enter the ranking at all, a wallet must hold ≥1,000,000 DCRV (0.1% of 1B). fragmenting a bag into 100 wallets that each fall below this threshold disqualifies all of them.",
  },
  {
    tag: "anti-sybil · time gate",
    title: "1-hour hold time",
    body: "tokens must sit in a wallet for ~1,200 blocks on BNB Chain (≈1 hour) before that wallet is considered eligible. buy-at-trigger / sell-at-claim loops don't qualify.",
  },
  {
    tag: "anti-mev · retroactive snapshot",
    title: "snapshot at block + lookback",
    body: "when a threshold is crossed, a snapshot is requested but only executable 10 blocks later (SmallCurve) or 100 blocks later (LargeCurve). by the time you see the trigger on-chain, the ranking is already decided.",
  },
  {
    tag: "anti-mev · heap rebuild cost",
    title: "fragmentation has a gas tax",
    body: "every new wallet entering the top-100 forces an on-chain heap rebuild. splitting a position into many wallets becomes economically expensive long before it becomes profitable.",
  },
  {
    tag: "accounting · pull pattern",
    title: "pull-based large curve",
    body: "the large curve doesn't push 950 BNB to 20 wallets at once. it publishes a merkle root and lets winners claim. reentrancy attacks, gas griefing, DoS via malicious contracts — all eliminated.",
  },
  {
    tag: "accounting · credit fallback",
    title: "no reward is lost",
    body: "if a push transfer fails (recipient is a contract that reverts, ran out of gas, etc.), the reward is recorded in reclaimable[user] and can be pulled later. liveness preserved without sacrificing the auto-distribution UX.",
  },
  {
    tag: "liveness · safety valve",
    title: "BNB never permanently locked",
    body: "if the protocol becomes inactive for 7 consecutive days (zero deposits from the official pool), an inactivity-gated rescue function lets accumulated BNB be recovered. the mechanism cannot be triggered during normal operation — any swap resets the timer.",
  },
];

export function DefenseInDepth() {
  return (
    <section className="py-10 sm:py-14">
      <span className="eyebrow-dash">Defense in depth</span>
      <h2 className="mt-5 mkt-title max-w-[920px]">
        The obvious attacks are already <span className="text-accent-primary">priced in</span>.
      </h2>
      <p className="mt-5 max-w-3xl text-sm sm:text-[15px] text-text-secondary leading-[1.7]">
        A naive design would be trivially exploitable: split your bag across 100
        wallets, monopolise the top, drain the pool. A reward tied to the
        snapshot block invites flash-loan front-running. We&rsquo;ve considered
        the obvious vectors and built defenses for each — not as marketing
        copy, as cost-imposed friction that makes the attacks unprofitable.
      </p>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
        {defenses.map((d) => (
          <div key={d.title} className="bg-surface p-5 flex flex-col">
            <p className="text-[10px] uppercase tracking-wider text-text-muted">{d.tag}</p>
            <p className="mt-2 mono text-text text-base leading-snug">{d.title}</p>
            <p className="mt-3 text-xs text-text-secondary leading-relaxed">{d.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
