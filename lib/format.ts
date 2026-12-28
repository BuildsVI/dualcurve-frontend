// Display-only formatters. All math stays in `bigint` at the data layer.

import { formatUnits } from "viem";

const num = (s: string): string => {
  // Adds thousands separators to the integer part of a decimal string.
  const [whole, frac] = s.split(".");
  const grouped = (whole ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return frac !== undefined ? `${grouped}.${frac}` : grouped;
};

/** Format a wei amount as BNB with `dp` decimals (default 4), trims trailing zeros. */
export function formatEth(wei: bigint | undefined, dp = 4): string {
  if (wei === undefined) return "—";
  if (wei === 0n) return "0";
  const raw = formatUnits(wei, 18);
  const [whole, frac = ""] = raw.split(".");
  const trimmed = frac.slice(0, dp).replace(/0+$/, "");
  return trimmed ? num(`${whole}.${trimmed}`) : num(whole!);
}

/** Format a token amount (18 decimals assumed) with thousands separators and 0 decimals by default. */
export function formatTokens(wei: bigint | undefined, dp = 0): string {
  if (wei === undefined) return "—";
  const raw = formatUnits(wei, 18);
  const [whole, frac = ""] = raw.split(".");
  if (dp === 0) return num(whole!);
  const trimmed = frac.slice(0, dp).replace(/0+$/, "");
  return trimmed ? num(`${whole}.${trimmed}`) : num(whole!);
}

/** Format a fee BPS value (e.g. 6000) as a percent ("60.00%"). */
export function formatBps(bps: bigint | number | undefined): string {
  if (bps === undefined) return "—";
  const n = typeof bps === "bigint" ? Number(bps) : bps;
  return `${(n / 100).toFixed(2)}%`;
}

/** Format a percentage 0..100 with bounded precision. */
export function formatPct(value: number, dp = 1): string {
  if (!isFinite(value)) return "—";
  return `${value.toFixed(dp)}%`;
}

/** Compute pct (0..100) of `part` over `total` as a finite number, clamped 0..100. */
export function pct(part: bigint, total: bigint): number {
  if (total === 0n) return 0;
  // bigint division loses precision — scale up before dividing.
  const scaled = (part * 10000n) / total;
  return Math.min(100, Math.max(0, Number(scaled) / 100));
}

/** Truncate a 0x-address to `0xabcd…1234`. */
export function truncateAddress(addr: string | undefined, head = 6, tail = 4): string {
  if (!addr) return "";
  if (addr.length <= head + tail) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}

/** Countdown from a unix-seconds deadline. Returns `{ expired, label }`. */
export function countdown(deadlineSec: bigint | number | undefined, nowSec?: number):
  { expired: boolean; label: string; remainingSec: number } {
  if (deadlineSec === undefined) return { expired: false, label: "—", remainingSec: 0 };
  const now = nowSec ?? Math.floor(Date.now() / 1000);
  const dl = typeof deadlineSec === "bigint" ? Number(deadlineSec) : deadlineSec;
  const rem = dl - now;
  if (rem <= 0) return { expired: true, label: "Expired", remainingSec: 0 };
  const d = Math.floor(rem / 86400);
  const h = Math.floor((rem % 86400) / 3600);
  const m = Math.floor((rem % 3600) / 60);
  const s = rem % 60;
  if (d > 0) return { expired: false, label: `${d}d ${h}h`, remainingSec: rem };
  if (h > 0) return { expired: false, label: `${h}h ${m}m`, remainingSec: rem };
  if (m > 0) return { expired: false, label: `${m}m ${s}s`, remainingSec: rem };
  return { expired: false, label: `${s}s`, remainingSec: rem };
}

/** Block-count based countdown: returns label like "ready in 7 blocks" or "ready". */
export function blocksRemaining(
  requestBlock: bigint | undefined,
  currentBlock: bigint | undefined,
  lookback: bigint,
): { ready: boolean; label: string; remaining: bigint } {
  if (requestBlock === undefined || currentBlock === undefined) {
    return { ready: false, label: "—", remaining: 0n };
  }
  if (requestBlock === 0n) return { ready: false, label: "no request", remaining: 0n };
  const target = requestBlock + lookback;
  if (currentBlock >= target) return { ready: true, label: "execute now", remaining: 0n };
  const rem = target - currentBlock;
  return { ready: false, label: `${rem.toString()} blocks`, remaining: rem };
}

/** BscScan tx url for a hash on the current chain. */
export function bscscanTx(hash: string | undefined, chainId: number | undefined): string {
  if (!hash) return "#";
  const host = chainId === 97 ? "https://testnet.bscscan.com" : "https://bscscan.com";
  return `${host}/tx/${hash}`;
}

/** BscScan address url for an address on the current chain. */
export function bscscanAddress(addr: string | undefined, chainId: number | undefined): string {
  if (!addr) return "#";
  const host = chainId === 97 ? "https://testnet.bscscan.com" : "https://bscscan.com";
  return `${host}/address/${addr}`;
}

// Backwards-compat aliases so older imports keep working.
export const basescanTx = bscscanTx;
export const basescanAddress = bscscanAddress;
