/**
 * CIPHERGUARD Cryptographic Types & Data Contracts
 * Real Web Crypto API implementation types
 */

export type KeyPurpose = 'encryption' | 'signing';

export interface StoredKey {
  id: string;
  name: string;
  purpose: KeyPurpose;
  algorithm: 'RSA-OAEP' | 'RSA-PSS';
  keySize: 2048 | 3072 | 4096;
  hash: 'SHA-256';
  createdAt: number;
  fingerprint: string; // SHA-256 of public key SPKI
  publicKey: CryptoKey;
  privateKey?: CryptoKey; // Optional if only public key imported
  publicKeyJwk?: JsonWebKey;
  privateKeyJwk?: JsonWebKey;
  publicKeyPem?: string;
  privateKeyPem?: string;
  isDefault?: boolean;
}

export interface CipherGuardPackage {
  format: 'CIPHERGUARD_ENCRYPTED_PACKAGE';
  version: '1.0';
  timestamp: number;
  metadata: {
    originalName: string;
    mimeType: string;
    originalSize: number;
    sha256Digest: string; // Plaintext SHA-256 digest
    encryptedAt: string;
    fileExtension: string;
  };
  cryptography: {
    symmetric: {
      algorithm: 'AES-GCM';
      keyLengthBits: 256;
      iv: string; // Base64 encoded 96-bit (12 bytes) IV
      ivLengthBits: 96;
      tagLengthBits: 128;
    };
    asymmetric: {
      algorithm: 'RSA-OAEP';
      modulusBits: number;
      hash: 'SHA-256';
      wrappedAesKey: string; // Base64 encoded RSA-wrapped AES key
      recipientKeyFingerprint: string;
      recipientKeyName?: string;
    };
  };
  payload: {
    ciphertext: string; // Base64 encoded AES-GCM ciphertext + 128-bit authentication tag
    ciphertextSize: number;
  };
}

export interface EncryptionResult {
  packageData: CipherGuardPackage;
  packageJson: string;
  originalFile: {
    name: string;
    size: number;
    type: string;
    sha256: string;
  };
  metrics: {
    aesKeyGenerationMs: number;
    aesEncryptionMs: number;
    rsaKeyWrappingMs: number;
    totalMs: number;
    encryptedSize: number;
  };
  aesKeyExportedHex?: string; // For educational inspection only
  ivHex: string;
}

export interface DecryptionResult {
  recoveredFile: {
    name: string;
    size: number;
    type: string;
    sha256: string;
    blob: Blob;
    url: string;
  };
  integrityVerified: boolean;
  tagVerified: boolean;
  metrics: {
    rsaUnwrapMs: number;
    aesDecryptionMs: number;
    totalMs: number;
  };
}

export interface DigitalSignaturePackage {
  format: 'CIPHERGUARD_DIGITAL_SIGNATURE';
  version: '1.0';
  timestamp: number;
  metadata: {
    originalName: string;
    originalSize: number;
    mimeType: string;
    fileSha256: string;
    signedAt: string;
  };
  signature: {
    algorithm: 'RSA-PSS';
    saltLength: number; // 32 bytes for SHA-256
    hash: 'SHA-256';
    signatureBase64: string;
    signerFingerprint: string;
    signerKeyName?: string;
  };
}

export interface SignatureVerificationResult {
  isValid: boolean;
  fileMatch: boolean;
  signerFingerprint: string;
  claimedFingerprint: string;
  keyMatch: boolean;
  details: string;
  verifiedAt: string;
}
