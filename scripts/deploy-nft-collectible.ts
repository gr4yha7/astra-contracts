import { ethers, upgrades } from "hardhat";

// const HEDERA_TOKEN_SERVICE_ADDRESS = "0x0000000000000000000000000000000000000167";
// const USDC_TOKEN_EVM_ADDRESS = "0x0000000000000000000000000000000000068cda";
const POLYGON_AMOY_USDC_TOKEN_ADDRESS = process.env.POLYGON_AMOY_USDC_TOKEN_ADDRESS;
const BASE_SEPOLIA_USDC_TOKEN_ADDRESS = process.env.BASE_SEPOLIA_USDC_TOKEN_ADDRESS;
const BASE_MINT_FEE = ethers.parseUnits("0.1", 6);

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  // console.log("Network:", network, "Provider:", ethers.provider);
  const usdcTokenAddress = network.chainId === BigInt(80002) ? POLYGON_AMOY_USDC_TOKEN_ADDRESS : network.chainId === BigInt(84532) ? BASE_SEPOLIA_USDC_TOKEN_ADDRESS : undefined;
  if (!usdcTokenAddress) {
    throw new Error("Unsupported network");
  }
  // const usdcTokenAddress = BASE_SEPOLIA_USDC_TOKEN_ADDRESS;
  console.log("USDC token address:", usdcTokenAddress);
  console.log("Deploying AstraNFTCollectible contract with the account:", deployer.address);

  // Deploy AstraNFTCollectible (using OpenZeppelin Upgrades plugin)
  const AstraNFTCollectible = await ethers.getContractFactory("AstraNFTCollectible");
  
  console.log("Deploying AstraNFTCollectible proxy...");
  const astraNFTCollectible = await upgrades.deployProxy(AstraNFTCollectible, [
    deployer.address,
    // HEDERA_TOKEN_SERVICE_ADDRESS,
    usdcTokenAddress,
    deployer.address,
    BASE_MINT_FEE,
  ], {
    initializer: "initialize",
    kind: "uups"
  });
  
  // Wait for deployment
  await astraNFTCollectible.waitForDeployment();
  
  const astraNFTCollectibleAddress = await astraNFTCollectible.getAddress();
  console.log("AstraNFTCollectible proxy deployed to:", astraNFTCollectibleAddress);
  
  // Wait a bit for the proxy to be fully initialized
  console.log("Waiting for proxy initialization...");
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Get the implementation address
  try {
    const implementationAddress = await upgrades.erc1967.getImplementationAddress(astraNFTCollectibleAddress);
    console.log("AstraNFTCollectible implementation deployed to:", implementationAddress);
  } catch (error: any) {
    console.warn("Warning: Could not get implementation address:", error.message);
    console.log("This might be a network-specific issue. The proxy should still work.");
    // Try alternative method to get implementation
    try {
      const adminAddress = await upgrades.erc1967.getAdminAddress(astraNFTCollectibleAddress);
      console.log("Proxy admin address:", adminAddress);
    } catch (e) {
      console.log("Could not verify proxy details, but deployment completed successfully.");
    }
  }

  return astraNFTCollectibleAddress;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });