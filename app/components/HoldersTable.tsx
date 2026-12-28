"use client";

import { useMemo, useState } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import {
  ADDRESSES,
  RANKING_ABI,
  TOKEN_ABI,
  isConfigured,
  LARGE_TOP_N,
} from "@/lib/contracts";
import { formatTokens, pct } from "@/lib/format";
import { AddressDisplay } from "./AddressDisplay";
import { Skeleton } from "./Skeleton";

const PREVIEW = [
  { address: "0x1f7a2c4e8d3b9f1a5c6d7e8f0a1b2c3d4e5f6a7b", balance: 84_300_000n * 10n ** 18n },
  { address: "0x2b9e1d4c5f6a7b8d0e1f2c3a4b5d6e7f8a9b0c1d", balance: 61_200_000n * 10n ** 18n },
  { address: "0x3c8d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c2e", balance: 47_800_000n * 10n ** 18n },
  { address: "0x4d7e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d3f", balance: 39_100_000n * 10n ** 18n },
  { address: "0x5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4a", balance: 32_400_000n * 10n ** 18n },
  { address: "0x6f5e4d3c2b1a0f9e8d7c6b5a4938271605948372", balance: 28_900_000n * 10n ** 18n },
  { address: "0x7a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b", balance: 24_100_000n * 10n ** 18n },
  { address: "0x8b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c", balance: 19_700_000n * 10n ** 18n },
  { address: "0x9c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d", balance: 15_200_000n * 10n ** 18n },
  { address: "0xa1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0", balance: 11_800_000n * 10n ** 18n },
  { address: "0xb1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0", balance: 9_200_000n * 10n ** 18n },
  { address: "0xc1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0", balance: 7_800_000n * 10n ** 18n },
] as const;

type Props = {
  topN?: number;
  /** Show search input above the table */
  searchable?: boolean;
};

export function HoldersTable({ topN = 12, searchable = false }: Props) {
  const cfg = isConfigured(ADDRESSES.ranking) && isConfigured(ADDRESSES.token);
  const { address: me } = useAccount();
  const [query, setQuery] = useState("");

  const top = useReadContract({
    address: ADDRESSES.ranking,
    abi: RANKING_ABI,
    functionName: "getTopN",
    args: [BigInt(topN)],
    query: { refetchInterval: 30_000, enabled: cfg },
  });

  const eligible = useReadContract({
    address: ADDRESSES.ranking,
    abi: RANKING_ABI,
    functionName: "getEligibleHolders",
    query: { refetchInterval: 60_000, enabled: cfg },
  });

  const totalSupply = useReadContract({
    address: ADDRESSES.token,
    abi: TOKEN_ABI,
    functionName: "totalSupply",
    query: { refetchInterval: 60_000, enabled: cfg },
  });

  const addresses = (top.data as `0x${string}`[] | undefined) ?? [];

  const eligibleSet = useMemo(() => {
    const s = new Set<string>();
    for (const a of (eligible.data as `0x${string}`[] | undefined) ?? []) s.add(a.toLowerCase());
    return s;
  }, [eligible.data]);

  const balances = useReadContracts({
    allowFailure: true,
    contracts: addresses.map((a) => ({
      address: ADDRESSES.token,
      abi: TOKEN_ABI,
      functionName: "balanceOf" as const,
      args: [a] as const,
    })),
    query: { enabled: cfg && addresses.length > 0, refetchInterval: 30_000 },
  });

  const supply = (totalSupply.data as bigint | undefined) ?? (!cfg ? 1_000_000_000n * 10n ** 18n : undefined);

  type Row = { address: string; balance: bigint; eligible: boolean };
  const rows: Row[] = useMemo(() => {
    if (cfg) {
      return addresses.map((a, i) => ({
        address: a,
        balance: (balances.data?.[i]?.result as bigint | undefined) ?? 0n,
        eligible: eligibleSet.has(a.toLowerCase()),
      }));
    }
    return PREVIEW.slice(0, topN).map((h, i) => ({
      address: h.address,
      balance: h.balance,
      eligible: i < 10, // preview: 10 of 12 eligible
    }));
  }, [cfg, addresses, balances.data, eligibleSet, topN]);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((r) => r.address.toLowerCase().includes(q));
  }, [rows, query, searchable]);

  const loading = cfg && (top.isLoading || balances.isLoading);

  return (
    <div className="panel overflow-hidden">
      {searchable ? (
        <div className="px-4 py-3 border-b border-border bg-surface flex items-center justify-between gap-3">
          <p className="label">live ranking · top-{topN}</p>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="search address…"
            className="input !text-[11px] !py-1.5 !w-60"
          />
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-10">#</th>
              <th>address</th>
              <th className="text-right">balance</th>
              <th className="text-right">%supply</th>
              <th className="text-right">small (top {topN})</th>
              <th className="text-right">large (top {LARGE_TOP_N.toString()})</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: topN }).map((_, i) => (
                  <tr key={i}>
                    <td><Skeleton className="h-3 w-4" /></td>
                    <td><Skeleton className="h-3 w-40" /></td>
                    <td className="text-right"><Skeleton className="h-3 w-16" /></td>
                    <td className="text-right"><Skeleton className="h-3 w-10" /></td>
                    <td className="text-right"><Skeleton className="h-3 w-10" /></td>
                    <td className="text-right"><Skeleton className="h-3 w-10" /></td>
                  </tr>
                ))
              : filtered.length === 0
              ? (
                <tr>
                  <td colSpan={6} className="text-center text-text-secondary py-6">no holders match</td>
                </tr>
              )
              : filtered.map((row, i) => {
                  const isMe = me && row.address.toLowerCase() === me.toLowerCase();
                  const inLargeTop = i < Number(LARGE_TOP_N);
                  return (
                    <tr key={row.address} className={isMe ? "is-me" : ""}>
                      <td className="mono text-text-muted">{String(i + 1).padStart(2, "0")}</td>
                      <td>
                        <AddressDisplay address={row.address} />
                        {isMe ? <span className="ml-2 badge-small">YOU</span> : null}
                      </td>
                      <td className="mono text-right text-text">{formatTokens(row.balance)}</td>
                      <td className="mono text-right text-text-secondary">
                        {supply ? `${pct(row.balance, supply).toFixed(2)}%` : "—"}
                      </td>
                      <td className="text-right">
                        {row.eligible ? <span className="text-accent-primary">●</span> : <span className="text-text-muted">○</span>}
                      </td>
                      <td className="text-right">
                        {inLargeTop && row.eligible ? <span className="text-accent-secondary">●</span> : <span className="text-text-muted">○</span>}
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
