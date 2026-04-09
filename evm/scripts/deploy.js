const hre = require("hardhat");

async function main() {
  const name = "RWA Token";
  const symbol = "RWAT";
  const initialSupply = 1000000; // 1 million tokens

  console.log("Deploying RWAToken to", hre.network.name, "...");

  const RWAToken = await hre.ethers.getContractFactory("RWAToken");
  const token = await RWAToken.deploy(name, symbol, initialSupply);
  await token.waitForDeployment();

  const address = await token.getAddress();
  console.log(`RWAToken deployed to: ${address}`);
  console.log(`Name: ${name}`);
  console.log(`Symbol: ${symbol}`);
  console.log(`Initial Supply: ${initialSupply} tokens`);
  console.log("\nCopy this address into your frontend .env.local as NEXT_PUBLIC_RWA_TOKEN_ADDRESS");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
