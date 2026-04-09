# RWA & Stock Tokenization Platform

A full-stack tokenization platform for creating and managing real-world asset (RWA) and stock tokens on **EVM (Sepolia)** and **Solana (Devnet)** blockchains.

Built with Next.js, Tailwind CSS, Reown AppKit (WalletConnect), OpenZeppelin, and Solana SPL Token. 

Demo PoC: [https://rwa-poc.seansuntoso.com](https://rwa-poc.seansuntoso.com)

## Features

- **Mint & Burn** — Issue new tokens or redeem existing ones
- **Freeze / Unfreeze Accounts** — Restrict individual accounts for compliance
- **Pause Transfers** — Emergency pause all token activity
- **Governance** — Transfer ownership and authority controls
- **Multi-chain** — Manage EVM (Sepolia) and Solana (Devnet) tokens from one UI
- **Wallet Connect** — Connect via MetaMask, Phantom, Solflare, and more through Reown AppKit

## Project Structure

```
├── evm/                    # Hardhat project (Solidity smart contract)
│   ├── contracts/
│   │   └── RWAToken.sol    # ERC-20 with mint, freeze, pause, ownable
│   ├── scripts/
│   │   └── deploy.js       # Deployment script for Sepolia
│   └── hardhat.config.js
├── frontend/               # Next.js 14 + Tailwind CSS
│   └── src/
│       ├── app/            # Pages (dashboard, /evm, /solana)
│       ├── components/     # Navbar
│       ├── config/         # Reown AppKit + wagmi + Solana adapter config
│       ├── context/        # Web3Provider (WagmiProvider + AppKit)
│       └── lib/            # Contract ABI + bytecode
└── solana/                 # (SPL tokens are created directly from the frontend)
```

## Prerequisites

- **Node.js** v18+ and **npm**
- A **Reown (WalletConnect) Project ID** — get one free at [https://cloud.reown.com](https://cloud.reown.com)
- A browser wallet:
  - EVM: MetaMask or any WalletConnect-compatible wallet
  - Solana: Phantom or Solflare
- A funded Sepolia wallet for deploying EVM tokens

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/ssuntoso/rwa-tokenization.git
cd rwa-tokenization
```

### 2. Install dependencies

```bash
cd frontend
npm install
```

### 3. Configure environment variables

```bash
cd frontend
cp .env.local.example .env.local
```

Edit `.env.local` and add your Reown project ID:

```
NEXT_PUBLIC_PROJECT_ID=your_reown_project_id_here
```

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### EVM (Sepolia)

1. Connect an EVM wallet (e.g., MetaMask) and switch to Sepolia
2. **Deploy a new token** — enter a name, symbol, and initial supply, then click **Deploy Token**. The contract is deployed directly from your browser.
3. Or **load an existing token** by pasting a previously deployed contract address
4. Use the dashboard to:
   - **Mint** tokens to any address (owner only)
   - **Burn** tokens from your own balance
   - **Freeze / Unfreeze** accounts (owner only)
   - **Pause / Unpause** all transfers (owner only)
   - **Transfer Ownership** to a new address (owner only)

### Solana (Devnet)

1. Connect a Solana wallet (e.g., Phantom) on Devnet
2. **Create** a new SPL token directly from the UI (you become mint + freeze authority)
3. Or **Load** an existing token mint address
4. Use the dashboard to:
   - **Mint** tokens to any wallet (creates associated token account automatically)
   - **Freeze / Unfreeze** token accounts
   - **Check** account status (frozen/active + balance)
   - **Transfer** mint authority or freeze authority to another wallet (or revoke)

> Make sure your Solana wallet is funded with devnet SOL. Get some from [https://faucet.solana.com](https://faucet.solana.com).

## Deploying to Vercel

```bash
cd frontend
npx vercel
```

Set the environment variable `NEXT_PUBLIC_PROJECT_ID` in your Vercel project settings.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Solidity 0.8.20, OpenZeppelin v5, Hardhat |
| Solana | SPL Token (via @solana/spl-token) |
| Frontend | Next.js 14, React 18, Tailwind CSS |
| Wallet | Reown AppKit (WalletConnect), wagmi v2, viem |
| Networks | Sepolia (EVM testnet), Solana Devnet |
