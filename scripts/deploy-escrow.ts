import { ethers } from "hardhat";

// const USDC_TOKEN_EVM_ADDRESS = "0x0000000000000000000000000000000000068cda";
// const HEDERA_TOKEN_SERVICE_ADDRESS = "0x0000000000000000000000000000000000000167";
const ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS = process.env.ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS;
const POLYGON_AMOY_USDC_TOKEN_ADDRESS = process.env.POLYGON_AMOY_USDC_TOKEN_ADDRESS;
const BASE_SEPOLIA_USDC_TOKEN_ADDRESS = process.env.BASE_SEPOLIA_USDC_TOKEN_ADDRESS;

async function main() {
  if (!ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS) {
    throw new Error("Missing required environment variables [ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS]");
  }
  const network = await ethers.provider.getNetwork();
  const usdcTokenAddress = network.chainId === BigInt(80002) ? POLYGON_AMOY_USDC_TOKEN_ADDRESS : network.chainId === BigInt(84532) ? BASE_SEPOLIA_USDC_TOKEN_ADDRESS : undefined;
  if (!usdcTokenAddress) {
    throw new Error("Unsupported network");
  }
  // Get the signer of the tx and address for minting the token
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contract with the account:", deployer.address);

  // The deployer will also be the owner of our NFT contract
  const Escrow = await ethers.getContractFactory("Escrow", deployer);
  const escrow = await Escrow.deploy(
    deployer.address,
    // HEDERA_TOKEN_SERVICE_ADDRESS,
    usdcTokenAddress,
    ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS
  );

  await escrow.waitForDeployment();
  const escrowAddress = await escrow.getAddress();
  console.log("Escrow deployed at:", escrowAddress);
}

main().catch(console.error);