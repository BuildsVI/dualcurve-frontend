import type { Metadata } from "next";
import Link from "next/link";
import { BuyCTA } from "../components/BuyCTA";

export const metadata: Metadata = {
  title: "dualcurve — whitepaper v0.1",
  description:
    "Technical specification, security model, and known limitations of the DualCurve dual-curve reward protocol.",
};

/**
 * /docs — DualCurve whitepaper.
 *
 * Adapted from the v0.1 draft, with all numbers and architectural decisions
 * updated to match the final on-chain implementation. Key corrections:
 *   - Symbol DCT → DCRV
 *   - SmallCurve top 50 → top 100, threshold 5 BNB (unchanged)
 *   - LargeCurve top 10 → top 20, threshold 750 BNB → 500 BNB
 *   - Hold-time 6h → 1h (1,800 blocks)
 *   - Ranking architecture: off-chain indexer → on-chain Solady min-heap
 *   - Removed the 24h dispute window (not present in the deployed design)
 *   - LargeCurve claims: still merkle-based, but tree is built on-chain by
 *     the LargeCurveAccumulator at execute time
 */
export default function DocsPage() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10">
      <Toc />

      <article className="max-w-[760px] space-y-10 text-sm leading-relaxed text-text-secondary">
        <header className="space-y-3">
          <p className="label">whitepaper · v0.1 · draft</p>
          <h1 className="text-2xl sm:text-3xl tracking-tight text-text">
            DualCurve: a two-threshold reward protocol for coordinated holding
          </h1>
          <p className="text-text-secondary text-sm">
            Technical specification, security model, and known limitations.
          </p>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-border border border-border text-[11px] mt-4">
            <Meta k="version" v="0.1 (draft)" />
            <Meta k="target chain" v="BNB Chain mainnet" />
            <Meta k="token" v="DCRV · 1B fixed supply" />
          </dl>
        </header>

        <Block id="00-abstract" num="00" title="Abstract">
          <p>
            We describe <em className="text-text">DualCurve</em>, an experimental
            protocol for redistributing trading-fee revenue back to token holders
            through two distinct reward pools running on different timescales.
            The protocol applies a 5% hook fee on every swap routed through the
            official DCRV/BNB Uniswap v4 pool — taken on both buys and sells.
            Collected BNB is split 75 / 25 between a{" "}
            <span className="text-accent-primary">SmallCurveDistributor</span>{" "}
            — which fires automatically each time it accumulates 5 BNB and
            pushes the proceeds pro-rata to the top 100 eligible holders — and
            a <span className="text-accent-secondary">LargeCurveAccumulator</span>{" "}
            — which collects up to 500 BNB before opening a merkle-based claim
            window for the top 20 holders.
          </p>
          <p>
            The design separates the ERC-20 contract from all reward logic: the
            token itself is a clean, composable ERC-20 with no transfer hooks,
            while tax enforcement lives exclusively inside the v4 hook. Holder
            ranking is maintained <em className="text-text">on-chain</em> via a
            bounded Solady min-heap with no privileged operator. The protocol is
            designed to be deployed and renounced; once initialised there is no
            upgrade path.
          </p>
        </Block>

        <Block id="01-motivation" num="01" title="Motivation">
          <p>
            Standard fee-on-transfer tokens collect taxes inside{" "}
            <code className="mono text-text">_transfer</code>, applying a
            deduction to every token movement. While operationally simple, this
            has well-documented drawbacks: composability breaks with most DeFi
            primitives (lending vaults, bridges, AMMs without tax-aware
            integrations), and the tax fires on flows that have no semantic
            relationship to <em className="text-text">trading</em> — wallet
            rebalancing, multisig operations, contract-to-contract calls.
          </p>
          <p>Holder-reward mechanisms in existing tokens tend to suffer from one or more of:</p>
          <ul className="list-none space-y-1.5 mt-2 ml-1">
            {[
              "linear distribution to all holders, including stale wallets and dust accounts, which dilutes returns to active participants",
              "push distribution with unbounded recipient lists, opening DoS via malicious smart-contract recipients",
              "mutable parameters controlled by privileged roles, creating regulatory and trust overhead",
              "a single timescale — either frequent micro-payouts or one jackpot event, but not both",
            ].map((t, i) => (
              <li key={i} className="flex gap-2 text-text-secondary">
                <span className="text-text-muted shrink-0">▸</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3">
            DualCurve addresses these by (i) isolating tax logic to a single
            venue (the official Uniswap v4 pool), keeping the ERC-20 minimal and
            composable; (ii) bounding rewards to a small number of top holders,
            making distribution accounting tractable; (iii) combining two
            timescales — frequent automatic distribution and rare claim-based
            jackpot — in a single coordinated system; and (iv) renouncing
            ownership after configuration so that no party can modify
            parameters post-launch.
          </p>
        </Block>

        <Block id="02-arch" num="02" title="Protocol architecture">
          <p>
            The system is partitioned into seven contracts with strictly scoped
            responsibilities. No contract holds knowledge it does not need;
            failure in any single component does not cascade.
          </p>
          <AsciiBox>{ARCH_DIAGRAM}</AsciiBox>

          <Subblock id="2-1" t="DualCurveToken.sol">
            <p>
              The token is intentionally minimal. It extends OpenZeppelin{" "}
              <code className="mono text-text">ERC20</code> and{" "}
              <code className="mono text-text">Ownable</code>, mints a fixed
              supply of 1,000,000,000 DCRV to the deployer at construction, and
              exposes one additional function:{" "}
              <code className="mono text-text">setHolderRanking</code>, which
              wires the token to the on-chain ranking module exactly once.
            </p>
            <p>
              The only override on{" "}
              <code className="mono text-text">_update</code> is a single
              forwarding call to{" "}
              <code className="mono text-text">HolderRanking.onBalanceChange</code>{" "}
              after the standard ERC-20 update completes. There is no tax inside
              the token — the protocol fee lives exclusively in the v4 hook.
              The token remains fully composable with the rest of DeFi.
            </p>
          </Subblock>

          <Subblock id="2-2" t="DualCurveHook.sol (Uniswap v4)">
            <p>
              The hook is the only place where DCRV-specific tax logic exists.
              It implements{" "}
              <code className="mono text-text">beforeSwap</code> and{" "}
              <code className="mono text-text">afterSwap</code> against the
              Uniswap v4 PoolManager and applies the tax exclusively to swaps
              routed through the official pool.
            </p>
            <ul className="space-y-1.5 mt-2 ml-1">
              {[
                "afterSwap skims 5% of the output BNB on sells (DCRV → BNB) using AFTER_SWAP_RETURNS_DELTA.",
                "beforeSwap skims 5% of the input BNB on buys (BNB → DCRV) via BeforeSwapDelta(deltaSpecified > 0) + poolManager.take.",
                "the hook address must encode the four permission bits BEFORE_SWAP | BEFORE_SWAP_RETURNS_DELTA | AFTER_SWAP | AFTER_SWAP_RETURNS_DELTA (0xCC), mined via CREATE2 salt search.",
              ].map((t, i) => (
                <li key={i} className="flex gap-2 text-text-secondary">
                  <span className="text-text-muted shrink-0">▸</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <Callout label="v4-specific note">
              Uniswap v4 uses delta accounting rather than direct ERC-20
              transfers during callbacks. The hook does not move tokens via{" "}
              <code className="mono text-text">transfer</code>; it settles
              deltas with the PoolManager via{" "}
              <code className="mono text-text">poolManager.take</code> for BNB
              skimmed from each leg.
            </Callout>
          </Subblock>

          <Subblock id="2-3" t="FeeRouter.sol">
            <p>
              The router exists to keep splitting logic out of the hook. It
              receives BNB via{" "}
              <code className="mono text-text">routeFees()</code> (and a fallback{" "}
              <code className="mono text-text">receive()</code>), divides the
              incoming amount by the configured ratio (default{" "}
              <span className="mono text-text">7500 / 2500</span>), and forwards
              to the two curve contracts. Integer-division dust always goes to{" "}
              <span className="text-accent-secondary">LargeCurve</span> so that{" "}
              <span className="text-accent-primary">SmallCurve</span>&rsquo;s
              accounting (which has its own dust handling) is not disturbed.
            </p>
          </Subblock>

          <Subblock id="2-4" t="SmallCurveDistributor.sol">
            <p>
              The small curve accumulates BNB up to a threshold of{" "}
              <span className="mono text-text">5 BNB</span>. When{" "}
              <code className="mono text-text">deposit</code> causes the running
              balance to cross the threshold, the contract requests a snapshot
              from <code className="mono text-text">SnapshotManager</code>{" "}
              with a 10-block lookback. After the lookback elapses, anyone can
              call <code className="mono text-text">executeDistribution</code>{" "}
              which reads the snapshot (top 100 holders, hold-time filtered),
              computes reward<sub>i</sub> ={" "}
              <em>pool × (balance<sub>i</sub> / sum_balances)</em>, and pushes
              BNB to each recipient with{" "}
              <code className="mono text-text">call&#123;value: r, gas: 30_000&#125;</code>.
            </p>
            <p>
              Failed pushes (malicious receiver contracts, gas grief, etc.) do
              not block the loop: the unsent share lands in the{" "}
              <code className="mono text-text">reclaimable</code> mapping and the
              user can pull it later via{" "}
              <code className="mono text-text">claimReclaimable</code>. The gas
              limit on the push transfer is what keeps the loop bounded.
            </p>
          </Subblock>

          <Subblock id="2-5" t="LargeCurveAccumulator.sol">
            <p>
              The large curve uses a fundamentally different distribution model.
              Push distribution at 500 BNB thresholds is operationally fragile
              (any failure mode is consequential), so we use a pull-based
              merkle-claim pattern:
            </p>
            <ul className="space-y-1.5 mt-2 ml-1">
              {[
                "BNB accumulates via deposit() from the FeeRouter.",
                "When the accumulated balance reaches 500 BNB, anyone can call requestDistribution which arms a 100-block lookback.",
                "After the lookback, anyone can call executeDistribution; the contract reads the top-20 snapshot, computes per-holder shares, builds the merkle tree on-chain using OpenZeppelin Hashes.commutativeKeccak256, and stores the root + total + 30-day deadline in a new Round.",
                "Eligible winners call claim(roundId, amount, proof) with a merkle proof of inclusion.",
                "Claims remain open for 30 days; unclaimed funds are swept by anyone via sweepExpired(roundId) which returns the unclaimed BNB to SmallCurve.receiveSurplus(), re-feeding the small curve.",
              ].map((t, i) => (
                <li key={i} className="flex gap-2 text-text-secondary">
                  <span className="text-text-muted shrink-0">▸</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <Callout label="merkle tree on-chain">
              Unlike many merkle-airdrop designs, DualCurve builds the tree
              <em className="text-text"> on-chain</em> from the snapshot, not
              from a root submitted off-chain. There is no operator and no
              dispute window — the root is a deterministic function of the
              snapshot, which is itself derived from on-chain balances.
            </Callout>
          </Subblock>

          <Subblock id="2-6" t="HolderRanking.sol">
            <p>
              The ranking is maintained <em className="text-text">on-chain</em>{" "}
              as a bounded min-heap of size 100 (using Solady{" "}
              <code className="mono text-text">MinHeapLib</code>) keyed by
              encoded balance. Each entry packs the balance in the upper 96 bits
              and the address in the lower 160 bits, so the heap root is always
              the lowest balance in the top 100, enabling O(log N) insertion
              and O(1) threshold comparison.
            </p>
            <p>
              On every token transfer the token calls{" "}
              <code className="mono text-text">HolderRanking.onBalanceChange</code>.
              When an existing top-100 holder&rsquo;s balance changes the heap
              array is rebuilt with the updated entry (O(N log N), N=100). Entries
              dropping below 0.1% of supply leave the heap; new entries enter
              only if they exceed the current minimum.
            </p>
          </Subblock>

          <Subblock id="2-7" t="SnapshotManager.sol">
            <p>
              The snapshot manager is the anti-frontrun gate. Both curve
              contracts request snapshots through it. A request stores the
              earliest block at which it can be executed (current block +
              lookback). When executed it reads the live ranking, intersects
              with hold-time-eligible holders, and stores an immutable snapshot
              record.
            </p>
            <p>
              Critically: the snapshot used by an executing distribution is the
              one materialised <em className="text-text">at execute time</em>,
              not at request time. The lookback enforces that any attempt to
              manipulate the ranking right before the distribution is visible
              on-chain for{" "}
              <span className="mono text-text">10 / 100</span>{" "}
              blocks (SmallCurve / LargeCurve respectively) and can be
              front-run by an honest executor.
            </p>
          </Subblock>
        </Block>

        <Block id="03-rewards" num="03" title="Reward mechanics">
          <Subblock id="3-1" t="Distribution formula">
            <p>For both curves, the reward to recipient <em>i</em> in a given round is:</p>
            <Equation>
              reward<sub>i</sub> = P · ( b<sub>i</sub> / Σ b<sub>j</sub> )
            </Equation>
            <p>
              where <em>P</em> = pool size at execute time, <em>b<sub>i</sub></em> =
              balance of recipient <em>i</em> at the snapshot block, and the
              sum runs over eligible recipients (top 100 for SmallCurve, top 20
              for LargeCurve). The formula is identical between curves; only
              the recipient set differs.
            </p>
            <p>
              This is proportional, not flat. A holder with twice the balance
              of another receives twice the reward. Flat distribution would
              incentivise Sybil fragmentation; proportional distribution makes
              fragmentation neutral at best and costly at worst (gas overhead).
            </p>
          </Subblock>

          <Subblock id="3-2" t="Cadence analysis">
            <p>
              Round frequency is volume-dependent. The expected time-to-fire is:
            </p>
            <Equation>T<sub>fire</sub> = threshold / ( V<sub>swap</sub> · 0.05 · curve_share )</Equation>
            <p>where V<sub>swap</sub> is daily swap volume in BNB terms.</p>
            <Table
              cols={["daily volume", "small fires every", "large fires every"]}
              rows={[
                ["$50,000  (~20 BNB)",   "~6.7 hours", "~333 days"],
                ["$250,000 (~100 BNB)",  "~1.3 hours", "~67 days"],
                ["$1,000,000 (~400 BNB)", "~20 minutes", "~17 days"],
                ["$5,000,000 (~2,000 BNB)", "~4 minutes", "~3.3 days"],
              ]}
            />
            <p className="mt-2">
              The asymmetry is intentional. At realistic mid-cap volumes the
              small curve provides hourly-to-multi-hourly feedback while the
              large curve remains a multi-week event. The two timescales
              coexist without one dominating the other.
            </p>
          </Subblock>
        </Block>

        <Block id="04-mev" num="04" title="Anti-Sybil & anti-MEV">
          <Subblock id="4-1" t="Sybil resistance">
            <p>
              The naive attack against a top-N ranking is fragmentation: split
              a large holding across many wallets to occupy multiple positions
              simultaneously. DualCurve deploys three independent defenses:
            </p>
            <ul className="space-y-2 mt-2 ml-1">
              <li className="flex gap-2">
                <span className="text-text-muted shrink-0">▸</span>
                <span>
                  <strong className="text-text">Minimum holding threshold (0.1% supply).</strong>{" "}
                  A wallet must hold at least 1,000,000 DCRV (0.1% of 1B
                  supply) to be considered for the ranking at all. Fragmenting
                  100M DCRV (10% supply) into 100 wallets of 1M each is the
                  cleanest path, but every fragment now competes for one slot
                  against the consolidated position the original wallet would
                  have occupied.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-text-muted shrink-0">▸</span>
                <span>
                  <strong className="text-text">Minimum holding time (~1 hour).</strong>{" "}
                  A wallet must hold its tokens for at least 1,800 blocks on
                  Base (≈ 1 hour) before becoming eligible. Same-block
                  fragmentation right before a snapshot does not qualify; the
                  attacker must hold patiently.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-text-muted shrink-0">▸</span>
                <span>
                  <strong className="text-text">Gas-imposed friction.</strong>{" "}
                  The on-chain heap rebuilds at every state change touching the
                  top-100. Each fragmentation transfer pays gas and triggers a
                  heap re-fold. The combination with the 0.1% gate makes
                  fragmentation require meaningful capital with no proportional
                  benefit.
                </span>
              </li>
            </ul>
            <p className="mt-3">
              These defenses do not eliminate Sybil under arbitrary attacker
              budget — they raise the cost above the expected reward. A formal
              attacker break-even is given in §6.
            </p>
          </Subblock>

          <Subblock id="4-2" t="MEV resistance">
            <p>
              The primary MEV concern is front-running the trigger: an attacker
              observes the small curve approaching threshold and (a) buys a
              large position immediately before the trigger to be included in
              the snapshot, or (b) uses a flash loan to temporarily inflate
              balance during the snapshot block.
            </p>
            <p>
              Both are blocked by the retroactive snapshot mechanism. When a
              trigger fires at block <em>B</em>, the snapshot used is taken at
              block <em>B + lookback</em>{" "}
              (10 for SmallCurve, 100 for LargeCurve). By the time the
              <code className="mono text-text"> execute</code> transaction can
              land, the request was already armed N blocks earlier, and any
              flash-loan strategy must hold the inflated balance across the
              entire lookback window — which atomically defeats the purpose of
              the flash loan.
            </p>
          </Subblock>

          <Subblock id="4-3" t="Known limits">
            <p>We make no claim that DualCurve is unbreakable:</p>
            <ul className="space-y-1.5 mt-2 ml-1">
              {[
                "Long-horizon Sybil: an attacker holding multiple wallets for >1h each, each above 0.1% supply, can occupy multiple top-100 slots. Requires meaningful capital but is not infeasible.",
                "Whale dominance: nothing prevents a small group from holding the majority of top-20 supply by simply buying enough.",
                "Coordination off-chain: a group could agree to hold and split rewards off-chain; indistinguishable from organic behavior.",
                "Bridge / wrapper interactions: tokens wrapped by a third-party bridge may not appear in the holder ranking even though they represent the same underlying position.",
              ].map((t, i) => (
                <li key={i} className="flex gap-2"><span className="text-text-muted shrink-0">▸</span><span>{t}</span></li>
              ))}
            </ul>
          </Subblock>
        </Block>

        <Block id="05-ranking" num="05" title="On-chain ranking trade-offs">
          <p>
            The HolderRanking module is the most contentious architectural
            decision. The alternatives considered were:
          </p>
          <Table
            cols={["approach", "pros", "cons"]}
            rows={[
              ["fully off-chain (indexer + merkle root)", "cheap to operate; ranking flexible", "trusted root submitter; liveness coupled to indexer; dispute window UX"],
              ["fully on-chain  (chosen)", "trustless; atomic with distribution; no operator", "O(log N) writes per balance-changing transfer; gas cost on heap rebuilds"],
            ]}
          />
          <p>
            We chose fully on-chain. The bounded heap size of 100 keeps the
            worst-case rebuild at roughly N log N ≈ 700 sift operations, which
            stays well under realistic Base gas budgets. The token is still
            fully composable with the rest of DeFi because no logic runs inside{" "}
            <code className="mono text-text">_transfer</code> itself — the
            ranking hook is called via{" "}
            <code className="mono text-text">_update</code> at the end of every
            mint/burn/transfer.
          </p>
        </Block>

        <Block id="06-econ" num="06" title="Economic analysis">
          <Subblock id="6-1" t="Rational holder return">
            <p>
              For a holder with balance <em>b</em>, where the top-100
              collective balance is <em>B</em>, expected return per SmallCurve
              round is:
            </p>
            <Equation>
              E[reward] = 5 BNB · ( b / B )
            </Equation>
            <p>
              Daily expected return depends on round frequency, which is
              volume-dependent (§3.2). For a holder with 0.5% of top-100 supply
              at $250k daily volume:
            </p>
            <Equation>
              E[daily] ≈ 5 BNB · 0.005 · 18 rounds/day ≈ 0.45 BNB/day
            </Equation>
            <p>
              from SmallCurve alone. The LargeCurve expected value adds a
              low-frequency, high-magnitude term that depends on the probability
              of being in the top 20 when the 500 BNB threshold fires.
            </p>
          </Subblock>

          <Subblock id="6-2" t="Sybil break-even">
            <p>
              Fragmentation cost: each additional wallet requires (a) transfer
              gas (~50,000 gas on BNB ≈ $0.01), (b) 0.1% supply minimum,
              (c) heap rebuild gas paid by everyone interacting with the
              top-100, and (d) a 1h hold-time delay before eligibility.
            </p>
            <p>
              For a holder who already controls 5% of supply, fragmenting into
              five 1%-wallets does <em>not</em> increase total reward — it
              spreads the same proportional share across five entries. The
              attacker gains nothing and pays gas. Fragmentation is
              economically neutral at best, net-negative once gas costs are
              accounted for.
            </p>
          </Subblock>
        </Block>

        <Block id="07-security" num="07" title="Security considerations">
          <Subblock id="7-1" t="Reentrancy">
            <p>
              All BNB-handling entry points (push transfers in SmallCurve,
              BNB withdrawals in LargeCurve, FeeRouter forwarding) are
              protected by OpenZeppelin&rsquo;s{" "}
              <code className="mono text-text">ReentrancyGuard</code>. Push
              transfers use{" "}
              <code className="mono text-text">call&#123;value: a, gas: 30_000&#125;</code>{" "}
              to limit recipient gas. State changes follow CEI before any
              external call.
            </p>
          </Subblock>

          <Subblock id="7-2" t="v4 hook reentrancy">
            <p>
              The Uniswap v4 PoolManager uses a singleton pattern with delta
              accounting. Calls back into the hook during a swap are by design.
              The hook never invokes{" "}
              <code className="mono text-text">poolManager.swap</code> from
              within its own callbacks, so reentrant swap loops cannot form.
            </p>
          </Subblock>

          <Subblock id="7-3" t="Hook address mining">
            <p>
              The hook&rsquo;s address must satisfy a specific bit-pattern
              based on which callbacks it implements{" "}
              (<span className="mono text-text">0xCC</span>: BEFORE_SWAP |
              BEFORE_SWAP_RETURNS_DELTA | AFTER_SWAP |
              AFTER_SWAP_RETURNS_DELTA). The CREATE2 salt is computed off-chain
              and the deployment script verifies the resulting address against
              the expected pattern before proceeding.
            </p>
          </Subblock>

          <Subblock id="7-4" t="No delegatecall, no upgradeability, partial renouncement">
            <p>
              None of the contracts use delegatecall or proxy patterns. All
              deployments are immutable.
            </p>
            <p>
              <strong className="text-text">Ownership is renounced</strong> on
              the token, the v4 hook, the fee router, and both snapshot managers
              immediately after initial wiring. The tax rate, the fee split, and
              the snapshot authorization can never be modified.
            </p>
            <p>
              <strong className="text-text">SmallCurveDistributor and
              LargeCurveAccumulator retain their owner</strong> for the sole
              purpose of an inactivity-gated safety valve. The owner can call{" "}
              <code className="mono text-text">rescueAccumulated(to, amount)</code>{" "}
              <em className="text-text">only after</em>{" "}
              <span className="mono text-text">RESCUE_INACTIVITY_BLOCKS</span>{" "}
              (201,600 blocks ≈ 7 days on BNB) have elapsed since the last
              deposit from FeeRouter. Any swap on the official pool — including
              MEV bots, arbitrage, or organic activity — resets the timer,
              making the function unreachable during normal operation. The
              function only touches{" "}
              <code className="mono text-text">accumulated</code> BNB (the
              pre-distribution balance) and cannot extract from{" "}
              <code className="mono text-text">reclaimable[user]</code> mappings
              or from active LargeCurve rounds, which remain holder-locked at
              all times.
            </p>
            <p>
              This design trades a small amount of credibility (two contracts
              are not fully renounced) for an explicit safety guarantee that
              fee BNB cannot be permanently stranded if the protocol becomes
              completely inactive. The 7-day inactivity trigger is verifiable
              on-chain by anyone reading{" "}
              <code className="mono text-text">lastDepositBlock</code>.
            </p>
          </Subblock>

          <Callout label="audit status">
            The current draft is being prepared for external audit. The audit
            report, when available, will be linked from this document.
            Pre-audit, treat the protocol as experimental and do not commit
            funds you cannot afford to lose.
          </Callout>
        </Block>

        <Block id="08-limits" num="08" title="Limitations">
          <ul className="space-y-2 mt-2 ml-1">
            {[
              ["Tax bypass via secondary venues.", "If a holder swaps DCRV on a venue other than the official v4 pool (third-party AMM, OTC, CEX), no tax is collected. Intentional — taxing all transfers would break composability — but it does mean the reward pools fill only from official-pool volume."],
              ["Threshold rigidity.", "The 5 BNB and 500 BNB thresholds are constants. If protocol volume is far from the assumed scale, the cadence will be either too fast (rounds fire constantly) or too slow (the large curve never fills). v0.2 may parameterise this."],
              ["Whale dynamics.", "The mechanism does not prevent concentration; it rewards it. If supply concentrates in few hands, distributions concentrate too. This is a feature for the holders involved but a consideration for newcomers evaluating the system."],
              ["Tax incidence on entry & exit.", "Buyers pay 5% on entry, sellers pay 5% on exit. This is a friction; holders who never trade pay nothing."],
              ["Heap rebuild gas.", "A balance change touching a top-100 holder costs O(N log N) sift operations. On Base this is well under a cent at typical gas prices, but on more expensive L2s it would be material."],
            ].map(([h, t], i) => (
              <li key={i} className="flex gap-2">
                <span className="text-text-muted shrink-0">▸</span>
                <span>
                  <strong className="text-text">{h}</strong> {t}
                </span>
              </li>
            ))}
          </ul>
        </Block>

        <Block id="09-future" num="09" title="Future work">
          <p>The current design is v0.1. Several extensions are under consideration for future versions:</p>
          <ul className="space-y-1.5 mt-2 ml-1">
            {[
              "Separated trigger pattern: decouple threshold-crossing from execution so the swapper who happens to cross the threshold does not bear the gas cost of the entire distribution loop.",
              "Adaptive thresholds: thresholds that scale with rolling protocol volume, ensuring round cadence remains stable across volume regimes.",
              "Cross-pool taxation: support multiple official pools (e.g. DCRV/BNB and DCRV/USDC) with unified tax routing.",
              "Reward boosting via lock: optional ve-token style lockups that boost ranking weight, distinguishing committed long-term holders from passive top-100 occupants.",
              "Multi-chain deployment: deploy on multiple L2s with cross-chain ranking aggregation.",
            ].map((t, i) => (
              <li key={i} className="flex gap-2"><span className="text-text-muted shrink-0">▸</span><span>{t}</span></li>
            ))}
          </ul>
        </Block>

        <Block id="10-refs" num="10" title="References">
          <ul className="space-y-1.5 mt-2 ml-1 text-text-secondary">
            <li className="flex gap-2"><span className="text-text-muted shrink-0">[1]</span><span>Uniswap Labs. <em className="text-text">Uniswap v4 Core Specification</em>. github.com/Uniswap/v4-core</span></li>
            <li className="flex gap-2"><span className="text-text-muted shrink-0">[2]</span><span>OpenZeppelin. <em className="text-text">Contracts library v5</em>. github.com/OpenZeppelin/openzeppelin-contracts</span></li>
            <li className="flex gap-2"><span className="text-text-muted shrink-0">[3]</span><span>Vectorized. <em className="text-text">Solady — gas-optimised Solidity snippets</em> (MinHeapLib). github.com/Vectorized/solady</span></li>
            <li className="flex gap-2"><span className="text-text-muted shrink-0">[4]</span><span>Foundry-rs. <em className="text-text">Foundry</em>. github.com/foundry-rs/foundry</span></li>
            <li className="flex gap-2"><span className="text-text-muted shrink-0">[5]</span><span>Reibel, P. et al. <em className="text-text">Merkle distribution patterns in DeFi</em>. Various airdrop implementations (Uniswap, 1inch, Optimism).</span></li>
          </ul>
        </Block>

        <footer className="pt-6 border-t border-border space-y-4">
          <p className="text-[11px] uppercase tracking-wider text-text-muted">
            dualcurve protocol whitepaper · v0.1 · draft · not financial advice · experimental
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <BuyCTA size="md" />
            <Link href="/" className="cta-buy cta-buy--ghost">
              ← back to dashboard
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function Toc() {
  const items = [
    ["00-abstract", "00 · abstract"],
    ["01-motivation", "01 · motivation"],
    ["02-arch", "02 · architecture"],
    ["03-rewards", "03 · reward mechanics"],
    ["04-mev", "04 · anti-sybil / MEV"],
    ["05-ranking", "05 · on-chain ranking"],
    ["06-econ", "06 · economic analysis"],
    ["07-security", "07 · security"],
    ["08-limits", "08 · limitations"],
    ["09-future", "09 · future work"],
    ["10-refs", "10 · references"],
  ] as const;
  return (
    <aside className="hidden lg:block sticky top-20 self-start">
      <p className="label mb-3">contents</p>
      <ul className="space-y-1.5">
        {items.map(([id, label]) => (
          <li key={id}>
            <a href={`#${id}`} className="text-[11px] text-text-secondary hover:text-text">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Block({
  id,
  num,
  title,
  children,
}: {
  id: string;
  num: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3">
      <div className="flex items-baseline gap-3">
        <span className="mono text-text-muted text-xs">§ {num}</span>
        <h2 className="text-xl text-text tracking-tight">{title}</h2>
        <div className="flex-1 border-t border-dashed border-border" />
      </div>
      <div className="space-y-3 prose-tight">{children}</div>
    </section>
  );
}

function Subblock({ id, t, children }: { id: string; t: string; children: React.ReactNode }) {
  return (
    <div id={id} className="pt-3 mt-3 border-t border-border/50 space-y-2.5">
      <h3 className="text-sm text-text">{t}</h3>
      {children}
    </div>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <p className="text-[10px] uppercase tracking-wider text-text-muted">{k}</p>
      <p className="mt-1 mono text-text">{v}</p>
    </div>
  );
}

function AsciiBox({ children }: { children: string }) {
  return (
    <pre className="bg-surface border border-border p-4 mono text-[11px] text-text-secondary leading-snug overflow-x-auto">
      {children}
    </pre>
  );
}

function Callout({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-accent-primary/60 bg-surface-elevated px-4 py-3 mt-4">
      <p className="text-[10px] uppercase tracking-wider text-accent-primary mb-1.5">{label}</p>
      <p className="text-xs text-text-secondary leading-relaxed">{children}</p>
    </div>
  );
}

function Equation({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-center mono text-text text-[13px] my-3 px-2 py-3 border border-dashed border-border">
      {children}
    </p>
  );
}

function Table({ cols, rows }: { cols: string[]; rows: string[][] }) {
  return (
    <div className="border border-border my-3 overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="mono text-text text-xs">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ARCH_DIAGRAM = `┌─────────────────────┐
│  DualCurveToken     │   clean ERC-20 + forwards
│  (1B fixed supply)  │   _update → HolderRanking
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐    on _update
│  HolderRanking      │ ◀─────────── ranking heap (top-100, Solady MinHeap)
└─────────────────────┘
           ▲
           │ live read
           │
┌─────────────────────┐
│  SnapshotManager    │   anti-frontrun lookback gate
└─────────────────────┘
           ▲
           │ requestSnapshot / executeSnapshot
           │
user swap ─▶ Uniswap v4 Pool ─▶ DualCurveHook ─▶ FeeRouter
                                  (5% buy+sell)        │
                                                       │ 75 / 25
                                                       ▼
                                ┌───────────────┐   ┌─────────────────┐
                                │ SmallCurve    │   │ LargeCurve      │
                                │ Distributor   │   │ Accumulator     │
                                │ push, 5 BNB,  │   │ pull, 500 BNB,  │
                                │ top 100       │   │ top 20, merkle, │
                                └───────────────┘   │ 30d window      │
                                                    └─────────────────┘`;
