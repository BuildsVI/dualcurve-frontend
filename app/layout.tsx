import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Providers } from "./providers";
import { ConnectWalletButton } from "./components/ConnectWalletButton";
import { NetworkGuard } from "./components/NetworkGuard";
import "./globals.css";

export const metadata: Metadata = {
  title: "dualcurve — fee redistribution protocol on BNB",
  description:
    "DualCurve captures a 5% hook fee on every Uniswap v4 swap (buy + sell) on BNB Chain and redistributes it to token holders via two on-chain curves.",
  icons: { icon: "/logo.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>
          <Header />
          <NetworkGuard />
          <main className="mx-auto w-full max-w-[1200px] px-5 sm:px-7 pb-24">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-7 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/logo.svg" alt="" width={28} height={28} priority />
          <span className="wm text-[18px]">
            <span className="dual">dual</span><span className="curve">curve</span>
          </span>
          <span className="hidden sm:inline text-text-muted text-[11px] tracking-wider ml-1">—</span>
          <span className="hidden sm:inline tag text-[10px]" style={{ letterSpacing: "0.24em" }}>BNB</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-[11px]">
          <Anchor href="/#curves">Curves</Anchor>
          <Anchor href="/#holders">Holders</Anchor>
          <Anchor href="/#rounds">Rounds</Anchor>
          <Anchor href="/#system">System</Anchor>
          <Anchor href="/docs">Docs</Anchor>
        </nav>

        <ConnectWalletButton />
      </div>
    </header>
  );
}

function Anchor({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="px-2 py-1 uppercase tracking-wider text-text-secondary hover:text-text border border-transparent hover:border-border"
    >
      {children}
    </a>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border mt-12">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-7 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] uppercase tracking-wider text-text-muted">
        <span className="flex items-center gap-2">
          <span className="wm text-[12px]">
            <span className="dual">dual</span><span className="curve">curve</span>
          </span>
          <span className="text-text-faint">·</span>
          <span>bnb · uniswap v4 hook</span>
        </span>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">
            built for transparency. no upgradability.
          </span>
        </div>
      </div>
    </footer>
  );
}
