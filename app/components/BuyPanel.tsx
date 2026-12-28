"use client";

import { useMemo, useState } from "react";
import { useAccount, useBalance } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { ADDRESSES, HOOK_FEE_BPS, isConfigured, uniswapBuyUrl } from "@/lib/contracts";
import { formatEth } from "@/lib/format";
import { Skeleton } from "./Skeleton";

const PRESETS = ["0.05", "0.1", "0.5", "1.0"] as const;

export function BuyPanel() {
  const { isConnected, address } = useAccount();
  const [amount, setAmount] = useState<string>("0.1");

  const { data: bal } = useBalance({
    address,
    query: { enabled: Boolean(address), refetchInterval: 20_000 },
  });

  const parsed = useMemo(() => {
    const n = Number(amount);
    return isFinite(n) && n > 0 ? n : 0;
  }, [amount]);

  const fee5pct = parsed * 0.05;
  const youReceiveEth = parsed - fee5pct;

  const tokenSet = isConfigured(ADDRESSES.token);
  const swapUrl = uniswapBuyUrl(parsed > 0 ? amount : undefined);
  const ctaDisabled = !tokenSet || parsed <= 0;

  const overspend = isConnected && bal && parsed > 0
    ? Number(formatEth(bal.value, 6)) < parsed
    : false;

  return (
    <div className="panel p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Left: amount input + presets */}
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="label">amount in</p>
            <p className="text-[10px] text-text-muted">
              wallet balance:&nbsp;
              {isConnected ? (
                bal ? <span className="text-text-secondary mono">{formatEth(bal.value, 4)} BNB</span> : <Skeleton className="h-3 w-12" />
              ) : (
                <span className="text-text-muted">—</span>
              )}
            </p>
          </div>
          <div className="flex">
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              inputMode="decimal"
              placeholder="0.0"
              className="input !text-2xl !py-3 !pl-4 !pr-3 flex-1"
            />
            <span className="border border-l-0 border-border bg-surface-elevated px-4 flex items-center text-sm text-text-secondary">
              BNB
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(p)}
                className="btn-ghost !py-1 !px-2 !text-[10px]"
              >
                [ {p} bnb ]
              </button>
            ))}
            {bal ? (
              <button
                type="button"
                onClick={() => setAmount(formatEth(bal.value, 4))}
                className="btn-ghost !py-1 !px-2 !text-[10px] text-accent-secondary"
              >
                [ max ]
              </button>
            ) : null}
          </div>

          {overspend ? (
            <p className="text-[10px] text-warn">
              ⚠ amount exceeds wallet balance
            </p>
          ) : null}

          {!isConnected ? (
            <div className="pt-1">
              <ConnectButton.Custom>
                {({ openConnectModal, mounted }) => (
                  <button
                    type="button"
                    onClick={openConnectModal}
                    disabled={!mounted}
                    className="btn-primary"
                  >
                    [ connect wallet ]
                  </button>
                )}
              </ConnectButton.Custom>
            </div>
          ) : (
            <div className="pt-1">
              <a
                href={ctaDisabled ? undefined : swapUrl}
                target={ctaDisabled ? undefined : "_blank"}
                rel="noreferrer"
                className={`btn-primary inline-flex ${ctaDisabled ? "pointer-events-none opacity-40" : ""}`}
                aria-disabled={ctaDisabled}
              >
                [ buy {parsed > 0 ? amount : ""} bnb on uniswap ↗ ]
              </a>
              {!tokenSet ? (
                <p className="mt-2 text-[10px] text-text-muted">
                  token address not set — fill <code className="text-text">NEXT_PUBLIC_TOKEN_ADDRESS</code> after deploy.
                </p>
              ) : (
                <p className="mt-2 text-[10px] text-text-muted">
                  redirects to the official Uniswap v4 interface with BNB → DCRV preset.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right: receipt-style breakdown */}
        <div className="panel-elevated p-4 text-xs space-y-2">
          <p className="label-strong">receipt · estimated</p>
          <div className="divider" />
          <Row k="you pay" v={`${parsed > 0 ? amount : "0"} BNB`} />
          <Row k="hook fee (5%)" v={`-${fee5pct.toFixed(6)} BNB`} muted />
          <Row k="effective input" v={`${(parsed - fee5pct).toFixed(6)} BNB`} accent />
          <div className="divider" />
          <Row k="goes to small (75%)" v={`${(fee5pct * 0.75).toFixed(6)} BNB`} muted />
          <Row k="goes to large (25%)" v={`${(fee5pct * 0.25).toFixed(6)} BNB`} muted />
          <div className="divider" />
          <p className="text-[10px] text-text-muted leading-snug">
            on sell, an equivalent 5% is taken from your BNB output and routed the same way.
            you receive {youReceiveEth.toFixed(6)} BNB-equivalent of DCRV after fee.
          </p>
        </div>
      </div>
    </div>
  );
}

function Row({
  k,
  v,
  muted,
  accent,
}: {
  k: string;
  v: string;
  muted?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between gap-2 items-baseline">
      <span className={muted ? "text-text-muted" : "text-text-secondary"}>{k}</span>
      <span className={`mono ${accent ? "text-accent-secondary" : muted ? "text-text-muted" : "text-text"}`}>{v}</span>
    </div>
  );
}
