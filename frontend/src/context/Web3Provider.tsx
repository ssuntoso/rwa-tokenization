"use client";

import { wagmiAdapter, solanaAdapter, projectId, networks } from "@/config";
import { createAppKit } from "@reown/appkit/react";
import { sepolia, solanaDevnet } from "@reown/appkit/networks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { type ReactNode } from "react";
import { cookieToInitialState, WagmiProvider, type Config } from "wagmi";

const queryClient = new QueryClient();

const metadata = {
  name: "RWA Tokenization",
  description: "RWA & Stock Tokenization Platform",
  url: "https://rwa-tokenization.vercel.app",
  icons: ["https://avatars.githubusercontent.com/u/179229932"],
};

createAppKit({
  adapters: [wagmiAdapter, solanaAdapter],
  projectId,
  networks: [sepolia, solanaDevnet],
  metadata,
  themeMode: "dark",
  features: {
    analytics: true,
    socials: false,
    email: false,
  },
});

export default function Web3Provider({
  children,
  cookies,
}: {
  children: ReactNode;
  cookies: string | null;
}) {
  const initialState = cookieToInitialState(
    wagmiAdapter.wagmiConfig as Config,
    cookies
  );

  return (
    <WagmiProvider
      config={wagmiAdapter.wagmiConfig as Config}
      initialState={initialState}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
