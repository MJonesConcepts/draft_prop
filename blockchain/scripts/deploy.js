const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

const ADMIN = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";

async function main() {
  console.log("Deploying DraftsAndPropositions contract...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const bal = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(bal), "ETH");

  // Contract factory
  const DraftsAndPropositions = await hre.ethers.getContractFactory("DraftsAndPropositions");

  // ✅ Deploy WITH admin constructor arg
  const contract = await DraftsAndPropositions.deploy(ADMIN);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("DraftsAndPropositions deployed to:", contractAddress);
  console.log("Admin set to:", ADMIN);

  // ---- Write frontend artifacts (ABI + address) ----
  // From blockchain/scripts -> blockchain -> draft_prop -> frontend
  const frontendContractsDir = path.join(__dirname, "..", "..", "frontend", "src", "contracts");

  if (!fs.existsSync(frontendContractsDir)) {
    fs.mkdirSync(frontendContractsDir, { recursive: true });
  }

  const artifact = await hre.artifacts.readArtifact("DraftsAndPropositions");

  const network = await hre.ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  const output = {
    abi: artifact.abi,
    address: contractAddress,
    chainId,
    network: hre.network.name,
    admin: ADMIN,
  };

  const outPath = path.join(frontendContractsDir, "DraftsAndPropositions.json");
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log("Wrote frontend contract JSON to:", outPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
