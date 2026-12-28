"use client";

import { useMemo } from "react";
import { useAccount, useReadContract, useWriteContract } from "wagmi";
import { ADDRESSES, LARGE_ABI, isConfigured } from "@/lib/contracts";
import { countdown, formatEth, pct } from "@/lib/format";
import { Skeleton } from "./Skeleton";
import { TxButton } from "./TxButton";

const PREVIEW = [
  {
    id: 2n,
    totalAmount: 482_300_000_000_000_000_000n,
    totalClaimed: 198_000_000_000_000_000_000n,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 21),
    swept: false,
  },
  {
    id: 1n,
    totalAmount: 420_000_000_000_000_000_000n,
    totalClaimed: 419_800_000_000_000_000_000n,
    deadline: BigInt(Math.floor(Date.now() / 1000) - 86400 * 5),
    swept: false,
  },
  {
    id: 0n,
    totalAmount: 385_000_000_000_000_000_000n,
    totalClaimed: 270_000_000_000_000_000_000n,
    deadline: BigInt(Math.floor(Date.now() / 1000) - 86400 * 60),
    swept: true,
  },
];

export function RoundsList() {
  const cfg = isConfigured(ADDRESSES.large);
  const count = useReadContract({
    address: ADDRESSES.large,
    abi: LARGE_ABI,
    functionName: "roundsCount",
    query: { enabled: cfg, refetchInterval: 30_000 },
  });

  const roundsCount = (count.data as bigint | undefined) ?? 0n;
  const ids = useMemo<bigint[]>(() => {
    if (!cfg) return PREVIEW.map((r) => r.id);
    if (roundsCount === 0n) return [];
    const arr: bigint[] = [];
    for (let i = Number(roundsCount) - 1; i >= 0; i--) arr.push(BigInt(i));
    return arr;
  }, [cfg, roundsCount]);

  if (cfg && count.isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  if (ids.length === 0) {
    return (
      <div className="panel p-6 text-center text-text-secondary text-xs">
        no rounds executed yet · waiting on LargeCurve threshold
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {ids.map((id) => (
        <RoundCard
          key={id.toString()}
          roundId={id}
          preview={!cfg ? PREVIEW.find((r) => r.id === id) : undefined}
        />
      ))}
    </div>
  );
}

type Preview = { totalAmount: bigint; totalClaimed: bigint; deadline: bigint; swept: boolean };

function RoundCard({ roundId, preview }: { roundId: bigint; preview?: Preview }) {
  const cfg = isConfigured(ADDRESSES.large);
  const { address } = useAccount();

  const data = useReadContract({
    address: ADDRESSES.large,
    abi: LARGE_ABI,
    functionName: "rounds",
    args: [roundId],
    query: { enabled: cfg, refetchInterval: 30_000 },
  });
  const claimedRead = useReadContract({
    address: ADDRESSES.large,
    abi: LARGE_ABI,
    functionName: "claimed",
    args: address ? [roundId, address] : undefined,
    query: { enabled: cfg && Boolean(address), refetchInterval: 30_000 },
  });

  const tuple = data.data as readonly [`0x${string}`, bigint, bigint, bigint, boolean] | undefined;
  const totalAmount = tuple?.[1] ?? preview?.totalAmount;
  const deadline = tuple?.[2] ?? preview?.deadline;
  const totalClaimed = tuple?.[3] ?? preview?.totalClaimed;
  const swept = tuple?.[4] ?? preview?.swept ?? false;
  const isClaimed = (claimedRead.data as boolean | undefined) ?? false;

  const cd = countdown(deadline);
  const progress =
    totalAmount !== undefined && totalClaimed !== undefined && totalAmount > 0n
      ? pct(totalClaimed, totalAmount)
      : 0;
  const state: "active" | "expired" | "swept" = swept ? "swept" : cd.expired ? "expired" : "active";

  const sweep = useWriteContract();
  const onSweep = () =>
    sweep.writeContract({
      address: ADDRESSES.large,
      abi: LARGE_ABI,
      functionName: "sweepExpired",
      args: [roundId],
    });

  return (
    <article className="panel p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="mono text-text">R#{roundId.toString()}</h4>
        <StateBadge state={state} cd={cd} isClaimed={isClaimed} />
      </div>
      <div className="text-[11px] text-text-secondary mono">
        {totalAmount !== undefined ? (
          <>
            {formatEth(totalAmount, 3)} BNB ·{" "}
            <span className="text-text-muted">{formatEth(totalClaimed, 3)} claimed</span>
          </>
        ) : (
          <Skeleton className="h-3 w-32" />
        )}
      </div>
      <div className="meter">
        <div
          className={`fill ${state === "active" ? "bg-accent-secondary" : "bg-text-muted"}`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-text-muted">
        <span>{progress.toFixed(1)}% claimed</span>
        <span>{cd.label}</span>
      </div>

      {state === "expired" && !swept ? (
        <TxButton
          label="sweep"
          onClick={onSweep}
          hash={sweep.data}
          isPending={sweep.isPending}
          error={sweep.error}
          variant="danger"
        />
      ) : null}
    </article>
  );
}

function StateBadge({
  state,
  cd,
  isClaimed,
}: {
  state: "active" | "expired" | "swept";
  cd: { label: string; expired: boolean };
  isClaimed: boolean;
}) {
  if (isClaimed && state === "active") return <span className="badge-ok">✓ claimed</span>;
  if (state === "active") return <span className="badge-warn">{cd.label} left</span>;
  if (state === "expired") return <span className="badge-danger">expired</span>;
  return <span className="badge-neutral">swept</span>;
}
