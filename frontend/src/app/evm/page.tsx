"use client";

import { useState, useEffect } from "react";
import {
  useAccount,
  useReadContracts,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useDeployContract,
} from "wagmi";
import { parseUnits, formatUnits, isAddress } from "viem";
import { sepolia } from "wagmi/chains";
import { RWA_TOKEN_ABI } from "@/lib/contracts";
import { RWA_TOKEN_BYTECODE } from "@/lib/bytecode";

// Reusable card wrapper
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

// Transaction status display
function TxStatus({
  isPending,
  isConfirming,
  isConfirmed,
  error,
  hash,
}: {
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  error: Error | null;
  hash?: `0x${string}`;
}) {
  if (isPending) return <p className="text-yellow-400 text-sm mt-2">Confirm in your wallet...</p>;
  if (isConfirming) return <p className="text-blue-400 text-sm mt-2">Waiting for confirmation...</p>;
  if (isConfirmed)
    return (
      <p className="text-green-400 text-sm mt-2">
        Confirmed!{" "}
        {hash && (
          <a
            href={`https://sepolia.etherscan.io/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            View on Etherscan
          </a>
        )}
      </p>
    );
  if (error)
    return (
      <p className="text-red-400 text-sm mt-2">
        Error: {(error as any)?.shortMessage || error.message}
      </p>
    );
  return null;
}

const inputClass =
  "w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm";
const btnPrimary =
  "bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm";
const btnDanger =
  "bg-red-600 hover:bg-red-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm";
const btnSuccess =
  "bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors text-sm";

export default function EVMPage() {
  const { address: walletAddress, isConnected } = useAccount();
  const [contractAddress, setContractAddress] = useState("");
  const [addressInput, setAddressInput] = useState("");

  // Deploy state
  const [deployName, setDeployName] = useState("");
  const [deploySymbol, setDeploySymbol] = useState("");
  const [deploySupply, setDeploySupply] = useState("");
  const {
    deployContract,
    data: deployHash,
    isPending: deployPending,
    error: deployError,
  } = useDeployContract();
  const {
    isLoading: deployConfirming,
    isSuccess: deployConfirmed,
    data: deployReceipt,
  } = useWaitForTransactionReceipt({ hash: deployHash });

  // When deploy is confirmed, auto-load the new contract
  useEffect(() => {
    if (deployConfirmed && deployReceipt?.contractAddress) {
      const addr = deployReceipt.contractAddress;
      setContractAddress(addr);
      setAddressInput(addr);
      localStorage.setItem("rwa-evm-contract", addr);
    }
  }, [deployConfirmed, deployReceipt]);

  const handleDeploy = () => {
    if (!deployName || !deploySymbol) return;
    deployContract({
      abi: RWA_TOKEN_ABI,
      bytecode: RWA_TOKEN_BYTECODE,
      args: [deployName, deploySymbol, BigInt(deploySupply || "0")],
      chainId: sepolia.id,
    });
  };

  // Persist contract address
  useEffect(() => {
    const saved = localStorage.getItem("rwa-evm-contract");
    if (saved && isAddress(saved)) {
      setContractAddress(saved);
      setAddressInput(saved);
    }
  }, []);

  const validContract = contractAddress !== "" && isAddress(contractAddress);
  const contractAddr = contractAddress as `0x${string}`;

  // Read all token info in one batch
  const { data: tokenData, refetch: refetchToken } = useReadContracts({
    contracts: [
      { address: contractAddr, abi: RWA_TOKEN_ABI, functionName: "name", chainId: sepolia.id },
      { address: contractAddr, abi: RWA_TOKEN_ABI, functionName: "symbol", chainId: sepolia.id },
      { address: contractAddr, abi: RWA_TOKEN_ABI, functionName: "decimals", chainId: sepolia.id },
      { address: contractAddr, abi: RWA_TOKEN_ABI, functionName: "totalSupply", chainId: sepolia.id },
      { address: contractAddr, abi: RWA_TOKEN_ABI, functionName: "owner", chainId: sepolia.id },
      { address: contractAddr, abi: RWA_TOKEN_ABI, functionName: "paused", chainId: sepolia.id },
    ],
    query: { enabled: validContract },
  });

  const tokenName = tokenData?.[0]?.result as string | undefined;
  const tokenSymbol = tokenData?.[1]?.result as string | undefined;
  const tokenDecimals = (tokenData?.[2]?.result as number) ?? 18;
  const totalSupply = tokenData?.[3]?.result as bigint | undefined;
  const owner = tokenData?.[4]?.result as string | undefined;
  const paused = tokenData?.[5]?.result as boolean | undefined;

  // Read user balance
  const { data: userBalance } = useReadContract({
    address: contractAddr,
    abi: RWA_TOKEN_ABI,
    functionName: "balanceOf",
    args: [walletAddress!],
    chainId: sepolia.id,
    query: { enabled: validContract && !!walletAddress },
  });

  const isOwner =
    owner && walletAddress && owner.toLowerCase() === walletAddress.toLowerCase();

  // --- Mint ---
  const [mintTo, setMintTo] = useState("");
  const [mintAmount, setMintAmount] = useState("");
  const { writeContract: writeMint, data: mintHash, isPending: mintPending, error: mintError, reset: resetMint } = useWriteContract();
  const { isLoading: mintConfirming, isSuccess: mintConfirmed } = useWaitForTransactionReceipt({ hash: mintHash });

  const handleMint = () => {
    if (!isAddress(mintTo) || !mintAmount) return;
    writeMint({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "mint",
      args: [mintTo as `0x${string}`, parseUnits(mintAmount, tokenDecimals)],
      chainId: sepolia.id,
    });
  };

  // --- Burn ---
  const [burnAmount, setBurnAmount] = useState("");
  const { writeContract: writeBurn, data: burnHash, isPending: burnPending, error: burnError, reset: resetBurn } = useWriteContract();
  const { isLoading: burnConfirming, isSuccess: burnConfirmed } = useWaitForTransactionReceipt({ hash: burnHash });

  const handleBurn = () => {
    if (!burnAmount) return;
    writeBurn({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "burn",
      args: [parseUnits(burnAmount, tokenDecimals)],
      chainId: sepolia.id,
    });
  };

  // --- Freeze / Unfreeze ---
  const [freezeAddr, setFreezeAddr] = useState("");
  const { writeContract: writeFreeze, data: freezeHash, isPending: freezePending, error: freezeError, reset: resetFreeze } = useWriteContract();
  const { isLoading: freezeConfirming, isSuccess: freezeConfirmed } = useWaitForTransactionReceipt({ hash: freezeHash });

  const handleFreeze = () => {
    if (!isAddress(freezeAddr)) return;
    writeFreeze({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "freezeAccount",
      args: [freezeAddr as `0x${string}`],
      chainId: sepolia.id,
    });
  };

  const handleUnfreeze = () => {
    if (!isAddress(freezeAddr)) return;
    writeFreeze({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "unfreezeAccount",
      args: [freezeAddr as `0x${string}`],
      chainId: sepolia.id,
    });
  };

  // --- Check Frozen ---
  const [checkFreezeAddr, setCheckFreezeAddr] = useState("");
  const { data: frozenStatus, refetch: refetchFrozen } = useReadContract({
    address: contractAddr,
    abi: RWA_TOKEN_ABI,
    functionName: "isFrozen",
    args: [checkFreezeAddr as `0x${string}`],
    chainId: sepolia.id,
    query: { enabled: validContract && isAddress(checkFreezeAddr) },
  });

  // --- Pause / Unpause ---
  const { writeContract: writePause, data: pauseHash, isPending: pausePending, error: pauseError, reset: resetPause } = useWriteContract();
  const { isLoading: pauseConfirming, isSuccess: pauseConfirmed } = useWaitForTransactionReceipt({ hash: pauseHash });

  const handlePause = () => {
    writePause({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "pause",
      chainId: sepolia.id,
    });
  };

  const handleUnpause = () => {
    writePause({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "unpause",
      chainId: sepolia.id,
    });
  };

  // --- Transfer Ownership ---
  const [newOwner, setNewOwner] = useState("");
  const { writeContract: writeOwner, data: ownerHash, isPending: ownerPending, error: ownerError, reset: resetOwner } = useWriteContract();
  const { isLoading: ownerConfirming, isSuccess: ownerConfirmed } = useWaitForTransactionReceipt({ hash: ownerHash });

  const handleTransferOwnership = () => {
    if (!isAddress(newOwner)) return;
    writeOwner({
      address: contractAddr,
      abi: RWA_TOKEN_ABI,
      functionName: "transferOwnership",
      args: [newOwner as `0x${string}`],
      chainId: sepolia.id,
    });
  };

  // Refetch after confirmations
  useEffect(() => {
    if (mintConfirmed || burnConfirmed || freezeConfirmed || pauseConfirmed || ownerConfirmed) {
      refetchToken();
    }
  }, [mintConfirmed, burnConfirmed, freezeConfirmed, pauseConfirmed, ownerConfirmed, refetchToken]);

  const handleLoadContract = () => {
    if (isAddress(addressInput)) {
      setContractAddress(addressInput);
      localStorage.setItem("rwa-evm-contract", addressInput);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-2">EVM Token Manager</h1>
      <p className="text-gray-400 mb-8">
        Deploy and manage ERC-20 RWA tokens on Sepolia testnet
      </p>

      {!isConnected && (
        <div className="mb-6 bg-yellow-900/20 border border-yellow-700/30 rounded-xl p-6 text-center">
          <p className="text-yellow-400">
            Connect your wallet to deploy or interact with tokens.
          </p>
        </div>
      )}

      {/* Deploy New Token */}
      <Card title="Deploy New Token">
        <div className="grid sm:grid-cols-3 gap-3 mb-3">
          <input
            className={inputClass}
            placeholder="Token Name (e.g., RWA Token)"
            value={deployName}
            onChange={(e) => setDeployName(e.target.value)}
          />
          <input
            className={inputClass}
            placeholder="Symbol (e.g., RWAT)"
            value={deploySymbol}
            onChange={(e) => setDeploySymbol(e.target.value)}
          />
          <input
            className={inputClass}
            placeholder="Initial Supply (e.g., 1000000)"
            type="number"
            min="0"
            value={deploySupply}
            onChange={(e) => setDeploySupply(e.target.value)}
          />
        </div>
        <button
          className={btnPrimary}
          disabled={!isConnected || deployPending || deployConfirming || !deployName || !deploySymbol}
          onClick={handleDeploy}
        >
          {deployPending
            ? "Confirm in wallet..."
            : deployConfirming
            ? "Deploying..."
            : "Deploy Token"}
        </button>
        <TxStatus
          isPending={deployPending}
          isConfirming={deployConfirming}
          isConfirmed={deployConfirmed}
          error={deployError}
          hash={deployHash}
        />
        {deployConfirmed && deployReceipt?.contractAddress && (
          <p className="text-green-400 text-sm mt-2">
            Contract deployed at:{" "}
            <span className="font-mono">{deployReceipt.contractAddress}</span>
          </p>
        )}
      </Card>

      {/* Load Existing Contract */}
      <div className="mt-6">
        <Card title="Load Existing Token">
          <div className="flex gap-3">
            <input
              className={inputClass}
              placeholder="0x... (deployed RWAToken address)"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
            />
            <button className={btnPrimary} onClick={handleLoadContract}>
              Load
            </button>
          </div>
          {validContract && tokenName && (
            <p className="text-green-400 text-sm mt-2">
              Loaded: {tokenName} ({tokenSymbol})
            </p>
          )}
        </Card>
      </div>

      {validContract && tokenName && (
        <div className="mt-6 space-y-6">
          {/* Token Info */}
          <Card title="Token Information">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Name</p>
                <p className="font-medium">{tokenName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Symbol</p>
                <p className="font-medium">{tokenSymbol}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Decimals</p>
                <p className="font-medium">{tokenDecimals}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Total Supply</p>
                <p className="font-medium">
                  {totalSupply !== undefined
                    ? formatUnits(totalSupply, tokenDecimals)
                    : "..."}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Owner</p>
                <p className="font-mono text-sm break-all">
                  {owner ?? "..."}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">Status</p>
                <p className={`font-medium ${paused ? "text-red-400" : "text-green-400"}`}>
                  {paused === undefined ? "..." : paused ? "Paused" : "Active"}
                </p>
              </div>
              {walletAddress && (
                <div className="col-span-2 md:col-span-3">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Your Balance</p>
                  <p className="font-medium text-lg">
                    {userBalance !== undefined
                      ? `${formatUnits(userBalance as bigint, tokenDecimals)} ${tokenSymbol}`
                      : "..."}
                  </p>
                </div>
              )}
            </div>
            {isOwner && (
              <p className="text-indigo-400 text-xs mt-3">You are the contract owner</p>
            )}
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Mint */}
            <Card title="Mint Tokens">
              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Recipient address (0x...)"
                  value={mintTo}
                  onChange={(e) => setMintTo(e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="Amount (e.g., 1000)"
                  type="number"
                  min="0"
                  value={mintAmount}
                  onChange={(e) => setMintAmount(e.target.value)}
                />
                <button
                  className={btnPrimary}
                  disabled={!isConnected || mintPending || mintConfirming}
                  onClick={handleMint}
                >
                  {mintPending ? "Confirming..." : "Mint"}
                </button>
                <TxStatus
                  isPending={mintPending}
                  isConfirming={mintConfirming}
                  isConfirmed={mintConfirmed}
                  error={mintError}
                  hash={mintHash}
                />
              </div>
            </Card>

            {/* Burn */}
            <Card title="Burn Tokens">
              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Amount to burn"
                  type="number"
                  min="0"
                  value={burnAmount}
                  onChange={(e) => setBurnAmount(e.target.value)}
                />
                <button
                  className={btnDanger}
                  disabled={!isConnected || burnPending || burnConfirming}
                  onClick={handleBurn}
                >
                  {burnPending ? "Confirming..." : "Burn"}
                </button>
                <TxStatus
                  isPending={burnPending}
                  isConfirming={burnConfirming}
                  isConfirmed={burnConfirmed}
                  error={burnError}
                  hash={burnHash}
                />
              </div>
            </Card>
          </div>

          {/* Freeze Section */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card title="Freeze / Unfreeze Account">
              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Account address (0x...)"
                  value={freezeAddr}
                  onChange={(e) => setFreezeAddr(e.target.value)}
                />
                <div className="flex gap-3">
                  <button
                    className={btnDanger}
                    disabled={!isConnected || freezePending || freezeConfirming}
                    onClick={handleFreeze}
                  >
                    Freeze
                  </button>
                  <button
                    className={btnSuccess}
                    disabled={!isConnected || freezePending || freezeConfirming}
                    onClick={handleUnfreeze}
                  >
                    Unfreeze
                  </button>
                </div>
                <TxStatus
                  isPending={freezePending}
                  isConfirming={freezeConfirming}
                  isConfirmed={freezeConfirmed}
                  error={freezeError}
                  hash={freezeHash}
                />
              </div>
            </Card>

            <Card title="Check Frozen Status">
              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Account address (0x...)"
                  value={checkFreezeAddr}
                  onChange={(e) => setCheckFreezeAddr(e.target.value)}
                />
                <button
                  className={btnPrimary}
                  onClick={() => refetchFrozen()}
                  disabled={!isAddress(checkFreezeAddr)}
                >
                  Check
                </button>
                {frozenStatus !== undefined && isAddress(checkFreezeAddr) && (
                  <p
                    className={`text-sm font-medium ${
                      frozenStatus ? "text-red-400" : "text-green-400"
                    }`}
                  >
                    Account is {frozenStatus ? "FROZEN" : "NOT FROZEN"}
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Governance */}
          <Card title="Governance & Access Control">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Pause / Unpause */}
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-3">
                  Pause / Unpause Transfers
                </h4>
                <div className="flex gap-3">
                  <button
                    className={btnDanger}
                    disabled={!isConnected || pausePending || pauseConfirming || paused === true}
                    onClick={handlePause}
                  >
                    Pause
                  </button>
                  <button
                    className={btnSuccess}
                    disabled={!isConnected || pausePending || pauseConfirming || paused === false}
                    onClick={handleUnpause}
                  >
                    Unpause
                  </button>
                </div>
                <TxStatus
                  isPending={pausePending}
                  isConfirming={pauseConfirming}
                  isConfirmed={pauseConfirmed}
                  error={pauseError}
                  hash={pauseHash}
                />
              </div>

              {/* Transfer Ownership */}
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-3">
                  Transfer Ownership
                </h4>
                <div className="space-y-3">
                  <input
                    className={inputClass}
                    placeholder="New owner address (0x...)"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                  />
                  <button
                    className={btnDanger}
                    disabled={!isConnected || ownerPending || ownerConfirming || !isAddress(newOwner)}
                    onClick={handleTransferOwnership}
                  >
                    Transfer Ownership
                  </button>
                  <TxStatus
                    isPending={ownerPending}
                    isConfirming={ownerConfirming}
                    isConfirmed={ownerConfirmed}
                    error={ownerError}
                    hash={ownerHash}
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
