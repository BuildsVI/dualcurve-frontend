"use client";

import { useChainId } from "wagmi";
import {
  ADDRESSES,
  CLAIM_WINDOW_DAYS,
  HOOK_FEE_BPS,
  LARGE_LOOKBACK_BLOCKS,
  LARGE_THRESHOLD_WEI,
  LARGE_TOP_N,
  SMALL_LOOKBACK_BLOCKS,
  SMALL_THRESHOLD_WEI,
  SMALL_TOP_N,
  isConfigured,
} from "@/lib/contracts";
import { basescanAddress, formatBps, formatEth, truncateAddress } from "@/lib/format";

export function SystemParams() {
  const chainId = useChainId();

  const params: [string, string][] = [
    ["network", "BNB Chain"],
    ["hook fee", `${formatBps(HOOK_FEE_BPS)} per leg (buy + sell)`],
    ["smallcurve threshold", `${formatEth(SMALL_THRESHOLD_WEI)} BNB`],
    ["smallcurve receivers", `top ${SMALL_TOP_N.toString()}`],
    ["smallcurve lookback", `${SMALL_LOOKBACK_BLOCKS.toString()} blocks (~30s)`],
    ["largecurve threshold", `${formatEth(LARGE_THRESHOLD_WEI)} BNB`],
    ["largecurve receivers", `top ${LARGE_TOP_N.toString()}`],
    ["largecurve lookback", `${LARGE_LOOKBACK_BLOCKS.toString()} blocks (~300s)`],
    ["claim window", `${CLAIM_WINDOW_DAYS.toString()} days`],
    ["ranking size", "100 holders"],
    ["min hold time", "1,800 blocks (~1 h)"],
    ["min balance to rank", "0.1% of supply"],
    ["fee split (default)", "75% small / 25% large"],
    ["renounced", "ownership renounced after init"],
  ];

  const addrs: [string, `0x${string}`][] = [
    ["token", ADDRESSES.token],
    ["holder ranking", ADDRESSES.ranking],
    ["snapshot · small", ADDRESSES.snapSmall],
    ["snapshot · large", ADDRESSES.snapLarge],
    ["smallcurve distributor", ADDRESSES.small],
    ["largecurve accumulator", ADDRESSES.large],
    ["fee router", ADDRESSES.router],
    ["v4 hook", ADDRESSES.hook],
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-border border border-border">
      <div className="bg-surface p-5">
        <p className="label mb-3">protocol parameters</p>
        <ul className="divide-y divide-border/60 text-xs">
          {params.map(([k, v]) => (
            <li key={k} className="flex justify-between py-1.5">
              <span className="text-text-secondary">{k}</span>
              <span className="mono text-text text-right">{v}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="bg-surface p-5">
        <p className="label mb-3">deployed addresses</p>
        <ul className="divide-y divide-border/60 text-xs">
          {addrs.map(([k, v]) => {
            const set = isConfigured(v);
            return (
              <li key={k} className="flex justify-between py-1.5 gap-3">
                <span className="text-text-secondary whitespace-nowrap">{k}</span>
                <span className="mono text-right">
                  {set ? (
                    <a
                      href={basescanAddress(v, chainId)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-text hover:text-accent-primary"
                    >
                      {truncateAddress(v)}
                    </a>
                  ) : (
                    <span className="text-text-muted">— not configured —</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
