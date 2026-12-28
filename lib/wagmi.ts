import { http } from "wagmi";
import { bsc, bscTestnet, mainnet } from "wagmi/chains";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://bsc-dataseed.bnbchain.org";
const WC_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";

// `getDefaultConfig` requires a non-empty projectId at runtime — fall back to a
// known placeholder for local dev so the page still renders. Users who plan to
// connect via WalletConnect must fill the env var.
const projectId = WC_ID !== "" ? WC_ID : "DUALCURVE_PLACEHOLDER";

// `mainnet` is included only as a read-only transport for ENS resolution —
// it does NOT show up in the network switcher because the supported network
// gate in `NetworkGuard` only allows bsc + bsc-testnet.
export const config = getDefaultConfig({
  appName: "DualCurve",
  projectId,
  chains: [bsc, bscTestnet, mainnet],
  transports: {
    [bsc.id]: http(RPC_URL),
    [bscTestnet.id]: http("https://data-seed-prebsc-1-s1.bnbchain.org:8545"),
    [mainnet.id]: http("https://ethereum-rpc.publicnode.com"),
  },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
