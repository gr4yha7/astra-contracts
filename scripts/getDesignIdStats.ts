import { ethers } from "hardhat";
import { AstraNFTCollectible } from "../typechain-types";

/**
 * Get total quantity of NFTs with the same designId that are minted and listed
 * This is a TypeScript/JavaScript equivalent of the Solidity getDesignIdStats function
 * 
 * @param astraNFTCollectibleContract - The ethers Contract instance for AstraNFTCollectible
 * @param designId - The design ID to check
 * @returns Object with totalMinted and totalListed counts
 */
export async function getDesignIdStats(
  astraNFTCollectibleContract: AstraNFTCollectible,
  designId: string
): Promise<{ totalMinted: number; totalListed: number }> {
  if (!designId || designId.trim().length === 0) {
    throw new Error("Design ID cannot be empty");
  }

  // Get total supply of NFTs
  const totalSupply = await astraNFTCollectibleContract.totalSupply();
  const supply = Number(totalSupply);

  let totalMinted = 0;
  let totalListed = 0;

  // Iterate through all tokens
  for (let i = 0; i < supply; i++) {
    try {
      // Get token ID at index i
      const tokenId = await astraNFTCollectibleContract.tokenByIndex(i);
      
      // Get design ID for this token
      const tokenDesignId = await astraNFTCollectibleContract.getDesignId(tokenId);
      
      // Compare design IDs (case-sensitive string comparison)
      if (tokenDesignId === designId) {
        totalMinted++;
        
        // Check if this NFT is listed
        const isListed = await astraNFTCollectibleContract.isNFTListed(tokenId);
        
        if (isListed) {
          totalListed++;
        }
      }
    } catch (error) {
      // Skip tokens that might have been burned or don't exist
      console.warn(`Error processing token at index ${i}:`, error);
      continue;
    }
  }

  return {
    totalMinted,
    totalListed
  };
}

/**
 * Optimized version that batches calls for better performance
 * This version processes tokens in parallel batches to reduce total execution time
 * 
 * @param astraNFTCollectibleContract - The ethers Contract instance for AstraNFTCollectible
 * @param designId - The design ID to check
 * @param batchSize - Number of tokens to process in parallel (default: 10)
 * @returns Object with totalMinted and totalListed counts
 */
export async function getDesignIdStatsOptimized(
  astraNFTCollectibleContract: AstraNFTCollectible,
  designId: string,
  batchSize: number = 10
): Promise<{ totalMinted: number; totalListed: number }> {
  if (!designId || designId.trim().length === 0) {
    throw new Error("Design ID cannot be empty");
  }

  // Get total supply of NFTs
  const totalSupply = await astraNFTCollectibleContract.totalSupply();
  const supply = Number(totalSupply);

  let totalMinted = 0;
  let totalListed = 0;

  // Process tokens in batches for better performance
  for (let i = 0; i < supply; i += batchSize) {
    const batchEnd = Math.min(i + batchSize, supply);
    
    // Create batch of promises
    const batchPromises = [];
    for (let j = i; j < batchEnd; j++) {
      batchPromises.push(
        (async () => {
          try {
            const tokenId = await astraNFTCollectibleContract.tokenByIndex(j);
            const tokenDesignId = await astraNFTCollectibleContract.getDesignId(tokenId);
            
            if (tokenDesignId === designId) {
              const isListed = await astraNFTCollectibleContract.isNFTListed(tokenId);
              return { tokenId, isListed };
            }
            return null;
          } catch (error) {
            console.warn(`Error processing token at index ${j}:`, error);
            return null;
          }
        })()
      );
    }

    // Wait for batch to complete
    const batchResults = await Promise.all(batchPromises);
    
    // Count results
    for (const result of batchResults) {
      if (result) {
        totalMinted++;
        if (result.isListed) {
          totalListed++;
        }
      }
    }
  }

  return {
    totalMinted,
    totalListed
  };
}

/**
 * Standalone script example using Hardhat
 */
async function main() {
  console.log("=== Get Design ID Stats ===");

  // Get contract address from environment
  const astraNFTCollectibleAddress = process.env.ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS;

  if (!astraNFTCollectibleAddress) {
    throw new Error("Missing ASTRA_NFT_COLLECTIBLE_CONTRACT_ADDRESS environment variable");
  }

  // Get the design ID from command line argument or use a test value
  const designId = process.argv[2] || "DESIGN_1761741990164";

  console.log(`Checking stats for design ID: ${designId}`);

  // Connect to contract
  const astraNFTCollectible = await ethers.getContractAt(
    "AstraNFTCollectible",
    astraNFTCollectibleAddress
  );

  console.log("Fetching stats...");
  const startTime = Date.now();

  // Use optimized version for better performance
  const stats = await getDesignIdStatsOptimized(astraNFTCollectible, designId);

  const endTime = Date.now();
  const duration = (endTime - startTime) / 1000;

  console.log("\n=== Results ===");
  console.log(`Design ID: ${designId}`);
  console.log(`Total Minted: ${stats.totalMinted}`);
  console.log(`Total Listed: ${stats.totalListed}`);
  console.log(`Query completed in ${duration.toFixed(2)} seconds`);
}

// Run if executed directly
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

