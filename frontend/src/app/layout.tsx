import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import Web3Provider from "@/context/Web3Provider";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "RWA Tokenization Platform POC - EVM & Solana",
  description:
    "A proof of concept for creating and managing tokenized real-world assets and stocks on EVM and Solana",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headersList = await headers();
  const cookies = headersList.get("cookie");

  return (
    <html lang="en">
      <body>
        <Web3Provider cookies={cookies}>
          <Navbar />
          {children}
          <footer className="border-t border-gray-800 py-6 text-center text-sm text-gray-500">
            &copy; {new Date().getFullYear()} Sean Michael Suntoso. All rights reserved.
          </footer>
        </Web3Provider>
      </body>
    </html>
  );
}
