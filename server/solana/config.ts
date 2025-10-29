import { PublicKey, Connection, clusterApiUrl } from "@solana/web3.js";

// Solana Configuration
export const SOLANA_NETWORK = process.env.SOLANA_NETWORK || "devnet";
export const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || clusterApiUrl(SOLANA_NETWORK as any);

// Program IDs (deployed on devnet)
export const PROGRAM_IDS = {
  PROTECTION_MANAGER: new PublicKey("835NApE56thzrECSzQnBiEGgwDpgHbeMxw9xPWHZcsEj"),
  ROUTE_EXECUTOR: new PublicKey("ED8b3n8TAyFGohFofCFiUFFT2X3xpsUpSEajWmCZbJ8n"),
  PROOF_VERIFIER: new PublicKey("CYeCspx1DjYxYQZgMWz1sRPzKg9UxVWhMx5rRM4HihzQ"),
  BATCH_COORDINATOR: new PublicKey("Cxajg3f3QNHXLqD1w5yYCMN4V7BsQKXE2LAnEPH73F8S"),
};

// Create Solana connection
export function getSolanaConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, {
    commitment: "confirmed",
    confirmTransactionInitialTimeout: 60000, // 60 seconds
  });
}

// MagicBlock Configuration
export const MAGICBLOCK_CONFIG = {
  ROUTER_URL: process.env.MAGICBLOCK_ROUTER_URL || "https://devnet-router.magicblock.app",
  REGION: process.env.MAGICBLOCK_REGION || "us", // us, eu, asia
  API_KEY: process.env.MAGICBLOCK_API_KEY || "",
};

export function getMagicBlockEndpoint(): string {
  const regionEndpoints: Record<string, string> = {
    us: "https://us.magicblock.app",
    eu: "https://eu.magicblock.app",
    asia: "https://asia.magicblock.app",
  };
  
  return regionEndpoints[MAGICBLOCK_CONFIG.REGION] || regionEndpoints.us;
}

// Token addresses (common Solana tokens on devnet)
export const TOKEN_ADDRESSES = {
  SOL: "So11111111111111111111111111111111111111112",
  USDC: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU", // USDC devnet
  USDT: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT devnet
  RAY: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", // Raydium token devnet
  JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", // Jupiter token devnet
};

export function getTokenPublicKey(symbol: string): PublicKey {
  const address = TOKEN_ADDRESSES[symbol as keyof typeof TOKEN_ADDRESSES];
  if (!address) {
    throw new Error(`Token ${symbol} not found`);
  }
  return new PublicKey(address);
}
