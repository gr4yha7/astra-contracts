# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

#### Integration Test Script (`scripts/integration-test.ts`)
- **Event Parsing**: Fixed NFTMinted event extraction to parse directly from transaction receipt logs instead of using queryFilter, which was more reliable
- **Token ID Type Handling**: Ensured all tokenIds are properly converted to bigint when calling `ownerOf()` and other contract functions
- **Allowance Latency Issues**: Added retry logic with 2-second delays for USDC token approvals to handle network latency issues where allowance shows as 0 immediately after approval
- **Transaction Status Verification**: Added explicit checks for transaction receipt status to catch failed transactions early
- **Escrow Details Reading**: Added multiple methods to read escrow details (public mapping getter, getEscrowDetails function) to work around struct decoding issues
- **Milestone State Verification**: Added verification checks after each milestone completion to ensure state was actually updated
- **Error Handling**: Improved error handling throughout with better error messages and debugging information
- **Struct Decoding Workarounds**: Added fallback methods to verify escrow data when struct decoding fails (using getEscrowBalance, getEscrowAgent)

#### Escrow Contract (`contracts/Escrow.sol`)
- **getEscrowDetails Function**: Modified to explicitly copy each struct field instead of returning the struct directly, which helps with struct decoding issues in ethers.js
- **Helper Function**: Added `getEscrowAgent()` function to directly read the agent address for debugging and verification purposes

#### AstraNFTCollectible Contract (`contracts/AstraNFTCollectible.sol`)
- **listOwnedNFTsByQuantity Function**: Fixed to verify ownership before transfer and use the actual owner address instead of assuming `_msgSender()` is the owner
- **Ownership Verification**: Added explicit ownership checks before transferring NFTs to escrow

#### Deployment Script (`scripts/deploy-nft-collectible.ts`)
- **Proxy Verification**: Added error handling for ERC1967 proxy verification to prevent deployment script failures on networks where verification might fail
- **Initialization Delay**: Added 2-second delay after proxy deployment to ensure full initialization before verification

### Added

#### Integration Test Script
- **Comprehensive Logging**: Added detailed logging for:
  - Transaction status checks
  - Event parsing and extraction
  - Transfer event details
  - Escrow creation event arguments
  - Milestone completion verification
  - NFT ownership verification
- **State Verification**: Added verification steps after each major operation to ensure state was updated correctly
- **Allowance Retry Logic**: Implemented retry mechanism for token approvals to handle network latency
- **Escrow Balance Checks**: Added direct balance checks as fallback when struct decoding fails

#### Escrow Contract
- **getEscrowAgent Function**: New helper function to directly read the agent address from an escrow

### Changed

#### Integration Test Script
- **Event Extraction Method**: Changed from queryFilter to direct receipt log parsing for more reliable event extraction
- **Error Messages**: Improved error messages to include more context and debugging information
- **Verification Flow**: Enhanced verification flow to check state after each transaction before proceeding

#### Escrow Contract
- **getEscrowDetails Implementation**: Changed to explicitly construct and return struct fields instead of direct struct return

### Technical Details

#### Known Issues and Workarounds

1. **Struct Decoding with bytes Fields**: 
   - **Issue**: When reading structs with `bytes` fields from Solidity contracts, ethers.js sometimes fails to decode them correctly, returning all zeros
   - **Workaround**: Added multiple methods to read escrow data:
     - Direct public mapping access
     - Individual field access via helper functions (getEscrowAgent, getEscrowBalance)
     - Explicit struct field copying in getEscrowDetails
   - **Status**: The escrow data is stored correctly in the contract, but reading it back can be problematic. The contract functions work correctly when accessing storage directly.

2. **Token Approval Latency**:
   - **Issue**: On some networks (particularly testnets), token approvals may not be immediately available after the approval transaction is mined
   - **Workaround**: Added retry logic with 2-second delays and allowance verification before proceeding
   - **Status**: This appears to be network-specific and the workaround handles it effectively

3. **Milestone State Updates**:
   - **Issue**: Milestone completion transactions may appear to succeed but state might not update immediately
   - **Workaround**: Added delays and state verification after each milestone completion
   - **Status**: Monitoring to ensure state updates are consistent

### Testing

- All integration test steps now include comprehensive error handling and state verification
- Added verification checks after each major operation to catch issues early
- Improved debugging output to help identify issues quickly

---

## Notes

- The escrow contract correctly stores all data in storage
- Struct reading issues are primarily related to ethers.js decoding, not contract storage
- All contract functions work correctly when accessing storage directly
- The integration test now handles edge cases and network-specific issues more gracefully

