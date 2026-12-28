"use client";

import { useMemo, useState } from "react";
import {
  useAccount,
  useBlockNumber,
  useReadContract,
  useReadContracts,
  useWriteContract,
} from "wagmi";
import {
  ADDRESSES,
  LARGE_ABI,
  LARGE_THRESHOLD_WEI,
  LARGE_LOOKBACK_BLOCKS,
  LARGE_TOP_N,
  CLAIM_WINDOW_DAYS,
  isConfigured,
} from "@/lib/contracts";
import { blocksRemaining, countdown, formatEth, pct } from "@/lib/format";
import { Skeleton } from "./Skeleton";
import { TxButton } from "./TxButton";
import { CurveChart } from "./CurveChart";

const RECENT = 3;

export function LargeCurvePanel() {
  const { isConnected } = useAccount();
  const cfg = isConfigured(ADDRESSES.large);

  const { data: blockNumber } = useBlockNumber({
    watch: true,
    query: { enabled: cfg },
  });

  const summary = useReadContracts({
    allowFailure: true,
    contracts: [
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "accumulated" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "lockedForDistribution" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "distributionPending" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "requestBlock" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "roundsCount" },
      { address: ADDRESSES.large, abi: LARGE_ABI, functionName: "totalLockedInRounds" },
    ],
    query: { refetchInterval: 12_000, enabled: cfg },
  });

  const acc        = (summary.data?.[0]?.result as bigint | undefined) ?? (!cfg ? 312_400_000_000_000_000_000n : undefined);
  const locked     = (summary.data?.[1]?.result as bigint | undefined) ?? (!cfg ? 0n : undefined);
  const pending    = (summary.data?.[2]?.result as boolean | undefined) ?? (!cfg ? false : undefined);
  const reqBlock   = (summary.data?.[3]?.result as bigint | undefined) ?? 0n;
  const roundsCount = (summary.data?.[4]?.result as bigint | undefined) ?? (!cfg ? 2n : undefined);
  const totalInRounds = (summary.data?.[5]?.result as bigint | undefined) ?? (!cfg ? 482_300_000_000_000_000_000n : undefined);

  const progress = acc !== undefined ? pct(acc, LARGE_THRESHOLD_WEI) : 0;
  const enoughAcc = acc !== undefined && acc >= LARGE_THRESHOLD_WEI;
  const blocks = blocksRemaining(reqBlock, blockNumber, LARGE_LOOKBACK_BLOCKS);

  const req = useWriteContract();
  const exe = useWriteContract();
  const onRequest = () =>
    cfg && req.writeContract({ address: ADDRESSES.large, abi: LARGE_ABI, functionName: "requestDistribution" });
  const onExecute = () =>
    cfg && exe.writeContract({ address: ADDRESSES.large, abi: LARGE_ABI, functionName: "executeDistribution" });

  const showRequest = pending === false && enoughAcc;
  const showExecute = pending === true;

  return (
    <div className="panel p-5 space-y-4">
      <header className="flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-accent-secondary">■</span>
          <h3 className="text-xs uppercase tracking-wider text-text">LargeCurve</h3>
          <span className="text-[10px] text-text-muted">merkle · top-{LARGE_TOP_N.toString()}</span>
        </div>
        <StatusBadge pending={pending} ready={blocks.ready} />
      </header>

      <div className="space-y-2">
        <div className="flex justify-between text-[10px] uppercase tracking-wider text-text-secondary">
          <span>accumulation curve · current cycle</span>
          <span className="mono">
            {acc !== undefined ? formatEth(acc, 2) : <Skeleton className="h-3 w-16" />} / {formatEth(LARGE_THRESHOLD_WEI)} BNB
          </span>
        </div>
        <CurveChart
          shape="large"
          color="secondary"
          thresholdWei={LARGE_THRESHOLD_WEI}
          accumulatedWei={acc ?? 0n}
        />
        <p className="text-[10px] text-text-muted">
          {pending
            ? blocks.ready
              ? <span className="text-ok">≫ snapshot ready · execute</span>
              : <>≫ snapshot pending · ready in <span className="text-text mono">{blocks.label}</span></>
            : enoughAcc
            ? <span className="text-warn">≫ threshold reached · request snapshot</span>
            : <>≫ {progress.toFixed(1)}% of cycle filled · {formatEth(LARGE_THRESHOLD_WEI - (acc ?? 0n), 2)} BNB to go</>}
        </p>
      </div>

      <KeyVals
        rows={[
          ["locked", locked !== undefined ? `${formatEth(locked, 2)} BNB` : "—"],
          ["lifetime in rounds", totalInRounds !== undefined ? `${formatEth(totalInRounds, 2)} BNB` : "—"],
          ["lookback window", `${LARGE_LOOKBACK_BLOCKS.toString()} blocks`],
          ["claim window", `${CLAIM_WINDOW_DAYS.toString()} days`],
        ]}
      />

      <div className="panel-elevated p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="label">your claims</p>
          <p className="text-[10px] text-text-muted">
            {roundsCount !== undefined ? `${roundsCount.toString()} rounds` : <Skeleton className="h-3 w-10" />}
          </p>
        </div>
        {!isConnected ? (
          <p className="text-xs text-text-secondary">connect wallet to view claims</p>
        ) : (
          <ClaimsList roundsCount={roundsCount} />
        )}
      </div>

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

function ClaimsList({ roundsCount }: { roundsCount: bigint | undefined }) {
  const { address } = useAccount();
  const cfg = isConfigured(ADDRESSES.large);

  const recent = useMemo<bigint[]>(() => {
    if (roundsCount === undefined || roundsCount === 0n) return [];
    const start = roundsCount - 1n;
    const out: bigint[] = [];
    for (let i = 0; i < RECENT && start - BigInt(i) >= 0n; i++) out.push(start - BigInt(i));
    return out;
  }, [roundsCount]);

  if (!cfg) {
    return (
      <ul className="space-y-2">
        <PreviewRow
          id={2n}
          amount={482_300_000_000_000_000_000n}
          deadlineSec={BigInt(Math.floor(Date.now() / 1000) + 86400 * 21)}
          state="claimable"
        />
        <PreviewRow id={1n} amount={420_000_000_000_000_000_000n} deadlineSec={0n} state="claimed" />
        <PreviewRow id={0n} amount={385_000_000_000_000_000_000n} deadlineSec={0n} state="expired" />
      </ul>
    );
  }

  if (!address) return null;
  if (recent.length === 0) return <p className="text-xs text-text-secondary">no rounds yet</p>;

  return (
    <ul className="space-y-2">
      {recent.map((id) => (
        <ClaimRow key={id.toString()} roundId={id} holder={address} />
      ))}
    </ul>
  );
}

function ClaimRow({ roundId, holder }: { roundId: bigint; holder: `0x${string}` }) {
  const [open, setOpen] = useState(false);
  const [proofText, setProofText] = useState("");
  const [amountText, setAmountText] = useState("");
  const claim = useWriteContract();
  const sweep = useWriteContract();

  const roundData = useReadContract({
    address: ADDRESSES.large,
    abi: LARGE_ABI,
    functionName: "rounds",
    args: [roundId],
    query: { refetchInterval: 30_000 },
  });
  const claimedRead = useReadContract({
    address: ADDRESSES.large,
    abi: LARGE_ABI,
    functionName: "claimed",
    args: [roundId, holder],
    query: { refetchInterval: 30_000 },
  });

  const tuple = roundData.data as readonly [`0x${string}`, bigint, bigint, bigint, boolean] | undefined;
  const totalAmount = tuple?.[1];
  const deadline = tuple?.[2];
  const swept = tuple?.[4] ?? false;
  const isClaimed = (claimedRead.data as boolean | undefined) ?? false;
  const cd = countdown(deadline);

  const state: "active" | "claimed" | "expired" | "swept" = swept
    ? "swept"
    : isClaimed
    ? "claimed"
    : cd.expired
    ? "expired"
    : "active";

  const onClaim = () => {
    let proof: `0x${string}`[];
    let amount: bigint;
    try {
      proof = JSON.parse(proofText) as `0x${string}`[];
      if (!Array.isArray(proof)) throw new Error();
      amount = BigInt(amountText);
    } catch {
      return;
    }
    claim.writeContract({
      address: ADDRESSES.large,
      abi: LARGE_ABI,
      functionName: "claim",
      args: [roundId, amount, proof],
    });
  };
  const onSweep = () =>
    sweep.writeContract({
      address: ADDRESSES.large,
      abi: LARGE_ABI,
      functionName: "sweepExpired",
      args: [roundId],
    });

  return (
    <li className="border border-border bg-surface px-3 py-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="mono text-text-muted">R#{roundId.toString()}</span>
          <span className="mono text-text">
            {totalAmount !== undefined ? `${formatEth(totalAmount, 3)} BNB` : <Skeleton className="h-3 w-16" />}
          </span>
        </div>
        <StateBadge state={state} cd={cd} />
      </div>
      {state === "active" && !open ? (
        <button onClick={() => setOpen(true)} className="btn-ghost !py-1 !px-2 !text-[10px] mt-1.5">
          [ paste proof to claim ↓ ]
        </button>
      ) : null}
      {state === "active" && open ? (
        <div className="mt-2 space-y-2">
          <textarea
            className="input !text-[11px]"
            placeholder='["0xabc…","0xdef…"]'
            value={proofText}
            onChange={(e) => setProofText(e.target.value)}
          />
          <input
            className="input !text-[11px]"
            placeholder="amount (wei)"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
          />
          <TxButton
            label="claim"
            onClick={onClaim}
            hash={claim.data}
            isPending={claim.isPending}
            error={claim.error}
            disabled={!proofText || !amountText}
            variant="primary"
          />
        </div>
      ) : null}
      {state === "expired" && !swept ? (
        <div className="mt-2">
          <TxButton
            label="sweep expired"
            onClick={onSweep}
            hash={sweep.data}
            isPending={sweep.isPending}
            error={sweep.error}
            variant="danger"
          />
        </div>
      ) : null}
    </li>
  );
}

function PreviewRow({
  id,
  amount,
  deadlineSec,
  state,
}: {
  id: bigint;
  amount: bigint;
  deadlineSec: bigint;
  state: "claimable" | "claimed" | "expired";
}) {
  const cd = countdown(deadlineSec);
  return (
    <li className="border border-border bg-surface px-3 py-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="mono text-text-muted">R#{id.toString()}</span>
          <span className="mono text-text">{formatEth(amount, 3)} BNB</span>
        </div>
        <StateBadge
          state={state === "claimable" ? "active" : state === "claimed" ? "claimed" : "expired"}
          cd={cd}
        />
      </div>
      {state === "claimable" ? (
        <p className="mt-1.5 text-[10px] text-text-muted">proof input appears when wallet connects</p>
      ) : null}
    </li>
  );
}

function StateBadge({
  state,
  cd,
}: {
  state: "claimed" | "expired" | "swept" | "active";
  cd: { label: string; expired: boolean };
}) {
  if (state === "claimed") return <span className="badge-ok">✓ claimed</span>;
  if (state === "expired") return <span className="badge-danger">expired</span>;
  if (state === "swept") return <span className="badge-neutral">swept</span>;
  return <span className="badge-warn">{cd.label} left</span>;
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
