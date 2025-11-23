# Frontend Integration Guide: Escrow Contract

This guide provides comprehensive instructions for integrating the Escrow contract into your frontend application using **ethers.js v6** (latest version).

## Table of Contents

1. [Installation](#installation)
2. [Setup & Configuration](#setup--configuration)
3. [Contract Initialization](#contract-initialization)
4. [Core Functions](#core-functions)
5. [Reading Contract Data](#reading-contract-data)
6. [Event Listening](#event-listening)
7. [Error Handling](#error-handling)
8. [TypeScript Types](#typescript-types)

---

## Installation

```bash
npm install ethers@^6.0.0
# or
yarn add ethers@^6.0.0
```

---

## Setup & Configuration

### Environment Variables

Create a `.env` file with the following variables:

```env
# Network Configuration
NEXT_PUBLIC_NETWORK=base-sepolia  # or 'polygon-amoy' or 'hedera-testnet'
NEXT_PUBLIC_RPC_URL=https://sepolia.base.org
NEXT_PUBLIC_CHAIN_ID=84532

# Contract Addresses
NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_USDC_TOKEN_ADDRESS=0x036CbD53842c5426634e7929541eC2318f3dCF7e
NEXT_PUBLIC_ASTRA_NFT_COLLECTIBLE_ADDRESS=0x...

# USDC has 6 decimals
USDC_DECIMALS=6
```

### Network Configuration

```typescript
// config/networks.ts
export const NETWORKS = {
  'base-sepolia': {
    chainId: 84532,
    rpcUrl: 'https://sepolia.base.org',
    usdcAddress: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    explorer: 'https://sepolia.basescan.org',
  },
  'polygon-amoy': {
    chainId: 80002,
    rpcUrl: 'https://rpc-amoy.polygon.technology',
    usdcAddress: '0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582',
    explorer: 'https://amoy.polygonscan.com',
  },
  'hedera-testnet': {
    chainId: 296,
    rpcUrl: 'https://testnet.hashio.io/api',
    usdcAddress: '0x0000000000000000000000000000000000068cda',
    explorer: 'https://hashscan.io/testnet',
  },
} as const;

export const USDC_DECIMALS = 6;
```

---

## Contract Initialization

### 1. Provider Setup

```typescript
// utils/provider.ts
import { ethers } from 'ethers';
import { NETWORKS } from '@/config/networks';

export function getProvider() {
  const network = process.env.NEXT_PUBLIC_NETWORK || 'base-sepolia';
  const rpcUrl = NETWORKS[network].rpcUrl;
  
  return new ethers.JsonRpcProvider(rpcUrl);
}

// For browser with MetaMask/Web3 wallet
export function getBrowserProvider() {
  if (typeof window !== 'undefined' && window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum);
  }
  throw new Error('No browser wallet found');
}
```

### 2. Contract ABI

```typescript
// contracts/escrowABI.ts
export const ESCROW_ABI = [
  // Deposit Functions
  "function depositFunds(uint256 amount, address agent) external",
  "function getDepositBalance(address shopper, address agent) external view returns (uint256)",
  
  // Escrow Management
  "function createEscrowByAgent(address shopper, address maker, address creator, uint256 amount, uint256 nftTokenId) external",
  "function completeMilestoneByAgent(uint256 escrowId) external",
  
  // View Functions
  "function getEscrowDetails(uint256 escrowId) external view returns (tuple(address shopper, address maker, address creator, address agent, uint256 amount, uint256 nftTokenId, uint8 milestonesCompleted, bytes status, uint256 remainingBalance, bool hasCreator))",
  "function getEscrowBalance(uint256 escrowId) external view returns (uint256)",
  "function getAllEscrows() external view returns (tuple(address shopper, address maker, address creator, address agent, uint256 amount, uint256 nftTokenId, uint8 milestonesCompleted, bytes status, uint256 remainingBalance, bool hasCreator)[])",
  "function getShopperEscrows(address shopper) external view returns (uint256[])",
  
  // Owner Functions
  "function updateTreasuryAddress(address _treasuryAddress) external",
  "function updateAstraNFTCollectibleAddress(address _astraNFTCollectibleAddress) external",
  
  // Public State Variables
  "function usdcToken() external view returns (address)",
  "function treasuryAddress() external view returns (address)",
  "function astraNFTCollectibleAddress() external view returns (address)",
  
  // Events
  "event FundsDeposited(address indexed shopper, address indexed agent, uint256 amount)",
  "event EscrowCreated(uint256 indexed escrowId, address shopper, address maker, address treasury, uint256 amount, uint256 nftTokenId)",
  "event MilestoneCompleted(uint256 indexed escrowId, uint8 milestoneNumber, bytes status)",
  "event PaymentReleased(uint256 indexed escrowId, address recipient, uint256 amount)",
  "event TreasuryUpdated(address indexed treasuryAddress)",
  "event AstraNFTCollectibleAddressUpdated(address indexed astraNFTCollectibleAddress)",
] as const;
```

### 3. Contract Instance

```typescript
// hooks/useEscrowContract.ts
import { ethers } from 'ethers';
import { useMemo } from 'react';
import { ESCROW_ABI } from '@/contracts/escrowABI';
import { getBrowserProvider } from '@/utils/provider';

export function useEscrowContract() {
  const contractAddress = process.env.NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS!;
  
  const contract = useMemo(() => {
    if (typeof window === 'undefined') return null;
    
    try {
      const provider = getBrowserProvider();
      const signer = provider.getSigner();
      return new ethers.Contract(contractAddress, ESCROW_ABI, signer);
    } catch (error) {
      console.error('Failed to initialize Escrow contract:', error);
      return null;
    }
  }, [contractAddress]);
  
  return contract;
}

// For read-only operations (no signer needed)
export function useEscrowContractReadOnly() {
  const contractAddress = process.env.NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS!;
  const provider = getProvider();
  
  return useMemo(() => {
    return new ethers.Contract(contractAddress, ESCROW_ABI, provider);
  }, [contractAddress]);
}
```

---

## Core Functions

### 1. Deposit Funds

**Function**: `depositFunds(uint256 amount, address agent)`

Deposits USDC tokens into the escrow system for a specific agent.

```typescript
// hooks/useDepositFunds.ts
import { ethers } from 'ethers';
import { useState } from 'react';
import { useEscrowContract } from './useEscrowContract';
import { USDC_DECIMALS } from '@/config/networks';

export function useDepositFunds() {
  const escrowContract = useEscrowContract();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const depositFunds = async (amount: string, agentAddress: string) => {
    if (!escrowContract) {
      throw new Error('Escrow contract not initialized');
    }

    setIsLoading(true);
    setError(null);

    try {
      // Convert amount to USDC units (6 decimals)
      const amountInWei = ethers.parseUnits(amount, USDC_DECIMALS);
      
      // First, approve USDC spending
      const usdcAddress = process.env.NEXT_PUBLIC_USDC_TOKEN_ADDRESS!;
      const usdcABI = [
        "function approve(address spender, uint256 amount) external returns (bool)",
        "function allowance(address owner, address spender) external view returns (uint256)",
      ];
      
      const usdcContract = new ethers.Contract(
        usdcAddress,
        usdcABI,
        escrowContract.runner as ethers.Signer
      );
      
      // Check current allowance
      const currentAllowance = await usdcContract.allowance(
        await escrowContract.runner.getAddress(),
        escrowContract.target
      );
      
      if (currentAllowance < amountInWei) {
        // Approve the escrow contract to spend USDC
        const approveTx = await usdcContract.approve(
          escrowContract.target,
          amountInWei
        );
        await approveTx.wait();
        console.log('USDC approval confirmed');
      }
      
      // Deposit funds
      const tx = await escrowContract.depositFunds(amountInWei, agentAddress);
      console.log('Deposit transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Deposit confirmed:', receipt);
      
      // Verify transaction success
      if (receipt.status !== 1) {
        throw new Error('Transaction failed');
      }
      
      return receipt;
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Unknown error';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return { depositFunds, isLoading, error };
}
```

### 2. Get Deposit Balance

**Function**: `getDepositBalance(address shopper, address agent)`

```typescript
// hooks/useDepositBalance.ts
import { ethers } from 'ethers';
import { useState, useEffect } from 'react';
import { useEscrowContractReadOnly } from './useEscrowContract';
import { USDC_DECIMALS } from '@/config/networks';

export function useDepositBalance(shopperAddress: string, agentAddress: string) {
  const escrowContract = useEscrowContractReadOnly();
  const [balance, setBalance] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!escrowContract || !shopperAddress || !agentAddress) {
      setIsLoading(false);
      return;
    }

    const fetchBalance = async () => {
      try {
        setIsLoading(true);
        const balanceWei = await escrowContract.getDepositBalance(
          shopperAddress,
          agentAddress
        );
        const balanceFormatted = ethers.formatUnits(balanceWei, USDC_DECIMALS);
        setBalance(balanceFormatted);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setBalance(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBalance();
  }, [escrowContract, shopperAddress, agentAddress]);

  return { balance, isLoading, error };
}
```

### 3. Create Escrow (Agent Only)

**Function**: `createEscrowByAgent(address shopper, address maker, address creator, uint256 amount, uint256 nftTokenId)`

```typescript
// hooks/useCreateEscrow.ts
import { ethers } from 'ethers';
import { useState } from 'react';
import { useEscrowContract } from './useEscrowContract';
import { USDC_DECIMALS } from '@/config/networks';

interface CreateEscrowParams {
  shopper: string;
  maker: string;
  creator?: string; // Optional, use zero address if none
  amount: string; // Amount in USDC
  nftTokenId: string; // NFT token ID as string or number
}

export function useCreateEscrow() {
  const escrowContract = useEscrowContract();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createEscrow = async (params: CreateEscrowParams) => {
    if (!escrowContract) {
      throw new Error('Escrow contract not initialized');
    }

    setIsLoading(true);
    setError(null);

    try {
      const amountInWei = ethers.parseUnits(params.amount, USDC_DECIMALS);
      const creatorAddress = params.creator || ethers.ZeroAddress;
      const nftTokenIdBigInt = BigInt(params.nftTokenId);

      const tx = await escrowContract.createEscrowByAgent(
        params.shopper,
        params.maker,
        creatorAddress,
        amountInWei,
        nftTokenIdBigInt
      );

      console.log('Create escrow transaction sent:', tx.hash);
      const receipt = await tx.wait();

      if (receipt.status !== 1) {
        throw new Error('Transaction failed');
      }

      // Extract escrow ID from event
      const escrowCreatedEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = escrowContract.interface.parseLog(log);
          return parsed?.name === 'EscrowCreated';
        } catch {
          return false;
        }
      });

      let escrowId: bigint | null = null;
      if (escrowCreatedEvent) {
        const parsed = escrowContract.interface.parseLog(escrowCreatedEvent);
        escrowId = parsed?.args[0] as bigint;
      }

      return { receipt, escrowId: escrowId?.toString() };
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Unknown error';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return { createEscrow, isLoading, error };
}
```

### 4. Complete Milestone (Agent Only)

**Function**: `completeMilestoneByAgent(uint256 escrowId)`

```typescript
// hooks/useCompleteMilestone.ts
import { ethers } from 'ethers';
import { useState } from 'react';
import { useEscrowContract } from './useEscrowContract';

export function useCompleteMilestone() {
  const escrowContract = useEscrowContract();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const completeMilestone = async (escrowId: string | number) => {
    if (!escrowContract) {
      throw new Error('Escrow contract not initialized');
    }

    setIsLoading(true);
    setError(null);

    try {
      const escrowIdBigInt = BigInt(escrowId);
      
      const tx = await escrowContract.completeMilestoneByAgent(escrowIdBigInt);
      console.log('Complete milestone transaction sent:', tx.hash);
      
      const receipt = await tx.wait();

      if (receipt.status !== 1) {
        throw new Error('Transaction failed');
      }

      // Extract milestone number from event
      const milestoneEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = escrowContract.interface.parseLog(log);
          return parsed?.name === 'MilestoneCompleted';
        } catch {
          return false;
        }
      });

      let milestoneNumber: number | null = null;
      if (milestoneEvent) {
        const parsed = escrowContract.interface.parseLog(milestoneEvent);
        milestoneNumber = Number(parsed?.args[1]);
      }

      return { receipt, milestoneNumber };
    } catch (err: any) {
      const errorMessage = err.reason || err.message || 'Unknown error';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return { completeMilestone, isLoading, error };
}
```

---

## Reading Contract Data

### 1. Get Escrow Details

```typescript
// hooks/useEscrowDetails.ts
import { ethers } from 'ethers';
import { useState, useEffect } from 'react';
import { useEscrowContractReadOnly } from './useEscrowContract';
import { USDC_DECIMALS } from '@/config/networks';

interface EscrowData {
  shopper: string;
  maker: string;
  creator: string;
  agent: string;
  amount: string;
  nftTokenId: string;
  milestonesCompleted: number;
  status: string;
  remainingBalance: string;
  hasCreator: boolean;
}

export function useEscrowDetails(escrowId: string | number | null) {
  const escrowContract = useEscrowContractReadOnly();
  const [escrowData, setEscrowData] = useState<EscrowData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!escrowContract || escrowId === null) {
      setIsLoading(false);
      return;
    }

    const fetchEscrowDetails = async () => {
      try {
        setIsLoading(true);
        const escrowIdBigInt = BigInt(escrowId);
        const data = await escrowContract.getEscrowDetails(escrowIdBigInt);

        // Convert bytes status to string
        let statusString = '';
        try {
          statusString = ethers.toUtf8String(data.status);
        } catch {
          // If status is not valid UTF-8, use hex representation
          statusString = data.status;
        }

        const formatted: EscrowData = {
          shopper: data.shopper,
          maker: data.maker,
          creator: data.creator,
          agent: data.agent,
          amount: ethers.formatUnits(data.amount, USDC_DECIMALS),
          nftTokenId: data.nftTokenId.toString(),
          milestonesCompleted: Number(data.milestonesCompleted),
          status: statusString,
          remainingBalance: ethers.formatUnits(data.remainingBalance, USDC_DECIMALS),
          hasCreator: data.hasCreator,
        };

        setEscrowData(formatted);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setEscrowData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEscrowDetails();
  }, [escrowContract, escrowId]);

  return { escrowData, isLoading, error };
}
```

### 2. Get All Escrows

```typescript
// hooks/useAllEscrows.ts
import { ethers } from 'ethers';
import { useState, useEffect } from 'react';
import { useEscrowContractReadOnly } from './useEscrowContract';
import { USDC_DECIMALS } from '@/config/networks';

export function useAllEscrows() {
  const escrowContract = useEscrowContractReadOnly();
  const [escrows, setEscrows] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!escrowContract) {
      setIsLoading(false);
      return;
    }

    const fetchAllEscrows = async () => {
      try {
        setIsLoading(true);
        const allEscrowsData = await escrowContract.getAllEscrows();

        const formatted = allEscrowsData.map((escrow: any, index: number) => {
          let statusString = '';
          try {
            statusString = ethers.toUtf8String(escrow.status);
          } catch {
            statusString = escrow.status;
          }

          return {
            escrowId: (index + 1).toString(), // Note: escrow IDs start at 1
            shopper: escrow.shopper,
            maker: escrow.maker,
            creator: escrow.creator,
            agent: escrow.agent,
            amount: ethers.formatUnits(escrow.amount, USDC_DECIMALS),
            nftTokenId: escrow.nftTokenId.toString(),
            milestonesCompleted: Number(escrow.milestonesCompleted),
            status: statusString,
            remainingBalance: ethers.formatUnits(escrow.remainingBalance, USDC_DECIMALS),
            hasCreator: escrow.hasCreator,
          };
        });

        setEscrows(formatted);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setEscrows([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllEscrows();
  }, [escrowContract]);

  return { escrows, isLoading, error };
}
```

### 3. Get Shopper Escrows

```typescript
// hooks/useShopperEscrows.ts
import { useState, useEffect } from 'react';
import { useEscrowContractReadOnly } from './useEscrowContract';

export function useShopperEscrows(shopperAddress: string) {
  const escrowContract = useEscrowContractReadOnly();
  const [escrowIds, setEscrowIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!escrowContract || !shopperAddress) {
      setIsLoading(false);
      return;
    }

    const fetchShopperEscrows = async () => {
      try {
        setIsLoading(true);
        const ids = await escrowContract.getShopperEscrows(shopperAddress);
        const formattedIds = ids.map((id: bigint) => id.toString());
        setEscrowIds(formattedIds);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setEscrowIds([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchShopperEscrows();
  }, [escrowContract, shopperAddress]);

  return { escrowIds, isLoading, error };
}
```

---

## Event Listening

### Listen to Escrow Events

```typescript
// hooks/useEscrowEvents.ts
import { ethers } from 'ethers';
import { useEffect, useState } from 'react';
import { useEscrowContractReadOnly } from './useEscrowContract';
import { USDC_DECIMALS } from '@/config/networks';

interface EscrowEvent {
  type: 'FundsDeposited' | 'EscrowCreated' | 'MilestoneCompleted' | 'PaymentReleased';
  data: any;
  blockNumber: number;
  transactionHash: string;
}

export function useEscrowEvents(escrowId?: string) {
  const escrowContract = useEscrowContractReadOnly();
  const [events, setEvents] = useState<EscrowEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!escrowContract) {
      setIsLoading(false);
      return;
    }

    const listenToEvents = async () => {
      try {
        setIsLoading(true);

        // Listen to EscrowCreated events
        const escrowCreatedFilter = escrowContract.filters.EscrowCreated(
          escrowId ? BigInt(escrowId) : null
        );

        // Listen to MilestoneCompleted events
        const milestoneFilter = escrowContract.filters.MilestoneCompleted(
          escrowId ? BigInt(escrowId) : null
        );

        // Listen to PaymentReleased events
        const paymentFilter = escrowContract.filters.PaymentReleased(
          escrowId ? BigInt(escrowId) : null
        );

        // Listen to FundsDeposited events
        const depositFilter = escrowContract.filters.FundsDeposited();

        // Get past events
        const [pastEscrowCreated, pastMilestones, pastPayments, pastDeposits] = await Promise.all([
          escrowContract.queryFilter(escrowCreatedFilter, -1000), // Last 1000 blocks
          escrowContract.queryFilter(milestoneFilter, -1000),
          escrowContract.queryFilter(paymentFilter, -1000),
          escrowContract.queryFilter(depositFilter, -1000),
        ]);

        const allEvents: EscrowEvent[] = [
          ...pastEscrowCreated.map((event) => ({
            type: 'EscrowCreated' as const,
            data: {
              escrowId: event.args[0].toString(),
              shopper: event.args[1],
              maker: event.args[2],
              treasury: event.args[3],
              amount: ethers.formatUnits(event.args[4], USDC_DECIMALS),
              nftTokenId: event.args[5].toString(),
            },
            blockNumber: event.blockNumber,
            transactionHash: event.transactionHash,
          })),
          ...pastMilestones.map((event) => ({
            type: 'MilestoneCompleted' as const,
            data: {
              escrowId: event.args[0].toString(),
              milestoneNumber: Number(event.args[1]),
              status: ethers.toUtf8String(event.args[2]),
            },
            blockNumber: event.blockNumber,
            transactionHash: event.transactionHash,
          })),
          ...pastPayments.map((event) => ({
            type: 'PaymentReleased' as const,
            data: {
              escrowId: event.args[0].toString(),
              recipient: event.args[1],
              amount: ethers.formatUnits(event.args[2], USDC_DECIMALS),
            },
            blockNumber: event.blockNumber,
            transactionHash: event.transactionHash,
          })),
          ...pastDeposits.map((event) => ({
            type: 'FundsDeposited' as const,
            data: {
              shopper: event.args[0],
              agent: event.args[1],
              amount: ethers.formatUnits(event.args[2], USDC_DECIMALS),
            },
            blockNumber: event.blockNumber,
            transactionHash: event.transactionHash,
          })),
        ];

        // Sort by block number (newest first)
        allEvents.sort((a, b) => b.blockNumber - a.blockNumber);

        setEvents(allEvents);

        // Set up real-time listeners
        escrowContract.on(escrowCreatedFilter, (escrowId, shopper, maker, treasury, amount, nftTokenId, event) => {
          setEvents((prev) => [
            {
              type: 'EscrowCreated',
              data: {
                escrowId: escrowId.toString(),
                shopper,
                maker,
                treasury,
                amount: ethers.formatUnits(amount, USDC_DECIMALS),
                nftTokenId: nftTokenId.toString(),
              },
              blockNumber: event.blockNumber,
              transactionHash: event.transactionHash,
            },
            ...prev,
          ]);
        });

        escrowContract.on(milestoneFilter, (escrowId, milestoneNumber, status, event) => {
          setEvents((prev) => [
            {
              type: 'MilestoneCompleted',
              data: {
                escrowId: escrowId.toString(),
                milestoneNumber: Number(milestoneNumber),
                status: ethers.toUtf8String(status),
              },
              blockNumber: event.blockNumber,
              transactionHash: event.transactionHash,
            },
            ...prev,
          ]);
        });

        escrowContract.on(paymentFilter, (escrowId, recipient, amount, event) => {
          setEvents((prev) => [
            {
              type: 'PaymentReleased',
              data: {
                escrowId: escrowId.toString(),
                recipient,
                amount: ethers.formatUnits(amount, USDC_DECIMALS),
              },
              blockNumber: event.blockNumber,
              transactionHash: event.transactionHash,
            },
            ...prev,
          ]);
        });

        escrowContract.on(depositFilter, (shopper, agent, amount, event) => {
          setEvents((prev) => [
            {
              type: 'FundsDeposited',
              data: {
                shopper,
                agent,
                amount: ethers.formatUnits(amount, USDC_DECIMALS),
              },
              blockNumber: event.blockNumber,
              transactionHash: event.transactionHash,
            },
            ...prev,
          ]);
        });
      } catch (err: any) {
        console.error('Error listening to events:', err);
      } finally {
        setIsLoading(false);
      }
    };

    listenToEvents();

    // Cleanup listeners on unmount
    return () => {
      if (escrowContract) {
        escrowContract.removeAllListeners();
      }
    };
  }, [escrowContract, escrowId]);

  return { events, isLoading };
}
```

---

## Error Handling

### Custom Error Handler

```typescript
// utils/errorHandler.ts
import { ethers } from 'ethers';

export function parseContractError(error: any): string {
  if (error.reason) {
    return error.reason;
  }

  if (error.data) {
    try {
      // Try to decode the error
      const reason = ethers.toUtf8String(error.data);
      return reason;
    } catch {
      // If not UTF-8, return hex
      return error.data;
    }
  }

  if (error.message) {
    // Check for common error patterns
    if (error.message.includes('user rejected')) {
      return 'Transaction was rejected by user';
    }
    if (error.message.includes('insufficient funds')) {
      return 'Insufficient funds for transaction';
    }
    if (error.message.includes('nonce too low')) {
      return 'Transaction nonce is too low. Please try again.';
    }
    return error.message;
  }

  return 'Unknown error occurred';
}

// Usage
try {
  await escrowContract.depositFunds(amount, agent);
} catch (error) {
  const errorMessage = parseContractError(error);
  console.error('Contract error:', errorMessage);
  // Show to user
}
```

---

## TypeScript Types

```typescript
// types/escrow.ts
import { ethers } from 'ethers';

export interface EscrowData {
  shopper: string;
  maker: string;
  creator: string;
  agent: string;
  amount: string; // Formatted USDC amount
  nftTokenId: string;
  milestonesCompleted: number;
  status: string;
  remainingBalance: string; // Formatted USDC amount
  hasCreator: boolean;
}

export interface EscrowCreatedEvent {
  escrowId: string;
  shopper: string;
  maker: string;
  treasury: string;
  amount: string;
  nftTokenId: string;
}

export interface MilestoneCompletedEvent {
  escrowId: string;
  milestoneNumber: number;
  status: string;
}

export interface PaymentReleasedEvent {
  escrowId: string;
  recipient: string;
  amount: string;
}

export interface FundsDepositedEvent {
  shopper: string;
  agent: string;
  amount: string;
}
```
