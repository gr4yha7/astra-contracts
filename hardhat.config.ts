import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "@openzeppelin/hardhat-upgrades";
import '@typechain/hardhat'
import '@nomicfoundation/hardhat-ethers'
import '@nomicfoundation/hardhat-chai-matchers'
import "dotenv/config";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hederaTestnet: {
      url: process.env.HEDERA_RPC_URL,
      accounts: [
        process.env.HEDERA_OPERATOR_PRIVATE_KEY as string,
        process.env.SHOPPER_PRIVATE_KEY as string,
        process.env.MAKER_PRIVATE_KEY as string,
        process.env.CREATOR_PRIVATE_KEY as string,
      ],
    },
    polygonAmoy: {
      url: process.env.POLYGON_AMOY_RPC_URL || 'https://rpc-amoy.polygon.technology',
      chainId: 80002,
      accounts: [
        process.env.DEPLOYER_PRIVATE_KEY as string,
        process.env.SHOPPER_PRIVATE_KEY as string,
        process.env.MAKER_PRIVATE_KEY as string,
        process.env.CREATOR_PRIVATE_KEY as string,
      ],
    },
    baseSepolia: {
      url: process.env.BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org',
      chainId: 84532,
      accounts: [
        process.env.DEPLOYER_PRIVATE_KEY as string,
        process.env.SHOPPER_PRIVATE_KEY as string,
        process.env.MAKER_PRIVATE_KEY as string,
        process.env.CREATOR_PRIVATE_KEY as string,
      ],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  }
};

export default config;
