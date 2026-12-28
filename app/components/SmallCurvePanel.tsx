"use client";

import { useAccount, useBlockNumber, useReadContracts, useWriteContract } from "wagmi";
import {
  ADDRESSES,
  SMALL_ABI,
  SMALL_THRESHOLD_WEI,
  SMALL_LOOKBACK_BLOCKS,
  SMALL_TOP_N,
  isConfigured,
} from "@/lib/contracts";
import { blocksRemaining, formatEth, pct } from "@/lib/format";
import { Skeleton } from "./Skeleton";
import { TxButton } from "./TxButton";
import { CurveChart } from "./CurveChart";

export function SmallCurvePanel() {
  const { address, isConnected } = useAccount();
  const cfg = isConfigured(ADDRESSES.small);

  const { data: blockNumber } = useBlockNumber({
    watch: true,
    query: { enabled: cfg },
  });

  const reads = useReadContracts({
    allowFailure: true,
    contracts: [
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "accumulated" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "lockedForDistribution" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "distributionPending" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "requestBlock" },
      { address: ADDRESSES.small, abi: SMALL_ABI, functionName: "totalDistributed" },
      {
        address: ADDRESSES.small,
        abi: SMALL_ABI,
        functionName: "reclaimable",
        args: address ? [address] : undefined,
      },
    ],
    query: { refetchInterval: 10_000, enabled: cfg },
  });

  // Preview values when env not set
  const acc        = (reads.data?.[0]?.result as bigint | undefined) ?? (!cfg ? 3_420_000_000_000_000_000n : undefined);
  const locked     = (reads.data?.[1]?.result as bigint | undefined) ?? (!cfg ? 0n : undefined);
  const pending    = (reads.data?.[2]?.result as boolean | undefined) ?? (!cfg ? false : undefined);
  const reqBlock   = (reads.data?.[3]?.result as bigint | undefined) ?? 0n;
  const totalDist  = (reads.data?.[4]?.result as bigint | undefined) ?? (!cfg ? 4_823_000_000_000_000_000n : undefined);
  const reclaimable = (reads.data?.[5]?.result as bigint | undefined) ?? (!cfg && address ? 12_000_000_000_000_000n : 0n);

  const progress = acc !== undefined ? pct(acc, SMALL_THRESHOLD_WEI) : 0;
  const enoughAcc = acc !== undefined && acc >= SMALL_THRESHOLD_WEI;
  const blocks = blocksRemaining(reqBlock, blockNumber, SMALL_LOOKBACK_BLOCKS);

  // writes
  const claim = useWriteContract();
  const req = useWriteContract();
  const exe = useWriteContract();

  const onClaim = () =>
    cfg && claim.writeContract({ address: ADDRESSES.small, abi: SMALL_ABI, functionName: "claimReclaimable" });
  const onRequest = () =>
    cfg && req.writeContract({ address: ADDRESSES.small, abi: SMALL_ABI, functionName: "requestDistribution" });
  const onExecute = () =>
    cfg && exe.writeContract({ address: ADDRESSES.small, abi: SMALL_ABI, functionName: "executeDistribution" });

  const showRequest = pending === false && enoughAcc;
  const showExecute = pending === true;

  return (
    <div className="panel p-5 space-y-4">
      <header className="flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-accent-primary">■</span>
          <h3 className="text-xs uppercase tracking-wider text-text">SmallCurve</h3>
          <span className="text-[10px] text-text-muted">push · top-{SMALL_TOP_N.toString()}</span>
        </div>
        <StatusBadge pending={pending} ready={blocks.ready} />
      </header>

      <div className="space-y-2">
        <div className="flex justify-between text-[10px] uppercase tracking-wider text-text-secondary">
          <span>accumulation curve · last 4 cycles + now</span>
          <span className="mono">
            {acc !== undefined ? formatEth(acc, 4) : <Skeleton className="h-3 w-12" />} / {formatEth(SMALL_THRESHOLD_WEI)} BNB
          </span>
        </div>
        <CurveChart
          shape="small"
          color="primary"
          thresholdWei={SMALL_THRESHOLD_WEI}
          accumulatedWei={acc ?? 0n}
          pastCycles={4}
          pastCycleAmounts={[10.0, 10.0, 10.0, 10.0]}
        />
        <p className="text-[10px] text-text-muted">
          {pending
            ? blocks.ready
              ? <span className="text-ok">≫ ready to execute</span>
              : <>≫ pending · ready in <span className="text-text mono">{blocks.label}</span></>
            : enoughAcc
            ? <span className="text-warn">≫ threshold reached · request distribution</span>
            : <>≫ {progress.toFixed(1)}% of current cycle filled</>}
        </p>
      </div>

      <KeyVals
        rows={[
          ["locked", locked !== undefined ? `${formatEth(locked, 4)} BNB` : "—"],
          ["lifetime distributed", totalDist !== undefined ? `${formatEth(totalDist, 4)} BNB` : "—"],
          ["lookback window", `${SMALL_LOOKBACK_BLOCKS.toString()} blocks`],
        ]}
      />

      {/* user reclaimable */}
      <div className="panel-elevated p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="label">your reclaimable</p>
          <p className="text-[10px] text-text-muted">push failed → pull here</p>
        </div>

        {!isConnected ? (
          <p className="text-xs text-text-secondary">connect wallet to see your balance</p>
        ) : (
          <div className="flex items-end justify-between gap-3">
            <p className="mono text-xl text-text">
              {reclaimable !== undefined ? formatEth(reclaimable, 5) : <Skeleton className="h-6 w-16" />} BNB
            </p>
            <TxButton
              label={`claim ${reclaimable !== undefined ? formatEth(reclaimable, 4) : ""} bnb`}
              onClick={onClaim}
              hash={claim.data}
              isPending={claim.isPending}
              error={claim.error}
              disabled={!reclaimable || reclaimable === 0n}
              variant="primary"
            />
          </div>
        )}
      </div>

      {/* distribution controls */}
      <div className="grid grid-cols-2 gap-3">
        <TxButton
          label="request"
          onClick={onRequest}
          hash={req.data}
          isPending={req.isPending}
          error={req.error}
          disabled={!showRequest}
          variant="secondary"
        />
        <TxButton
          label={blocks.ready ? "execute" : `execute (${blocks.label})`}
          onClick={onExecute}
          hash={exe.data}
          isPending={exe.isPending}
          error={exe.error}
          disabled={!showExecute || !blocks.ready}
          variant={blocks.ready ? "primary" : "secondary"}
        />
      </div>
    </div>
  );
}

function StatusBadge({ pending, ready }: { pending: boolean | undefined; ready: boolean }) {
  if (pending === undefined) return <span className="badge-neutral">…</span>;
  if (pending) return <span className={ready ? "badge-ok" : "badge-warn"}>{ready ? "ready" : "pending"}</span>;
  return <span className="badge-neutral">idle</span>;
}

function KeyVals({ rows }: { rows: [string, string][] }) {
  return (
    <div className="divide-y divide-border/60">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between py-1.5 text-xs">
          <span className="text-text-secondary">{k}</span>
          <span className="mono text-text">{v}</span>
        </div>
      ))}
    </div>
  );
}
