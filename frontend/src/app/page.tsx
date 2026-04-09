import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-6xl mx-auto px-4 py-16">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold mb-4">
          RWA & Stock{" "}
          <span className="text-indigo-400">Tokenization</span>
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Create, manage, and govern tokenized real-world assets and stocks on
          EVM and Solana blockchains with full access control.
        </p>
      </div>

      {/* Chain Cards */}
      <div className="grid md:grid-cols-2 gap-8 mb-16">
        <Link href="/evm" className="group">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 transition-all group-hover:border-indigo-500/50 group-hover:shadow-lg group-hover:shadow-indigo-500/10">
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4">
              <span className="text-2xl font-bold text-indigo-400">E</span>
            </div>
            <h2 className="text-2xl font-bold mb-2">EVM — Sepolia</h2>
            <p className="text-gray-400 mb-4">
              Deploy and manage ERC-20 tokens with mint, burn, freeze, pause,
              and ownership transfer capabilities using OpenZeppelin.
            </p>
            <span className="text-indigo-400 text-sm font-medium group-hover:underline">
              Manage EVM Tokens &rarr;
            </span>
          </div>
        </Link>

        <Link href="/solana" className="group">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 transition-all group-hover:border-emerald-500/50 group-hover:shadow-lg group-hover:shadow-emerald-500/10">
            <div className="w-12 h-12 bg-emerald-600/20 rounded-xl flex items-center justify-center mb-4">
              <span className="text-2xl font-bold text-emerald-400">S</span>
            </div>
            <h2 className="text-2xl font-bold mb-2">Solana — Devnet</h2>
            <p className="text-gray-400 mb-4">
              Create and manage SPL tokens with mint authority, freeze authority,
              and full token account management directly on-chain.
            </p>
            <span className="text-emerald-400 text-sm font-medium group-hover:underline">
              Manage Solana Tokens &rarr;
            </span>
          </div>
        </Link>
      </div>

      {/* Features */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            title: "Mint & Burn",
            desc: "Issue new tokens or redeem existing ones with owner-controlled minting.",
            color: "indigo",
          },
          {
            title: "Freeze Accounts",
            desc: "Freeze and unfreeze individual accounts for regulatory compliance.",
            color: "blue",
          },
          {
            title: "Pause Transfers",
            desc: "Emergency pause all token transfers with a single transaction.",
            color: "amber",
          },
          {
            title: "Governance",
            desc: "Owner-based admin controls for transferring authority and managing roles.",
            color: "emerald",
          },
        ].map((feature) => (
          <div
            key={feature.title}
            className="bg-gray-900/50 border border-gray-800 rounded-xl p-6"
          >
            <h3 className="font-semibold mb-2">{feature.title}</h3>
            <p className="text-sm text-gray-400">{feature.desc}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
