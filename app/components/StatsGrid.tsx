"use client";

import { useReadContracts } from "wagmi";
import {
  ADDRESSES,
  TOKEN_ABI,
  SMALL_ABI,
  LARGE_ABI,
  FEE_ROUTER_ABI,
  isConfigured,
  HOOK_FEE_BPS,
  SMALL_THRESHOLD_WEI,
  LARGE_THRESHOLD_WEI,
} from "@/lib/contracts";
import { formatEth, formatTokens, formatBps, pct } from "@/lib/format";
import { Skeleton } from "./Skeleton";

/** Top-of-page system stats. Terminal-grid, no cards. */
export function StatsGrid() {
  const cfg = isConfigured(ADDRESSES.token) && isConfigured(ADDRESSES.small);

  const reads = useReadContracts({
    allowFailure: true,
    contracts: [
      { address: ADDRESSES.token, abi: TOKEN_ABI, functionName: "totalSupply" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "totalDistributed" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "accumulated" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "lockedForDistribution" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "accumulated" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "lockedForDistribution" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "totalLockedInRounds" },
      { address: ADDRESSES.router, abi: FEE_ROUTER_ABI, functionName: "smallCurveBps" },
    ],
    query: { refetchInterval: 15_000 },
  });

  const supply     = (reads.data?.[0]?.result as bigint | undefined) ?? (!cfg ? 1_000_000_000n * 10n ** 18n : undefined);
  const smallTotal = (reads.data?.[1]?.result as bigint | undefined) ?? (!cfg ? 4_823_000_000_000_000_000n : undefined);
  const smallAcc   = (reads.data?.[2]?.result as bigint | undefined) ?? (!cfg ? 3_420_000_000_000_000_000n : undefined);
  const smallLock  = (reads.data?.[3]?.result as bigint | undefined) ?? (!cfg ? 0n : undefined);
  const largeAcc   = (reads.data?.[4]?.result as bigint | undefined) ?? (!cfg ? 312_400_000_000_000_000_000n : undefined);
  const largeLock  = (reads.data?.[5]?.result as bigint | undefined) ?? (!cfg ? 0n : undefined);
  const largeRounds= (reads.data?.[6]?.result as bigint | undefined) ?? (!cfg ? 482_300_000_000_000_000_000n : undefined);
  const smallBps   = (reads.data?.[7]?.result as bigint | undefined) ?? 7_500n;

  const totalDistributed =
    smallTotal !== undefined && largeRounds !== undefined ? smallTotal + largeRounds : undefined;

  const smallPool =
    smallAcc !== undefined && smallLock !== undefined ? smallAcc + smallLock : undefined;
  const largePool =
    largeAcc !== undefined && largeLock !== undefined && largeRounds !== undefined
      ? largeAcc + largeLock + largeRounds
      : undefined;

  const smallProgress = smallAcc !== undefined ? pct(smallAcc, SMALL_THRESHOLD_WEI) : 0;
  const largeProgress = largeAcc !== undefined ? pct(largeAcc, LARGE_THRESHOLD_WEI) : 0;

  return (
    <div className="panel">
      {/* row 1: token + fee model */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border">
        <Cell label="token" value={<span className="text-text">DCRV</span>} sub="DualCurve" />
        <Cell
          label="supply"
          value={supply !== undefined ? formatTokens(supply) : <Skeleton />}
          sub="dcrv (fixed)"
        />
        <Cell
          label="fee per swap"
          value={`${formatBps(HOOK_FEE_BPS)}`}
          sub="buy + sell · v4 hook"
        />
        <Cell
          label="split"
          value={
            <span>
              <span className="text-accent-primary">{formatBps(smallBps)}</span>
              <span className="text-text-muted"> / </span>
              <span className="text-accent-secondary">{formatBps(10_000n - smallBps)}</span>
            </span>
          }
          sub="small / large"
        />
      </div>

      {/* row 2: distributed + pools */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border border-t border-border">
        <Cell
          label="distributed"
          value={totalDistributed !== undefined ? `${formatEth(totalDistributed, 3)} BNB` : <Skeleton />}
          sub="lifetime"
        />
        <Cell
          label="small pool"
          value={smallPool !== undefined ? `${formatEth(smallPool, 3)} BNB` : <Skeleton />}
          sub={`${smallProgress.toFixed(1)}% of 10 BNB`}
          accent="primary"
        />
        <Cell
          label="large pool"
          value={largePool !== undefined ? `${formatEth(largePool, 3)} BNB` : <Skeleton />}
          sub={`${largeProgress.toFixed(1)}% of 950 BNB`}
          accent="secondary"
        />
        <Cell
          label="receivers"
          value={
            <span>
              <span className="text-accent-primary">100</span>
              <span className="text-text-muted"> / </span>
              <span className="text-accent-secondary">20</span>
            </span>
          }
          sub="small / large"
        />
      </div>
    </div>
  );
}

function Cell({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent?: "primary" | "secondary";
}) {
  const colorClass =
    accent === "primary"
      ? "text-accent-primary"
      : accent === "secondary"
      ? "text-accent-secondary"
      : "text-text";
  return (
    <div className="bg-surface px-4 py-3">
      <p className="label">{label}</p>
      <p className={`mt-1.5 mono text-base sm:text-[17px] leading-tight ${colorClass}`}>{value}</p>
      {sub ? <p className="mt-0.5 text-[10px] text-text-muted leading-tight">{sub}</p> : null}
    </div>
  );
}
