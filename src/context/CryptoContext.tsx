import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import type { StoredKey, KeyPurpose } from '../types/crypto';
import { saveKeysToStorage, initializeDefaultKeys } from '../services/keyStoreService';
import { generateRsaKeyPair } from '../services/cryptoService';

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  title?: string;
  message: string;
  duration?: number;
}

interface CryptoContextType {
  keys: StoredKey[];
  isLoadingKeys: boolean;
  activeRecipientKey: StoredKey | undefined;
  activeSignerKey: StoredKey | undefined;
  activeRecipientKeyId: string;
  activeSignerKeyId: string;
  setActiveRecipientKeyId: (id: string) => void;
  setActiveSignerKeyId: (id: string) => void;
  createKeyPair: (purpose: KeyPurpose, keySize: 2048 | 3072, name: string) => Promise<StoredKey>;
  deleteKey: (id: string) => void;
  addKey: (key: StoredKey) => void;
  toasts: ToastMessage[];
  addToast: (message: string, type?: ToastMessage['type'], title?: string) => void;
  removeToast: (id: string) => void;
  isDemoMode: boolean;
  setIsDemoMode: (active: boolean) => void;
  demoStep: number;
  setDemoStep: (step: number | ((prev: number) => number)) => void;
  lastEncryptedPackage: string | null;
  setLastEncryptedPackage: (pkg: string | null) => void;
  lastSignedFilePackage: string | null;
  setLastSignedFilePackage: (pkg: string | null) => void;
}

const CryptoContext = createContext<CryptoContextType | undefined>(undefined);

export const CryptoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [keys, setKeys] = useState<StoredKey[]>([]);
  const [isLoadingKeys, setIsLoadingKeys] = useState(true);
  const [activeRecipientKeyId, setActiveRecipientKeyId] = useState<string>('');
  const [activeSignerKeyId, setActiveSignerKeyId] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [demoStep, setDemoStep] = useState<number>(1);
  const [lastEncryptedPackage, setLastEncryptedPackage] = useState<string | null>(null);
  const [lastSignedFilePackage, setLastSignedFilePackage] = useState<string | null>(null);

  // Initialize keys on mount
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const loaded = await initializeDefaultKeys();
        if (!mounted) return;
        setKeys(loaded);

        const defaultEncKey = loaded.find((k) => k.purpose === 'encryption');
        if (defaultEncKey) setActiveRecipientKeyId(defaultEncKey.id);

        const defaultSignKey = loaded.find((k) => k.purpose === 'signing');
        if (defaultSignKey) setActiveSignerKeyId(defaultSignKey.id);
      } catch (err) {
        console.error('Failed to init keys:', err);
      } finally {
        if (mounted) setIsLoadingKeys(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const addToast = (message: string, type: ToastMessage['type'] = 'info', title?: string) => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    const newToast: ToastMessage = { id, message, type, title };
    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const createKeyPair = async (purpose: KeyPurpose, keySize: 2048 | 3072, name: string): Promise<StoredKey> => {
    const newKey = await generateRsaKeyPair(purpose, keySize, name);
    const updated = [newKey, ...keys];
    setKeys(updated);
    saveKeysToStorage(updated);

    if (purpose === 'encryption') {
      setActiveRecipientKeyId(newKey.id);
    } else {
      setActiveSignerKeyId(newKey.id);
    }

    addToast(`Generated ${newKey.name} (${keySize}-bit)`, 'success', 'Key Pair Created');
    return newKey;
  };

  const deleteKey = (id: string) => {
    const updated = keys.filter((k) => k.id !== id);
    setKeys(updated);
    saveKeysToStorage(updated);

    if (activeRecipientKeyId === id) {
      const nextEnc = updated.find((k) => k.purpose === 'encryption');
      setActiveRecipientKeyId(nextEnc ? nextEnc.id : '');
    }
    if (activeSignerKeyId === id) {
      const nextSign = updated.find((k) => k.purpose === 'signing');
      setActiveSignerKeyId(nextSign ? nextSign.id : '');
    }
    addToast('Key removed from storage', 'info');
  };

  const addKey = (key: StoredKey) => {
    const updated = [key, ...keys.filter((k) => k.id !== key.id)];
    setKeys(updated);
    saveKeysToStorage(updated);
    if (key.purpose === 'encryption') {
      setActiveRecipientKeyId(key.id);
    } else {
      setActiveSignerKeyId(key.id);
    }
    addToast(`Imported key: ${key.name}`, 'success');
  };

  const activeRecipientKey = useMemo(
    () => keys.find((k) => k.id === activeRecipientKeyId && k.purpose === 'encryption'),
    [keys, activeRecipientKeyId]
  );

  const activeSignerKey = useMemo(
    () => keys.find((k) => k.id === activeSignerKeyId && k.purpose === 'signing'),
    [keys, activeSignerKeyId]
  );

  return (
    <CryptoContext.Provider
      value={{
        keys,
        isLoadingKeys,
        activeRecipientKey,
        activeSignerKey,
        activeRecipientKeyId,
        activeSignerKeyId,
        setActiveRecipientKeyId,
        setActiveSignerKeyId,
        createKeyPair,
        deleteKey,
        addKey,
        toasts,
        addToast,
        removeToast,
        isDemoMode,
        setIsDemoMode,
        demoStep,
        setDemoStep,
        lastEncryptedPackage,
        setLastEncryptedPackage,
        lastSignedFilePackage,
        setLastSignedFilePackage,
      }}
    >
      {children}
    </CryptoContext.Provider>
  );
};

export const useCrypto = () => {
  const context = useContext(CryptoContext);
  if (!context) {
    throw new Error('useCrypto must be used within a CryptoProvider');
  }
  return context;
};
