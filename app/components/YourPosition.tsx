"use client";

import { useMemo } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import {
  ADDRESSES,
  TOKEN_ABI,
  RANKING_ABI,
  isConfigured,
  SMALL_TOP_N,
  LARGE_TOP_N,
} from "@/lib/contracts";
import { formatTokens, pct } from "@/lib/format";
import { Skeleton } from "./Skeleton";

/**
 * "Your position" widget. Shown at the top of the curves section so a
 * connected wallet immediately sees:
 *   - their DCRV balance + % of total supply
 *   - their rank inside the top 100 (or "not ranked")
 *   - their eligibility for SmallCurve (top 100 + hold time) and LargeCurve (top 20 + hold time)
 *
 * Three states:
 *   - SSR / not connected → connect prompt
 *   - configured + connected → live reads
 *   - addresses not configured → preview values, badge "preview"
 */
export function YourPosition() {
  const { address, isConnected } = useAccount();
  const cfgToken = isConfigured(ADDRESSES.token);
  const cfgRanking = isConfigured(ADDRESSES.ranking);

  // Reads — only enabled when address present and contracts configured
  const balanceRead = useReadContract({
    address: ADDRESSES.token,
    abi: TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address) && cfgToken, refetchInterval: 20_000 },
  });

  const supplyRead = useReadContract({
    address: ADDRESSES.token,
    abi: TOKEN_ABI,
    functionName: "totalSupply",
    query: { enabled: cfgToken, refetchInterval: 60_000 },
  });

  const rankingReads = useReadContracts({
    allowFailure: true,
    contracts: [
      { address: ADDRESSES.ranking, abi: RANKING_ABI, functionName: "getTopN", args: [SMALL_TOP_N] },
      { address: ADDRESSES.ranking, abi: RANKING_ABI, functionName: "getEligibleHolders" },
    ],
    query: { enabled: cfgRanking && Boolean(address), refetchInterval: 30_000 },
  });

  const balance = balanceRead.data as bigint | undefined;
  const totalSupply = (supplyRead.data as bigint | undefined) ?? 1_000_000_000n * 10n ** 18n;
  const top100 = (rankingReads.data?.[0]?.result as `0x${string}`[] | undefined) ?? [];
  const eligibleList = (rankingReads.data?.[1]?.result as `0x${string}`[] | undefined) ?? [];

  // Position calculations
  const rank = useMemo(() => {
    if (!address || top100.length === 0) return undefined;
    const idx = top100.findIndex((a) => a.toLowerCase() === address.toLowerCase());
    return idx === -1 ? null : idx + 1;
  }, [address, top100]);

  const eligible = useMemo(() => {
    if (!address) return false;
    return eligibleList.some((a) => a.toLowerCase() === address.toLowerCase());
  }, [address, eligibleList]);

  // Not connected — connect prompt
  if (!isConnected) {
    return (
      <div className="panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Your position</p>
          <p className="mt-1.5 text-sm text-text-secondary">
            Connect your wallet to see your DCRV balance, your rank, and your eligibility for both curves.
          </p>
        </div>
        <ConnectButton.Custom>
          {({ openConnectModal, mounted }) => (
            <button
              type="button"
              onClick={openConnectModal}
              disabled={!mounted}
              className="cta-buy !py-2 !px-4 !text-[11px] whitespace-nowrap"
            >
              Connect wallet
            </button>
          )}
        </ConnectButton.Custom>
      </div>
    );
  }

  // Preview (no contracts configured yet) — invented numbers
  const previewBalance = 2_345_678n * 10n ** 18n; // 2.34M DCRV
  const previewRank = 47;
  const previewEligible = true;

  const bal = balance ?? (cfgToken ? undefined : previewBalance);
  const userRank = rank ?? (cfgRanking ? null : previewRank);
  const isEligible = eligible || (!cfgRanking && previewEligible);

  const supplyPct = bal !== undefined ? pct(bal, totalSupply) : 0;
  const inSmallTop = userRank !== null && userRank !== undefined;
  const inLargeTop = inSmallTop && userRank <= Number(LARGE_TOP_N);

  const smallEligible = inSmallTop && isEligible;
  const largeEligible = inLargeTop && isEligible;

  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <p className="text-[10px] uppercase tracking-wider text-text-muted">Your position</p>
        {!cfgToken ? (
          <span className="badge-small text-[9px]">PREVIEW</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-primary animate-blink" />
            Live
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border">
        <Cell
          label="Your balance"
          value={
            bal !== undefined ? (
              <span>
                <span className="mono text-lg sm:text-xl text-text">{formatTokens(bal)}</span>
                <span className="ml-1.5 text-[10px] text-text-muted">DCRV</span>
              </span>
            ) : (
              <Skeleton className="h-5 w-24" />
            )
          }
          sub={bal !== undefined ? `${supplyPct.toFixed(3)}% of supply` : "—"}
        />
        <Cell
          label="Your rank"
          value={
            userRank === undefined ? (
              <Skeleton className="h-5 w-12" />
            ) : userRank === null ? (
              <span className="mono text-lg sm:text-xl text-text-muted">—</span>
            ) : (
              <span>
                <span className="mono text-lg sm:text-xl text-text">#{userRank}</span>
                <span className="ml-1.5 text-[10px] text-text-muted">of {SMALL_TOP_N.toString()}</span>
              </span>
            )
          }
          sub={
            userRank === null
              ? "not in top 100"
              : userRank !== undefined
              ? userRank <= Number(LARGE_TOP_N)
                ? "in top 20 · LargeCurve eligible"
                : "in top 100 · SmallCurve eligible"
              : "—"
          }
        />
        <Eligibility
          label="SmallCurve"
          accent="primary"
          ok={smallEligible}
          why={
            !inSmallTop
              ? "not in top 100"
              : !isEligible
              ? "1h hold time not met yet"
              : "ranked & eligible"
          }
        />
        <Eligibility
          label="LargeCurve"
          accent="secondary"
          ok={largeEligible}
          why={
            !inLargeTop
              ? "not in top 20"
              : !isEligible
              ? "1h hold time not met yet"
              : "ranked & eligible"
          }
        />
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */

function Cell({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub: string;
}) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <p className="text-[10px] uppercase tracking-wider text-text-muted">{label}</p>
      <p className="mt-2 leading-none">{value}</p>
      <p className="mt-2 text-[10px] text-text-muted leading-snug">{sub}</p>
    </div>
  );
}

function Eligibility({
  label,
  accent,
  ok,
  why,
}: {
  label: string;
  accent: "primary" | "secondary";
  ok: boolean;
  why: string;
}) {
  const dotCls = ok
    ? accent === "primary"
      ? "bg-accent-primary"
      : "bg-accent-secondary"
    : "bg-text-muted";
  const txtCls = ok
    ? accent === "primary"
      ? "text-accent-primary"
      : "text-accent-secondary"
    : "text-text-muted";
  return (
    <div className="bg-surface px-4 py-3.5">
      <p className="text-[10px] uppercase tracking-wider text-text-muted">{label}</p>
      <p className={`mt-2 mono text-sm sm:text-base leading-none ${txtCls}`}>
        <span className={`inline-block w-2 h-2 rounded-full ${dotCls} align-middle mr-2`} />
        {ok ? "Eligible" : "Not eligible"}
      </p>
      <p className="mt-2 text-[10px] text-text-muted leading-snug">{why}</p>
    </div>
  );
}
