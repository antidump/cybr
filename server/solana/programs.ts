import { AnchorProvider, Program, Wallet } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { getSolanaConnection, PROGRAM_IDS } from "./config";
import protectionManagerIdl from "../idl/protection_manager.json";
import routeExecutorIdl from "../idl/route_executor.json";
import proofVerifierIdl from "../idl/proof_verifier.json";
import batchCoordinatorIdl from "../idl/batch_coordinator.json";

// Mock wallet for backend (read-only operations)
// For write operations, user's wallet will be used from frontend
class BackendWallet implements Wallet {
  constructor(readonly payer: Keypair) {}

  async signTransaction(tx: any): Promise<any> {
    tx.partialSign(this.payer);
    return tx;
  }

  async signAllTransactions(txs: any[]): Promise<any[]> {
    return txs.map((tx) => {
      tx.partialSign(this.payer);
      return tx;
    });
  }

  get publicKey(): PublicKey {
    return this.payer.publicKey;
  }
}

// Create Anchor provider
export function createProvider(connection?: Connection): AnchorProvider {
  const conn = connection || getSolanaConnection();
  
  // Create a dummy keypair for read-only operations
  // For actual transactions, we'll use the user's wallet from frontend
  const dummyKeypair = Keypair.generate();
  const wallet = new BackendWallet(dummyKeypair);
  
  return new AnchorProvider(
    conn,
    wallet,
    { commitment: "confirmed", preflightCommitment: "confirmed" }
  );
}

// Initialize programs
export function getPrograms(provider?: AnchorProvider) {
  const anchorProvider = provider || createProvider();
  
  return {
    protectionManager: new Program(
      protectionManagerIdl as any,
      anchorProvider
    ),
    routeExecutor: new Program(
      routeExecutorIdl as any,
      anchorProvider
    ),
    proofVerifier: new Program(
      proofVerifierIdl as any,
      anchorProvider
    ),
    batchCoordinator: new Program(
      batchCoordinatorIdl as any,
      anchorProvider
    ),
  };
}

// Helper to get Protection Account PDA
export function getProtectionAccountPDA(walletAddress: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("protection"), walletAddress.toBuffer()],
    PROGRAM_IDS.PROTECTION_MANAGER
  );
}

// Helper to get Transaction Account PDA
export function getTransactionAccountPDA(
  walletAddress: PublicKey,
  transactionId: Uint8Array | Buffer
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from("transaction"),
      walletAddress.toBuffer(),
      Buffer.from(transactionId),
    ],
    PROGRAM_IDS.PROTECTION_MANAGER
  );
}

// Helper to get Proof Account PDA
export function getProofAccountPDA(transactionId: Uint8Array | Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("proof"), Buffer.from(transactionId)],
    PROGRAM_IDS.PROOF_VERIFIER
  );
}

// Helper to get Batch Account PDA
export function getBatchAccountPDA(
  authority: PublicKey,
  timestamp: number
): [PublicKey, number] {
  const timestampBuffer = Buffer.alloc(8);
  timestampBuffer.writeBigInt64LE(BigInt(timestamp));
  
  return PublicKey.findProgramAddressSync(
    [Buffer.from("batch"), authority.toBuffer(), timestampBuffer],
    PROGRAM_IDS.BATCH_COORDINATOR
  );
}

// Helper to convert transaction ID to Buffer
export function transactionIdToBuffer(txId: string): Buffer {
  // Remove any dashes if present
  const cleanId = txId.replace(/-/g, "");
  return Buffer.from(cleanId, "hex");
}

// Helper to convert Buffer to hex string
export function bufferToHex(buffer: Buffer | Uint8Array): string {
  return Buffer.from(buffer).toString("hex");
}
