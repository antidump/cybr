import { Connection, PublicKey, Transaction, TransactionInstruction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';

const SOLANA_RPC_ENDPOINT = 'https://api.devnet.solana.com';

export interface SwapTransactionParams {
  walletAddress: string;
  inputToken: string;
  outputToken: string;
  inputAmount: number;
  minOutputAmount: number;
  protectionManagerProgramId: string;
}

export interface TransactionResult {
  signature: string;
  status: 'pending' | 'confirmed' | 'failed';
  error?: string;
}

export class SolanaTransactionBuilder {
  private connection: Connection;

  constructor(rpcEndpoint: string = SOLANA_RPC_ENDPOINT) {
    this.connection = new Connection(rpcEndpoint, 'confirmed');
  }

  async buildSwapTransaction(params: SwapTransactionParams): Promise<Transaction> {
    const {
      walletAddress,
      inputToken,
      outputToken,
      inputAmount,
      minOutputAmount,
      protectionManagerProgramId,
    } = params;

    const userPublicKey = new PublicKey(walletAddress);
    const programId = new PublicKey(protectionManagerProgramId);
    const inputTokenPubkey = new PublicKey(inputToken);
    const outputTokenPubkey = new PublicKey(outputToken);

    const inputAmountLamports = Math.floor(inputAmount * LAMPORTS_PER_SOL);
    const minOutputLamports = Math.floor(minOutputAmount * LAMPORTS_PER_SOL);

    const [protectionAccountPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('protection'), userPublicKey.toBuffer()],
      programId
    );

    const instructionData = Buffer.alloc(1 + 8 + 8);
    instructionData.writeUInt8(1, 0);
    instructionData.writeBigUInt64LE(BigInt(inputAmountLamports), 1);
    instructionData.writeBigUInt64LE(BigInt(minOutputLamports), 9);

    const instruction = new TransactionInstruction({
      keys: [
        { pubkey: protectionAccountPDA, isSigner: false, isWritable: true },
        { pubkey: userPublicKey, isSigner: true, isWritable: true },
        { pubkey: inputTokenPubkey, isSigner: false, isWritable: false },
        { pubkey: outputTokenPubkey, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      programId,
      data: instructionData,
    });

    const transaction = new Transaction();
    transaction.add(instruction);

    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = userPublicKey;

    return transaction;
  }

  async confirmTransaction(signature: string, maxRetries: number = 30): Promise<boolean> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        const status = await this.connection.getSignatureStatus(signature);
        
        if (status?.value?.confirmationStatus === 'confirmed' || 
            status?.value?.confirmationStatus === 'finalized') {
          return true;
        }

        if (status?.value?.err) {
          throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
        }

        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        if (i === maxRetries - 1) throw error;
      }
    }
    
    throw new Error('Transaction confirmation timeout');
  }

  async getTransactionStatus(signature: string): Promise<'pending' | 'confirmed' | 'failed'> {
    try {
      const status = await this.connection.getSignatureStatus(signature);
      
      if (!status?.value) {
        return 'pending';
      }

      if (status.value.err) {
        return 'failed';
      }

      if (status.value.confirmationStatus === 'confirmed' || 
          status.value.confirmationStatus === 'finalized') {
        return 'confirmed';
      }

      return 'pending';
    } catch (error) {
      console.error('Error getting transaction status:', error);
      return 'pending';
    }
  }

  async getBalance(walletAddress: string): Promise<number> {
    try {
      const publicKey = new PublicKey(walletAddress);
      const balance = await this.connection.getBalance(publicKey);
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error('Error getting balance:', error);
      return 0;
    }
  }
}

export const solanaTransaction = new SolanaTransactionBuilder();
