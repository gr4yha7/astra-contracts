import { Contract, Provider } from "ethers";

/**
 * Interface for design ID statistics
 */
export interface DesignIdStats {
  totalMinted: number;
  totalListed: number;
}

/**
 * Get total quantity of NFTs with the same designId that are minted and listed
 * This is a TypeScript/JavaScript equivalent of the Solidity getDesignIdStats function
 * 
 * @param astraNFTCollectibleContract - The ethers Contract instance for AstraNFTCollectible
 * @param designId - The design ID to check
 * @returns Object with totalMinted and totalListed counts
 * 
 * @example
 * ```typescript
 * import { ethers } from "ethers";
 * import { getDesignIdStats } from "./utils/getDesignIdStats";
 * 
 * const provider = new ethers.JsonRpcProvider("YOUR_RPC_URL");
 * const contract = new ethers.Contract(
 *   CONTRACT_ADDRESS,
 *   ABI,
 *   provider
 * );
 * 
 * const stats = await getDesignIdStats(contract, "DESIGN_123");
 * console.log(`Minted: ${stats.totalMinted}, Listed: ${stats.totalListed}`);
 * ```
 */
export async function getDesignIdStats(
  astraNFTCollectibleContract: Contract,
  designId: string
): Promise<DesignIdStats> {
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
 * 
 * @example
 * ```typescript
 * const stats = await getDesignIdStatsOptimized(contract, "DESIGN_123", 20);
 * ```
 */
export async function getDesignIdStatsOptimized(
  astraNFTCollectibleContract: Contract,
  designId: string,
  batchSize: number = 10
): Promise<DesignIdStats> {
  if (!designId || designId.trim().length === 0) {
    throw new Error("Design ID cannot be empty");
  }

  if (batchSize <= 0) {
    throw new Error("Batch size must be greater than 0");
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
    const batchPromises: Promise<{ tokenId: bigint; isListed: boolean } | null>[] = [];
    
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
            // Silently skip tokens that might have been burned or don't exist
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
 * Ultra-optimized version that fetches all data in a single batch
 * Warning: This can be memory-intensive for large collections
 * 
 * @param astraNFTCollectibleContract - The ethers Contract instance for AstraNFTCollectible
 * @param designId - The design ID to check
 * @returns Object with totalMinted and totalListed counts
 */
export async function getDesignIdStatsBatch(
  astraNFTCollectibleContract: Contract,
  designId: string
): Promise<DesignIdStats> {
  if (!designId || designId.trim().length === 0) {
    throw new Error("Design ID cannot be empty");
  }

  // Get total supply of NFTs
  const totalSupply = await astraNFTCollectibleContract.totalSupply();
  const supply = Number(totalSupply);

  // Fetch all token IDs in parallel
  const tokenIdPromises: Promise<bigint>[] = [];
  for (let i = 0; i < supply; i++) {
    tokenIdPromises.push(
      astraNFTCollectibleContract.tokenByIndex(i).catch(() => BigInt(0))
    );
  }
  const tokenIds = await Promise.all(tokenIdPromises);

  // Filter out invalid token IDs (0 indicates error)
  const validTokenIds = tokenIds.filter(id => id !== BigInt(0));

  // Fetch all design IDs in parallel
  const designIdPromises = validTokenIds.map(tokenId =>
    astraNFTCollectibleContract.getDesignId(tokenId).catch(() => "")
  );
  const designIds = await Promise.all(designIdPromises);

  // Fetch all listing statuses in parallel
  const listingPromises = validTokenIds.map(tokenId =>
    astraNFTCollectibleContract.isNFTListed(tokenId).catch(() => false)
  );
  const listingStatuses = await Promise.all(listingPromises);

  // Count matching design IDs and their listing status
  let totalMinted = 0;
  let totalListed = 0;

  for (let i = 0; i < designIds.length; i++) {
    if (designIds[i] === designId) {
      totalMinted++;
      if (listingStatuses[i]) {
        totalListed++;
      }
    }
  }

  return {
    totalMinted,
    totalListed
  };
}


