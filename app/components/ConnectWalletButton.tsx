"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { truncateAddress } from "@/lib/format";

/**
 * Custom-styled wrapper around RainbowKit's `ConnectButton.Custom`.
 *
 * Visual: terminal-style outlined button with a soft green accent, in three
 * states: disconnected ("connect wallet"), wrong-network ("wrong network"),
 * connected (chain pill + truncated address). Clicking opens the standard
 * RainbowKit modal so wallet selection works as expected (Rabby, MetaMask,
 * Phantom, WalletConnect, etc.).
 */
type Variant = "default" | "compact";

export function ConnectWalletButton({ variant = "default" }: { variant?: Variant }) {
  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        const ready = mounted && authenticationStatus !== "loading";
        const connected =
          ready && account && chain && (!authenticationStatus || authenticationStatus === "authenticated");

        // SSR / pre-mount placeholder — visible button shape so the CTA
        // appears immediately on first paint. Becomes interactive once
        // RainbowKit hydrates.
        if (!ready) {
          return (
            <button
              type="button"
              disabled
              className="cta-connect"
              style={{ pointerEvents: "none" }}
            >
              {variant === "compact" ? "Connect" : "Connect wallet"}
            </button>
          );
        }

        if (!connected) {
          return (
            <button type="button" onClick={openConnectModal} className="cta-connect">
              {variant === "compact" ? "Connect" : "Connect wallet"}
            </button>
          );
        }

        if (chain.unsupported) {
          return (
            <button type="button" onClick={openChainModal} className="cta-connect cta-connect--warn">
              Wrong network
            </button>
          );
        }

        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openChainModal}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 text-[10px] uppercase tracking-wider text-text-secondary border border-border hover:border-border-active"
              title={chain.name}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-ok" />
              {chain.name ?? "Base"}
            </button>
            <button type="button" onClick={openAccountModal} className="cta-connect">
              {account.displayName ?? truncateAddress(account.address)}
            </button>
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
