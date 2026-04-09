"use client";

import { useState, useCallback } from "react";
import { useAppKitProvider, useAppKitAccount, useAppKit } from "@reown/appkit/react";
import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  Keypair,
} from "@solana/web3.js";
import {
  getMint,
  createInitializeMintInstruction,
  createMintToInstruction,
  createFreezeAccountInstruction,
  createThawAccountInstruction,
  createSetAuthorityInstruction,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddress,
  getAccount,
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  AuthorityType,
} from "@solana/spl-token";
import type { Provider } from "@reown/appkit-adapter-solana/react";

const DEVNET_RPC = "https://api.devnet.solana.com";
const connection = new Connection(DEVNET_RPC, "confirmed");

// Card wrapper
function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      {children}
    </div>
  );
}

const inputClass =
  "w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm";
const btnPrimary =
  "bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm";
const btnDanger =
  "bg-red-600 hover:bg-red-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm";
const btnSuccess =
  "bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm";

interface MintInfo {
  address: string;
  supply: string;
  decimals: number;
  mintAuthority: string | null;
  freezeAuthority: string | null;
}

async function signAndSendTransaction(
  transaction: Transaction,
  walletProvider: Provider,
  signers: Keypair[] = []
): Promise<string> {
  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;

  if (signers.length > 0) {
    transaction.partialSign(...signers);
  }

  const signed = await walletProvider.signTransaction(transaction);
  const txid = await connection.sendRawTransaction(signed.serialize());
  await connection.confirmTransaction(
    { signature: txid, blockhash, lastValidBlockHeight },
    "confirmed"
  );
  return txid;
}

export default function SolanaPage() {
  const { walletProvider } = useAppKitProvider<Provider>("solana");
  const { address, isConnected } = useAppKitAccount();
  const { open } = useAppKit();

  const [mintAddress, setMintAddress] = useState("");
  const [mintInput, setMintInput] = useState("");
  const [mintInfo, setMintInfo] = useState<MintInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | "loading";
    message: string;
  } | null>(null);

  // Check if connected to Solana
  const isSolana = isConnected && address && !address.startsWith("0x");
  const publicKey = isSolana ? new PublicKey(address) : null;

  // Persist mint address
  useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("rwa-solana-mint");
      if (saved) {
        setMintAddress(saved);
        setMintInput(saved);
      }
    }
  });

  // Load mint info
  const loadMintInfo = useCallback(async (addr: string) => {
    setLoading(true);
    setMintInfo(null);
    try {
      const mintPk = new PublicKey(addr);
      const info = await getMint(connection, mintPk);
      setMintInfo({
        address: addr,
        supply: info.supply.toString(),
        decimals: info.decimals,
        mintAuthority: info.mintAuthority?.toBase58() ?? null,
        freezeAuthority: info.freezeAuthority?.toBase58() ?? null,
      });
    } catch (e: any) {
      setStatus({ type: "error", message: `Failed to load mint: ${e.message}` });
    }
    setLoading(false);
  }, []);

  const handleLoadMint = () => {
    try {
      new PublicKey(mintInput); // validate
      setMintAddress(mintInput);
      localStorage.setItem("rwa-solana-mint", mintInput);
      loadMintInfo(mintInput);
    } catch {
      setStatus({ type: "error", message: "Invalid Solana address" });
    }
  };

  // --- Create New Token ---
  const [createDecimals, setCreateDecimals] = useState("9");

  const handleCreateToken = async () => {
    if (!publicKey || !walletProvider) return;
    setStatus({ type: "loading", message: "Creating token..." });
    try {
      const mintKeypair = Keypair.generate();
      const lamports = await getMinimumBalanceForRentExemptMint(connection);
      const decimals = parseInt(createDecimals) || 9;

      const transaction = new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: publicKey,
          newAccountPubkey: mintKeypair.publicKey,
          space: MINT_SIZE,
          lamports,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMintInstruction(
          mintKeypair.publicKey,
          decimals,
          publicKey, // mint authority
          publicKey, // freeze authority
          TOKEN_PROGRAM_ID
        )
      );
      transaction.feePayer = publicKey;

      const txid = await signAndSendTransaction(
        transaction,
        walletProvider,
        [mintKeypair]
      );

      const newMintAddr = mintKeypair.publicKey.toBase58();
      setMintAddress(newMintAddr);
      setMintInput(newMintAddr);
      localStorage.setItem("rwa-solana-mint", newMintAddr);

      setStatus({
        type: "success",
        message: `Token created! Mint: ${newMintAddr} | Tx: ${txid}`,
      });
      loadMintInfo(newMintAddr);
    } catch (e: any) {
      setStatus({ type: "error", message: `Create failed: ${e.message}` });
    }
  };

  // --- Mint Tokens ---
  const [mintRecipient, setMintRecipient] = useState("");
  const [mintAmount, setMintAmountValue] = useState("");

  const handleMintTokens = async () => {
    if (!publicKey || !walletProvider || !mintAddress) return;
    setStatus({ type: "loading", message: "Minting tokens..." });
    try {
      const mintPk = new PublicKey(mintAddress);
      const recipient = new PublicKey(mintRecipient);
      const decimals = mintInfo?.decimals ?? 9;
      const amount = BigInt(
        Math.floor(parseFloat(mintAmount) * 10 ** decimals)
      );

      const ata = await getAssociatedTokenAddress(mintPk, recipient);
      const transaction = new Transaction();

      // Create ATA if it doesn't exist
      const ataInfo = await connection.getAccountInfo(ata);
      if (!ataInfo) {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            publicKey, // payer
            ata,
            recipient,
            mintPk
          )
        );
      }

      transaction.add(
        createMintToInstruction(mintPk, ata, publicKey, amount)
      );
      transaction.feePayer = publicKey;

      const txid = await signAndSendTransaction(transaction, walletProvider);
      setStatus({ type: "success", message: `Minted! Tx: ${txid}` });
      loadMintInfo(mintAddress);
    } catch (e: any) {
      setStatus({ type: "error", message: `Mint failed: ${e.message}` });
    }
  };

  // --- Freeze / Unfreeze ---
  const [freezeWallet, setFreezeWallet] = useState("");

  const handleFreezeAccount = async () => {
    if (!publicKey || !walletProvider || !mintAddress) return;
    setStatus({ type: "loading", message: "Freezing account..." });
    try {
      const mintPk = new PublicKey(mintAddress);
      const walletPk = new PublicKey(freezeWallet);
      const ata = await getAssociatedTokenAddress(mintPk, walletPk);

      const transaction = new Transaction().add(
        createFreezeAccountInstruction(ata, mintPk, publicKey)
      );
      transaction.feePayer = publicKey;

      const txid = await signAndSendTransaction(transaction, walletProvider);
      setStatus({ type: "success", message: `Account frozen! Tx: ${txid}` });
    } catch (e: any) {
      setStatus({ type: "error", message: `Freeze failed: ${e.message}` });
    }
  };

  const handleUnfreezeAccount = async () => {
    if (!publicKey || !walletProvider || !mintAddress) return;
    setStatus({ type: "loading", message: "Unfreezing account..." });
    try {
      const mintPk = new PublicKey(mintAddress);
      const walletPk = new PublicKey(freezeWallet);
      const ata = await getAssociatedTokenAddress(mintPk, walletPk);

      const transaction = new Transaction().add(
        createThawAccountInstruction(ata, mintPk, publicKey)
      );
      transaction.feePayer = publicKey;

      const txid = await signAndSendTransaction(transaction, walletProvider);
      setStatus({
        type: "success",
        message: `Account unfrozen! Tx: ${txid}`,
      });
    } catch (e: any) {
      setStatus({ type: "error", message: `Unfreeze failed: ${e.message}` });
    }
  };

  // --- Check Token Account Status ---
  const [checkWallet, setCheckWallet] = useState("");
  const [accountStatus, setAccountStatus] = useState<string | null>(null);

  const handleCheckAccount = async () => {
    try {
      const mintPk = new PublicKey(mintAddress);
      const walletPk = new PublicKey(checkWallet);
      const ata = await getAssociatedTokenAddress(mintPk, walletPk);
      const account = await getAccount(connection, ata);
      setAccountStatus(
        account.isFrozen ? "FROZEN" : `ACTIVE (Balance: ${account.amount.toString()})`
      );
    } catch (e: any) {
      setAccountStatus(`Error: ${e.message}`);
    }
  };

  // --- Transfer Authority ---
  const [newMintAuthority, setNewMintAuthority] = useState("");
  const [newFreezeAuthority, setNewFreezeAuthority] = useState("");

  const handleTransferMintAuthority = async () => {
    if (!publicKey || !walletProvider || !mintAddress) return;
    setStatus({ type: "loading", message: "Transferring mint authority..." });
    try {
      const mintPk = new PublicKey(mintAddress);
      const newAuth = newMintAuthority ? new PublicKey(newMintAuthority) : null;

      const transaction = new Transaction().add(
        createSetAuthorityInstruction(
          mintPk,
          publicKey,
          AuthorityType.MintTokens,
          newAuth
        )
      );
      transaction.feePayer = publicKey;

      const txid = await signAndSendTransaction(transaction, walletProvider);
      setStatus({
        type: "success",
        message: `Mint authority transferred! Tx: ${txid}`,
      });
      loadMintInfo(mintAddress);
    } catch (e: any) {
      setStatus({
        type: "error",
        message: `Transfer failed: ${e.message}`,
      });
    }
  };

  const handleTransferFreezeAuthority = async () => {
    if (!publicKey || !walletProvider || !mintAddress) return;
    setStatus({
      type: "loading",
      message: "Transferring freeze authority...",
    });
    try {
      const mintPk = new PublicKey(mintAddress);
      const newAuth = newFreezeAuthority
        ? new PublicKey(newFreezeAuthority)
        : null;

      const transaction = new Transaction().add(
        createSetAuthorityInstruction(
          mintPk,
          publicKey,
          AuthorityType.FreezeAccount,
          newAuth
        )
      );
      transaction.feePayer = publicKey;

      const txid = await signAndSendTransaction(transaction, walletProvider);
      setStatus({
        type: "success",
        message: `Freeze authority transferred! Tx: ${txid}`,
      });
      loadMintInfo(mintAddress);
    } catch (e: any) {
      setStatus({
        type: "error",
        message: `Transfer failed: ${e.message}`,
      });
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-2">Solana Token Manager</h1>
      <p className="text-gray-400 mb-8">
        Create and manage SPL tokens on Solana Devnet
      </p>

      {!isSolana && (
        <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-xl p-6 text-center mb-6">
          <p className="text-yellow-400 mb-3">
            Connect a Solana wallet (Phantom, Solflare) to manage tokens.
          </p>
          <button
            className={btnPrimary}
            onClick={() => open({ view: "Connect" })}
          >
            Connect Wallet
          </button>
        </div>
      )}

      {/* Status Banner */}
      {status && (
        <div
          className={`rounded-xl p-4 mb-6 text-sm ${
            status.type === "success"
              ? "bg-green-900/20 border border-green-700/30 text-green-400"
              : status.type === "error"
              ? "bg-red-900/20 border border-red-700/30 text-red-400"
              : "bg-blue-900/20 border border-blue-700/30 text-blue-400"
          }`}
        >
          <div className="flex justify-between items-start">
            <p className="break-all">{status.message}</p>
            <button
              className="text-gray-500 hover:text-gray-300 ml-4 flex-shrink-0"
              onClick={() => setStatus(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Create Token */}
      <Card title="Create New SPL Token">
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="text-xs text-gray-500 mb-1 block">
              Decimals
            </label>
            <input
              className={inputClass}
              type="number"
              min="0"
              max="9"
              value={createDecimals}
              onChange={(e) => setCreateDecimals(e.target.value)}
            />
          </div>
          <button
            className={btnPrimary}
            disabled={!isSolana}
            onClick={handleCreateToken}
          >
            Create Token
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Creates a new SPL token with you as mint authority and freeze
          authority.
        </p>
      </Card>

      {/* Load Existing */}
      <div className="mt-6">
        <Card title="Load Existing Token">
          <div className="flex gap-3">
            <input
              className={inputClass}
              placeholder="Token mint address..."
              value={mintInput}
              onChange={(e) => setMintInput(e.target.value)}
            />
            <button className={btnPrimary} onClick={handleLoadMint}>
              Load
            </button>
          </div>
        </Card>
      </div>

      {/* Token Info */}
      {mintInfo && (
        <div className="mt-6 space-y-6">
          <Card title="Token Information">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="col-span-2 md:col-span-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Mint Address
                </p>
                <p className="font-mono text-sm break-all">
                  {mintInfo.address}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Supply
                </p>
                <p className="font-medium">
                  {(
                    Number(mintInfo.supply) /
                    10 ** mintInfo.decimals
                  ).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Decimals
                </p>
                <p className="font-medium">{mintInfo.decimals}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Mint Authority
                </p>
                <p className="font-mono text-sm break-all">
                  {mintInfo.mintAuthority ?? (
                    <span className="text-red-400">Revoked</span>
                  )}
                </p>
              </div>
              <div className="col-span-2 md:col-span-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Freeze Authority
                </p>
                <p className="font-mono text-sm break-all">
                  {mintInfo.freezeAuthority ?? (
                    <span className="text-red-400">Revoked</span>
                  )}
                </p>
              </div>
            </div>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Mint Tokens */}
            <Card title="Mint Tokens">
              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Recipient wallet address"
                  value={mintRecipient}
                  onChange={(e) => setMintRecipient(e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="Amount"
                  type="number"
                  min="0"
                  value={mintAmount}
                  onChange={(e) => setMintAmountValue(e.target.value)}
                />
                <button
                  className={btnPrimary}
                  disabled={!isSolana || !mintRecipient || !mintAmount}
                  onClick={handleMintTokens}
                >
                  Mint
                </button>
              </div>
            </Card>

            {/* Freeze / Unfreeze */}
            <Card title="Freeze / Unfreeze Account">
              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Wallet address to freeze/unfreeze"
                  value={freezeWallet}
                  onChange={(e) => setFreezeWallet(e.target.value)}
                />
                <div className="flex gap-3">
                  <button
                    className={btnDanger}
                    disabled={!isSolana || !freezeWallet}
                    onClick={handleFreezeAccount}
                  >
                    Freeze
                  </button>
                  <button
                    className={btnSuccess}
                    disabled={!isSolana || !freezeWallet}
                    onClick={handleUnfreezeAccount}
                  >
                    Unfreeze
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  Freezes/unfreezes the associated token account for this
                  wallet.
                </p>
              </div>
            </Card>
          </div>

          {/* Check Account */}
          <Card title="Check Token Account Status">
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <input
                  className={inputClass}
                  placeholder="Wallet address to check"
                  value={checkWallet}
                  onChange={(e) => {
                    setCheckWallet(e.target.value);
                    setAccountStatus(null);
                  }}
                />
              </div>
              <button
                className={btnPrimary}
                disabled={!checkWallet || !mintAddress}
                onClick={handleCheckAccount}
              >
                Check
              </button>
            </div>
            {accountStatus && (
              <p
                className={`text-sm mt-3 font-medium ${
                  accountStatus.startsWith("FROZEN")
                    ? "text-red-400"
                    : accountStatus.startsWith("ACTIVE")
                    ? "text-green-400"
                    : "text-yellow-400"
                }`}
              >
                {accountStatus}
              </p>
            )}
          </Card>

          {/* Authority Management */}
          <Card title="Authority Management (Governance)">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-3">
                  Transfer Mint Authority
                </h4>
                <div className="space-y-3">
                  <input
                    className={inputClass}
                    placeholder="New mint authority (leave empty to revoke)"
                    value={newMintAuthority}
                    onChange={(e) => setNewMintAuthority(e.target.value)}
                  />
                  <button
                    className={btnDanger}
                    disabled={!isSolana}
                    onClick={handleTransferMintAuthority}
                  >
                    Transfer Mint Authority
                  </button>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-3">
                  Transfer Freeze Authority
                </h4>
                <div className="space-y-3">
                  <input
                    className={inputClass}
                    placeholder="New freeze authority (leave empty to revoke)"
                    value={newFreezeAuthority}
                    onChange={(e) => setNewFreezeAuthority(e.target.value)}
                  />
                  <button
                    className={btnDanger}
                    disabled={!isSolana}
                    onClick={handleTransferFreezeAuthority}
                  >
                    Transfer Freeze Authority
                  </button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
