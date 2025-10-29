import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";
import {
  getPrograms,
  getProtectionAccountPDA,
  getTransactionAccountPDA,
  getProofAccountPDA,
  getBatchAccountPDA,
} from "./programs";
import { getSolanaConnection } from "./config";

export class SolanaProtectionService {
  private programs;
  private connection;

  constructor() {
    this.connection = getSolanaConnection();
    this.programs = getPrograms();
  }

  /**
   * Initialize protection account for a wallet (call this once per user)
   */
  async initializeProtection(walletAddress: PublicKey) {
    try {
      const [protectionAccountPDA] = getProtectionAccountPDA(walletAddress);
      
      // Check if account already exists
      const accountInfo = await this.connection.getAccountInfo(protectionAccountPDA);
      if (accountInfo) {
        console.log("Protection account already initialized");
        return { success: true, pda: protectionAccountPDA.toBase58(), exists: true };
      }

      console.log("Protection account needs initialization:", protectionAccountPDA.toBase58());
      return {
        success: false,
        pda: protectionAccountPDA.toBase58(),
        exists: false,
        message: "User needs to initialize protection account from frontend",
      };
    } catch (error: any) {
      console.error("Error checking protection account:", error);
      throw new Error(`Failed to check protection account: ${error.message}`);
    }
  }

  /**
   * Check if protection account exists
   */
  async checkProtectionAccount(walletAddress: PublicKey): Promise<boolean> {
    const [protectionAccountPDA] = getProtectionAccountPDA(walletAddress);
    const accountInfo = await this.connection.getAccountInfo(protectionAccountPDA);
    return accountInfo !== null;
  }

  /**
   * Get protection account data
   */
  async getProtectionAccountData(walletAddress: PublicKey) {
    try {
      const [protectionAccountPDA] = getProtectionAccountPDA(walletAddress);
      const program: any = this.programs.protectionManager;
      const account = await program.account.protectionAccount.fetch(protectionAccountPDA);
      
      return {
        owner: account.owner.toBase58(),
        totalTransactions: account.totalTransactions.toString(),
        totalSavings: account.totalSavings.toString(),
        mevAttacksBlocked: account.mevAttacksBlocked,
        settings: account.settings,
      };
    } catch (error: any) {
      console.error("Error fetching protection account:", error);
      return null;
    }
  }

  /**
   * Get transaction account data
   */
  async getTransactionData(walletAddress: PublicKey, transactionId: Buffer) {
    try {
      const [transactionAccountPDA] = getTransactionAccountPDA(walletAddress, transactionId);
      const program: any = this.programs.protectionManager;
      const account = await program.account.transaction.fetch(transactionAccountPDA);
      
      return {
        id: Buffer.from(account.id).toString("hex"),
        owner: account.owner.toBase58(),
        inputToken: account.inputToken.toBase58(),
        outputToken: account.outputToken.toBase58(),
        inputAmount: account.inputAmount.toString(),
        outputAmount: account.outputAmount.toString(),
        riskScore: account.riskScore,
        selectedRoute: account.selectedRoute,
        status: account.status,
        proofHash: Buffer.from(account.proofHash).toString("hex"),
        batchId: account.batchId ? Buffer.from(account.batchId).toString("hex") : null,
        createdAt: new Date(account.createdAt.toNumber() * 1000).toISOString(),
        completedAt: account.completedAt
          ? new Date(account.completedAt.toNumber() * 1000).toISOString()
          : null,
      };
    } catch (error: any) {
      console.error("Error fetching transaction:", error);
      return null;
    }
  }

  /**
   * Get proof data
   */
  async getProofData(transactionId: Buffer) {
    try {
      const [proofAccountPDA] = getProofAccountPDA(transactionId);
      const program: any = this.programs.proofVerifier;
      const account = await program.account.proofOfRoute.fetch(proofAccountPDA);
      
      return {
        proofHash: Buffer.from(account.proofHash).toString("hex"),
        transactionId: Buffer.from(account.transactionId).toString("hex"),
        routesConsidered: account.routesConsidered,
        selectedRoute: account.selectedRoute,
        selectionReasoning: account.selectionReasoning,
        mevDetectionLog: account.mevDetectionLog,
        simulationTimeMs: account.simulationTimeMs,
        routeSelectionTimeMs: account.routeSelectionTimeMs,
        executionTimeMs: account.executionTimeMs,
        totalTimeMs: account.totalTimeMs,
        blockchainSignature: account.blockchainSignature
          ? Buffer.from(account.blockchainSignature).toString("hex")
          : null,
        createdAt: new Date(account.createdAt.toNumber() * 1000).toISOString(),
      };
    } catch (error: any) {
      console.error("Error fetching proof:", error);
      return null;
    }
  }

  /**
   * Get batch data
   */
  async getBatchData(authority: PublicKey, timestamp: number) {
    try {
      const [batchAccountPDA] = getBatchAccountPDA(authority, timestamp);
      const program: any = this.programs.batchCoordinator;
      const account = await program.account.batch.fetch(batchAccountPDA);
      
      return {
        id: Buffer.from(account.id).toString("hex"),
        transactions: account.transactions.map((tx: any) => Buffer.from(tx).toString("hex")),
        transactionCount: account.transactionCount,
        totalValue: account.totalValue.toString(),
        status: account.status,
        createdAt: new Date(account.createdAt.toNumber() * 1000).toISOString(),
        executedAt: account.executedAt
          ? new Date(account.executedAt.toNumber() * 1000).toISOString()
          : null,
        completedAt: account.completedAt
          ? new Date(account.completedAt.toNumber() * 1000).toISOString()
          : null,
        executionTimeMs: account.executionTimeMs || 0,
        batchHash: Buffer.from(account.batchHash).toString("hex"),
      };
    } catch (error: any) {
      console.error("Error fetching batch:", error);
      return null;
    }
  }

  /**
   * Listen to program events
   */
  async subscribeToEvents(eventCallback: (event: any) => void) {
    // Subscribe to Protection Manager events
    const protectionListener = this.programs.protectionManager.addEventListener(
      "TransactionSubmitted",
      (event, slot) => {
        eventCallback({
          program: "protection_manager",
          event: "TransactionSubmitted",
          data: event,
          slot,
        });
      }
    );

    // Subscribe to Batch Coordinator events
    const batchListener = this.programs.batchCoordinator.addEventListener(
      "BatchExecuted",
      (event, slot) => {
        eventCallback({
          program: "batch_coordinator",
          event: "BatchExecuted",
          data: event,
          slot,
        });
      }
    );

    // Return cleanup function
    return () => {
      this.programs.protectionManager.removeEventListener(protectionListener);
      this.programs.batchCoordinator.removeEventListener(batchListener);
    };
  }
}

// Lazy singleton instance
let solanaProtectionServiceInstance: SolanaProtectionService | null = null;

export function getSolanaProtectionService(): SolanaProtectionService {
  if (!solanaProtectionServiceInstance) {
    solanaProtectionServiceInstance = new SolanaProtectionService();
  }
  return solanaProtectionServiceInstance;
}
