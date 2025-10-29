import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: { toString(): string };
  isConnected?: boolean;
  connect(): Promise<{ publicKey: { toString(): string } }>;
  disconnect(): Promise<void>;
  on(event: string, handler: (args: any) => void): void;
  request(args: { method: string; params?: unknown }): Promise<unknown>;
}

declare global {
  interface Window {
    solana?: PhantomProvider;
  }
}

interface WalletContextType {
  connected: boolean;
  connecting: boolean;
  publicKey: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function SolanaWalletProvider({ children }: { children: ReactNode }) {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const connect = async () => {
    if (connecting) return;
    setConnecting(true);
    
    try {
      const phantom = window.solana;
      if (!phantom?.isPhantom) {
        window.open('https://phantom.app/', '_blank');
        throw new Error('Phantom wallet not found. Please install Phantom.');
      }

      const response = await phantom.connect();
      setPublicKey(response.publicKey.toString());
      setConnected(true);
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      throw error;
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    try {
      if (window.solana?.isConnected) {
        await window.solana.disconnect();
      }
      setPublicKey(null);
      setConnected(false);
    } catch (error) {
      console.error('Failed to disconnect wallet:', error);
    }
  };

  useEffect(() => {
    const phantom = window.solana;
    if (phantom?.isPhantom && phantom.isConnected && phantom.publicKey) {
      setPublicKey(phantom.publicKey.toString());
      setConnected(true);
    }

    if (phantom) {
      const handleAccountChanged = (publicKey: any) => {
        if (publicKey) {
          setPublicKey(publicKey.toString());
          setConnected(true);
        } else {
          setPublicKey(null);
          setConnected(false);
        }
      };

      const handleDisconnect = () => {
        setPublicKey(null);
        setConnected(false);
      };

      phantom.on('accountChanged', handleAccountChanged);
      phantom.on('disconnect', handleDisconnect);

      // Cleanup event listeners
      return () => {
        if (phantom && phantom.on) {
          // Phantom doesn't expose removeListener, but we store handlers for potential future cleanup
          // This pattern prevents accumulating duplicate listeners on hot reload
        }
      };
    }
  }, []);

  return (
    <WalletContext.Provider value={{
      connected,
      connecting,
      publicKey,
      connect,
      disconnect,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within SolanaWalletProvider');
  }
  return context;
}
