# Astra Escrow & NFT System

A comprehensive blockchain solution that combines escrow functionality with NFT collectibles for the fashion industry. This system enables milestone-based payments for custom fashion work and minting of AI-generated fashion design NFTs. Built on EVM-compatible networks including Base Sepolia, Polygon Amoy, and Hedera Testnet.

## Architecture Overview

The system consists of three main smart contracts:

- **Escrow Contract**: Handles milestone-based payments between shoppers, makers, and creators
- **AstraNFT Contract**: Individual NFT minting with custom metadata
- **AstraNFTCollectible Contract**: Batch NFT minting for collectible series

## Features

### Escrow System
- **Milestone-based Payments**: 3-stage payment system (Shopper Details → Outfit Made → Outfit Delivered)
- **Multi-party Support**: Shoppers, Makers, Creators, Treasury, and Agents
- **USDC Integration**: ERC20 USDC token integration for payments across all supported networks
- **Automatic Distribution**: Smart contract automatically distributes payments based on predefined percentages
- **Security**: ReentrancyGuard and Ownable patterns for secure operations

### NFT System
- **Upgradeable Contracts**: UUPS upgradeable pattern for future improvements
- **Batch Minting**: Support for minting multiple NFTs in a single transaction
- **Rich Metadata**: Custom metadata structure for fashion designs
- **Ownership Tracking**: Track previous owners and design users
- **IPFS Integration**: Metadata stored on IPFS with configurable base URI

## Quick Start

### Prerequisites

- Node.js 18+
- Access to one of the supported testnets:
  - **Base Sepolia** 
  - **Polygon Amoy**
  - **Hedera Testnet**
- Testnet USDC tokens:
  - **Base Sepolia**: Get USDC from [Circle Faucet](https://faucet.circle.com/)
  - **Polygon Amoy**: Get USDC from [Circle Faucet](https://faucet.circle.com/) or [Polygon Faucet](https://faucet.polygon.technology/)
  - **Hedera Testnet**: Get USDC from [Circle Faucet](https://faucet.circle.com/) (Select Hedera Testnet network)
- Testnet native tokens for gas:
  - **Base Sepolia**: Get ETH from [Chainlink Faucet](https://faucets.chain.link) or [Alchemy Faucet](https://www.alchemy.com/faucets/base-sepolia)
  - **Polygon Amoy**: Get MATIC/POL from [Chainlink Faucet](https://faucets.chain.link) or [Polygon Faucet](https://faucet.polygon.technology/)
  - **Hedera Testnet**: Get HBAR from [Hedera Testnet Faucet](https://portal.hedera.com/faucet)
- Private key with sufficient testnet tokens for gas fees

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd astra-hedera-contracts

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration
```

### Environment Configuration

Create a `.env` file with the following variables:

```env
# Network Selection (set NETWORK to: baseSepolia, polygonAmoy, or hederaTestnet)
NETWORK=polygonAmoy

# Base Sepolia Configuration (Chain ID: 84532)
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/{ALCHEMY_API_KEY}
BASE_SEPOLIA_USDC_TOKEN_ADDRESS=0x036CbD53842c5426634e7929541eC2318f3dCF7e

# Polygon Amoy Configuration (Chain ID: 80002)
POLYGON_AMOY_RPC_URL=https://rpc-amoy.polygon.technology
POLYGON_AMOY_USDC_TOKEN_ADDRESS=0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582

# Hedera Testnet Configuration (Chain ID: 296)
HEDERA_RPC_URL=https://testnet.hashio.io/api
HEDERA_OPERATOR_PRIVATE_KEY=your_private_key_here
HEDERA_ACCOUNT_ID=your_hedera_account_id
HEDERA_USDC_TOKEN_ID=0.0.429274
HEDERA_USDC_TOKEN_ADDRESS=0x0000000000000000000000000000000000068cda
HEDERA_TOKEN_SERVICE_ADDRESS=0x0000000000000000000000000000000000000167

# Deployer Private Key (used for all networks)
DEPLOYER_PRIVATE_KEY=your_deployer_private_key_here

# Test Account Private Keys (optional, for testing)
SHOPPER_PRIVATE_KEY=your_shopper_private_key_here
MAKER_PRIVATE_KEY=your_maker_private_key_here
CREATOR_PRIVATE_KEY=your_creator_private_key_here
AGENT_PRIVATE_KEY=your_agent_private_key_here

# Contract Addresses (set after deployment)
ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS=0xC9A10fec03BDAec6298fCC99081c1D899B30f867 // Polygon Amoy
ESCROW_CONTRACT_ADDRESS=0x99E92fe79e467bc85B77d86aaCb34C19f86ee64C // Polygon Amoy
ASTRA_TREASURY_ADDRESS=your_treasury_address
```

### Supported Networks

#### Base Sepolia
- **Chain ID**: 84532
- **RPC URL**: `https://base-sepolia.g.alchemy.com/v2/{ALCHEMY_API_KEY}` | `https://sepolia.base.org`
- **Explorer**: [Base Sepolia Blockscout Explorer](https://base-sepolia.blockscout.com/) or [Base Sepolia Explorer](https://sepolia.basescan.org/)
- **USDC Token**: `0x036CbD53842c5426634e7929541eC2318f3dCF7e`
- **Faucets**:
  - ETH: [Chainlink Faucet](https://faucets.chain.link) or [Alchemy Faucet](https://www.alchemy.com/faucets/base-sepolia)
  - USDC: [Circle Faucet](https://faucet.circle.com/)

#### Polygon Amoy
- **Chain ID**: 80002
- **RPC URL**: `https://rpc-amoy.polygon.technology`
- **Explorer**: [Polygon Amoy Explorer](https://amoy.polygonscan.com/)
- **USDC Token**: `0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582`
- **Faucets**:
  - MATIC/POL: [Chainlink Faucet](https://faucets.chain.link) or [Polygon Faucet](https://faucet.polygon.technology/)
  - USDC: [Circle Faucet](https://faucet.circle.com/) or [Polygon Faucet](https://faucet.polygon.technology/)

#### Hedera Testnet 
- **Chain ID**: 296
- **RPC URL**: `https://testnet.hashio.io/api`
- **Explorer**: [Hedera Explorer](https://hashscan.io/testnet)
- **USDC Token**: `0x0000000000000000000000000000000000068cda`
- **Faucets**:
  - HBAR: [Hedera Testnet Faucet](https://portal.hedera.com/faucet)
  - USDC: [Circle Faucet](https://faucet.circle.com/)

## Available Scripts

### Compilation & Testing
```bash
# Compile contracts
npm run compile

# Run tests
npm run test

# Clean artifacts
npm run clean
```

### Deployment
```bash
# Deploy Escrow contract
npm run deploy:escrow

# Deploy AstraNFT contract
npm run deploy:nft

# Deploy AstraNFTCollectible contract
npm run deploy:nft-collectible
```

### Interaction Scripts
```bash
# Run escrow operations
npm run run:escrow

# Run NFT minting
npm run run:nft

# Run collectible NFT minting
npm run run:nft-collectible
```

## Contract Details

### Escrow Contract

**Key Functions:**
- `depositFunds(address agent, uint256 amount)`: Deposit USDC for escrow
- `createEscrowByAgent(...)`: Create new escrow with milestone tracking
- `completeMilestoneByAgent(uint256 escrowId)`: Complete milestones and distribute payments
- `getEscrowDetails(uint256 escrowId)`: Retrieve escrow information

**Payment Distribution:**
- Treasury: 10% (if maker only)
- Maker: 65% (if creator exists) otherwise 90%
- Creator: 35%

### AstraNFTCollectible Contract

**Key Functions:**
- `mintNFTs(...)`: Batch mint NFTs with custom metadata
- `setBaseURI(string)`: Set IPFS base URI for metadata
- `transferNFT(address, uint256)`: Transfer with ownership tracking
- `updateDesignName/Prompt/Image(...)`: Update NFT metadata

**Constants:**
- `MAX_PER_MINT`: 10 NFTs per transaction
- `MAX_PREVIOUS_OWNERS`: 100 previous owners tracked
- `MAX_USERS_PER_DESIGN`: 100 users per design

## Project Structure

```
astra-hedera-contracts/
├── contracts/                      # Smart contracts
│   ├── Escrow.sol                 # Main escrow contract
│   ├── AstraNFT.sol               # Individual NFT contract
│   ├── AstraNFTCollectible.sol    # Batch NFT contract
│   ├── IAstraNFT.sol              # NFT interface
│   └── IAstraNFTCollectible.sol   # NFT collectible interface
├── scripts/                        # Deployment and interaction scripts
│   ├── deploy-escrow.ts           # Escrow contract deployment
│   ├── deploy-nft.ts              # NFT contract deployment
│   ├── deploy-nft-collectible.ts  # NFT collectible contract deployment
│   ├── integration-test.ts        # Full integration test suite
│   ├── run-escrow.ts              # Escrow operations
│   ├── run-nft.ts                 # NFT operations
│   ├── run-nft-collectible.ts     # NFT collectible operations
│   ├── getDesignIdStats.ts        # Design ID statistics utility
│   ├── hedera.ts                  # Hedera-specific utilities
│   ├── post-deploy.ts             # Post-deployment setup
│   ├── test-listing.ts            # NFT listing tests
│   └── test-batch-listing.ts      # Batch listing tests
├── test/                           # Test files
│   └── Escrow.ts                  # Escrow contract tests
├── docs/                           # Documentation
│   └── INTEGRATION_GUIDE.md       # Backend integration guide
├── utils/                          # Utility functions
│   └── getDesignIdStats.ts        # Design ID statistics helper
├── CHANGELOG.md                    # Project changelog
├── hardhat.config.ts               # Hardhat configuration
├── tsconfig.json                   # TypeScript configuration
├── package.json                    # Project dependencies
└── README.md                       # This file
```

## Integration Guide

For detailed backend integration instructions, including IPFS/Pinata setup and NFT metadata management, see the [Integration Guide](docs/INTEGRATION_GUIDE.md).

### Key Integration Points:

1. **IPFS/Pinata V2**: Upload NFT images and metadata
2. **Metadata Folder Structure**: Organize metadata files for base token URI
3. **Batch Operations**: Efficient batch minting and asset uploads
4. **USDC Payments**: ERC20 token integration for payments
5. **Multi-Network Support**: Deploy and interact with contracts on Base Sepolia, Polygon Amoy, or Hedera Testnet

## Testing

```bash
# Run all tests
npm test

# Run tests with gas reporting
REPORT_GAS=true npm test

# Run specific test file
npx hardhat test test/Escrow.ts
```

## Important Notes

### Security Considerations
- Always test on testnet (Base Sepolia recommended) before mainnet deployment
- Ensure proper USDC token approvals before operations
- Verify contract addresses and network configurations
- Use secure private key management
- For Hedera: Ensure proper USDC token association before operations

### Gas Optimization
- Contracts use Solidity 0.8.28 with optimizer enabled
- Batch operations reduce gas costs
- Efficient storage patterns implemented

### Upgradeability
- AstraNFTCollectible uses UUPS upgradeable pattern
- Only contract owner can perform upgrades
- Upgrade authorization is built into the contract

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Links

- [Hedera Documentation](https://docs.hedera.com/)
- [Hedera Token Service](https://docs.hedera.com/hedera/core-concepts/smart-contracts/hedera-token-service-hts)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Hardhat Documentation](https://hardhat.org/docs)

## Support

For questions and support:
- Create an issue in the repository
- Check the documentation in the `docs/` folder
- Review the [Integration Guide](docs/INTEGRATION_GUIDE.md) for integration help