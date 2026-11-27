/**
 * CIPHERGUARD Key Storage & Persistence Service
 * Stores RSA keys safely in browser local storage as JWK representations,
 * rehydrating them into live CryptoKey instances upon startup.
 */

import type { StoredKey, KeyPurpose } from '../types/crypto';
import { generateRsaKeyPair, importPublicKey, importPrivateKey } from './cryptoService';

const STORAGE_KEY = 'cipherguard_keys_v1';

interface SerializedStoredKey {
  id: string;
  name: string;
  purpose: KeyPurpose;
  algorithm: 'RSA-OAEP' | 'RSA-PSS';
  keySize: 2048 | 3072 | 4096;
  hash: 'SHA-256';
  createdAt: number;
  fingerprint: string;
  publicKeyJwk: JsonWebKey;
  privateKeyJwk?: JsonWebKey;
  publicKeyPem: string;
  privateKeyPem?: string;
  isDefault?: boolean;
}

/**
 * Rehydrates a serialized key into live CryptoKey objects
 */
async function rehydrateKey(serialized: SerializedStoredKey): Promise<StoredKey> {
  const { key: publicKey } = await importPublicKey(serialized.publicKeyJwk, serialized.purpose);

  let privateKey: CryptoKey | undefined;
  if (serialized.privateKeyJwk) {
    const res = await importPrivateKey(serialized.privateKeyJwk, serialized.purpose);
    privateKey = res.key;
  }

  return {
    ...serialized,
    publicKey,
    privateKey,
  };
}

/**
 * Loads all keys from browser storage
 */
export async function loadStoredKeys(): Promise<StoredKey[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const list: SerializedStoredKey[] = JSON.parse(raw);
    const rehydrated = await Promise.all(
      list.map(async (item) => {
        try {
          return await rehydrateKey(item);
        } catch (e) {
          console.warn('Failed to rehydrate key:', item.id, e);
          return null;
        }
      })
    );
    return rehydrated.filter((k): k is StoredKey => k !== null);
  } catch (err) {
    console.error('Error loading stored keys:', err);
    return [];
  }
}

/**
 * Saves all keys to browser storage
 */
export function saveKeysToStorage(keys: StoredKey[]): void {
  const serializable: SerializedStoredKey[] = keys.map((k) => ({
    id: k.id,
    name: k.name,
    purpose: k.purpose,
    algorithm: k.algorithm,
    keySize: k.keySize,
    hash: k.hash,
    createdAt: k.createdAt,
    fingerprint: k.fingerprint,
    publicKeyJwk: k.publicKeyJwk!,
    privateKeyJwk: k.privateKeyJwk,
    publicKeyPem: k.publicKeyPem!,
    privateKeyPem: k.privateKeyPem,
    isDefault: k.isDefault,
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
}

/**
 * Ensures initial default keys exist for immediate out-of-the-box demonstration
 */
export async function initializeDefaultKeys(): Promise<StoredKey[]> {
  const existing = await loadStoredKeys();
  if (existing.length > 0) {
    return existing;
  }

  // Generate 1 default RSA-OAEP key for encryption
  const oaepKey = await generateRsaKeyPair('encryption', 2048, 'Primary Recipient Key (RSA-OAEP 2048-bit)');
  oaepKey.isDefault = true;

  // Generate 1 default RSA-PSS key for signing
  const pssKey = await generateRsaKeyPair('signing', 2048, 'Digital Signer Key (RSA-PSS 2048-bit)');
  pssKey.isDefault = true;

  const initialKeys = [oaepKey, pssKey];
  saveKeysToStorage(initialKeys);
  return initialKeys;
}
