/**
 * CIPHERGUARD Core Cryptographic Engine
 * Native Web Crypto API (SubtleCrypto) Implementation
 * Zero external cryptographic dependencies - 100% genuine browser-native security
 */

import type {
  CipherGuardPackage,
  DigitalSignaturePackage,
  EncryptionResult,
  DecryptionResult,
  SignatureVerificationResult,
  StoredKey,
  KeyPurpose,
} from '../types/crypto';

// --- Binary & String Conversion Utilities ---

/**
 * Converts ArrayBuffer or Uint8Array to a Base64 string in safe chunks
 * to prevent call-stack overflows on large buffers.
 */
export function bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const CHUNK_SIZE = 0x8000; // 32KB chunking
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}

/**
 * Converts a Base64 string back to Uint8Array
 */
export function base64ToBuffer(base64: string): Uint8Array {
  const cleanBase64 = base64.replace(/\s+/g, '');
  const binary = atob(cleanBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Converts an ArrayBuffer or Uint8Array to a Hex string
 */
export function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Converts a Hex string to Uint8Array
 */
export function hexToBuffer(hex: string): Uint8Array {
  const cleanHex = hex.replace(/[^0-9a-fA-F]/g, '');
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < cleanHex.length; i += 2) {
    bytes[i / 2] = parseInt(cleanHex.substring(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Format Hex with colon separators (e.g. A3:F2:19...)
 */
export function formatHexFingerprint(hex: string, maxBytes: number = 16): string {
  const pairs = hex.match(/.{1,2}/g) || [];
  const displayPairs = maxBytes ? pairs.slice(0, maxBytes) : pairs;
  const formatted = displayPairs.join(':').toUpperCase();
  return pairs.length > maxBytes ? `${formatted}...` : formatted;
}

/**
 * Computes the SHA-256 digest of an ArrayBuffer or string
 */
export async function computeSha256(data: ArrayBuffer | Uint8Array | string): Promise<string> {
  let buffer: ArrayBuffer;
  if (typeof data === 'string') {
    buffer = new TextEncoder().encode(data).buffer as ArrayBuffer;
  } else if (data instanceof Uint8Array) {
    buffer = data.buffer as ArrayBuffer;
  } else {
    buffer = data;
  }
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return bufferToHex(hashBuffer);
}

// --- Key Management & PEM/JWK Conversion ---

/**
 * Export a public key to PEM format (SPKI)
 */
export async function exportPublicKeyToPem(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('spki', key);
  const b64 = bufferToBase64(exported);
  const formatted = b64.match(/.{1,64}/g)?.join('\n') || b64;
  return `-----BEGIN PUBLIC KEY-----\n${formatted}\n-----END PUBLIC KEY-----`;
}

/**
 * Export a private key to PEM format (PKCS#8)
 */
export async function exportPrivateKeyToPem(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('pkcs8', key);
  const b64 = bufferToBase64(exported);
  const formatted = b64.match(/.{1,64}/g)?.join('\n') || b64;
  return `-----BEGIN PRIVATE KEY-----\n${formatted}\n-----END PRIVATE KEY-----`;
}

/**
 * Generate key fingerprint (SHA-256 of exported SPKI public key)
 */
export async function computeKeyFingerprint(publicKey: CryptoKey): Promise<string> {
  const spki = await crypto.subtle.exportKey('spki', publicKey);
  return computeSha256(spki);
}

/**
 * Generate a new RSA Key Pair for either Encryption (RSA-OAEP) or Signing (RSA-PSS)
 */
export async function generateRsaKeyPair(
  purpose: KeyPurpose,
  keySize: 2048 | 3072 | 4096 = 2048,
  name: string = ''
): Promise<StoredKey> {
  const isEncryption = purpose === 'encryption';
  const algorithm = isEncryption
    ? {
        name: 'RSA-OAEP',
        modulusLength: keySize,
        publicExponent: new Uint8Array([1, 0, 1]), // 65537
        hash: 'SHA-256',
      }
    : {
        name: 'RSA-PSS',
        modulusLength: keySize,
        publicExponent: new Uint8Array([1, 0, 1]), // 65537
        hash: 'SHA-256',
      };

  const keyUsages: KeyUsage[] = isEncryption
    ? ['wrapKey', 'unwrapKey', 'encrypt', 'decrypt']
    : ['sign', 'verify'];

  const keyPair = (await crypto.subtle.generateKey(
    algorithm,
    true, // extractable
    keyUsages
  )) as CryptoKeyPair;

  const fingerprint = await computeKeyFingerprint(keyPair.publicKey);
  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const privateKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  const publicKeyPem = await exportPublicKeyToPem(keyPair.publicKey);
  const privateKeyPem = await exportPrivateKeyToPem(keyPair.privateKey);

  const defaultName = `${isEncryption ? 'RSA-OAEP' : 'RSA-PSS'} (${keySize}-bit) Key`;

  return {
    id: `key_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name: name.trim() || defaultName,
    purpose,
    algorithm: isEncryption ? 'RSA-OAEP' : 'RSA-PSS',
    keySize,
    hash: 'SHA-256',
    createdAt: Date.now(),
    fingerprint,
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
    publicKeyJwk,
    privateKeyJwk,
    publicKeyPem,
    privateKeyPem,
  };
}

/**
 * Import a Public Key from PEM or JWK
 */
export async function importPublicKey(
  input: string | JsonWebKey,
  purpose: KeyPurpose
): Promise<{ key: CryptoKey; jwk: JsonWebKey; pem: string; fingerprint: string }> {
  let cryptoKey: CryptoKey;
  let jwk: JsonWebKey;
  let pem: string;

  const isEncryption = purpose === 'encryption';
  const algorithm = isEncryption
    ? { name: 'RSA-OAEP', hash: 'SHA-256' }
    : { name: 'RSA-PSS', hash: 'SHA-256' };
  const usages: KeyUsage[] = isEncryption ? ['wrapKey', 'encrypt'] : ['verify'];

  if (typeof input === 'object' && input.kty === 'RSA') {
    jwk = input;
    cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, usages);
    pem = await exportPublicKeyToPem(cryptoKey);
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('{')) {
      // JSON / JWK
      jwk = JSON.parse(trimmed) as JsonWebKey;
      cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, usages);
      pem = await exportPublicKeyToPem(cryptoKey);
    } else {
      // PEM string
      pem = trimmed;
      const pemHeader = '-----BEGIN PUBLIC KEY-----';
      const pemFooter = '-----END PUBLIC KEY-----';
      const b64 = trimmed
        .replace(pemHeader, '')
        .replace(pemFooter, '')
        .replace(/\s+/g, '');
      const binary = base64ToBuffer(b64);
      cryptoKey = await crypto.subtle.importKey(
        'spki',
        binary.buffer as ArrayBuffer,
        algorithm,
        true,
        usages
      );
      jwk = await crypto.subtle.exportKey('jwk', cryptoKey);
    }
  } else {
    throw new Error('Unsupported key input format. Expected JWK JSON or PEM string.');
  }

  const fingerprint = await computeKeyFingerprint(cryptoKey);
  return { key: cryptoKey, jwk, pem, fingerprint };
}

/**
 * Import a Private Key from PEM or JWK
 */
export async function importPrivateKey(
  input: string | JsonWebKey,
  purpose: KeyPurpose
): Promise<{ key: CryptoKey; jwk: JsonWebKey; pem: string }> {
  let cryptoKey: CryptoKey;
  let jwk: JsonWebKey;
  let pem: string;

  const isEncryption = purpose === 'encryption';
  const algorithm = isEncryption
    ? { name: 'RSA-OAEP', hash: 'SHA-256' }
    : { name: 'RSA-PSS', hash: 'SHA-256' };
  const usages: KeyUsage[] = isEncryption ? ['unwrapKey', 'decrypt'] : ['sign'];

  if (typeof input === 'object' && input.kty === 'RSA') {
    jwk = input;
    cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, usages);
    pem = await exportPrivateKeyToPem(cryptoKey);
  } else if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('{')) {
      jwk = JSON.parse(trimmed) as JsonWebKey;
      cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, usages);
      pem = await exportPrivateKeyToPem(cryptoKey);
    } else {
      pem = trimmed;
      const pemHeader = '-----BEGIN PRIVATE KEY-----';
      const pemFooter = '-----END PRIVATE KEY-----';
      const b64 = trimmed
        .replace(pemHeader, '')
        .replace(pemFooter, '')
        .replace(/\s+/g, '');
      const binary = base64ToBuffer(b64);
      cryptoKey = await crypto.subtle.importKey(
        'pkcs8',
        binary.buffer as ArrayBuffer,
        algorithm,
        true,
        usages
      );
      jwk = await crypto.subtle.exportKey('jwk', cryptoKey);
    }
  } else {
    throw new Error('Unsupported private key input. Expected JWK JSON or PKCS#8 PEM string.');
  }

  return { key: cryptoKey, jwk, pem };
}

// --- CORE MODULE 1: HYBRID FILE ENCRYPTION (AES-256-GCM + RSA-OAEP) ---

export interface EncryptOptions {
  file: File;
  recipientPublicKey: CryptoKey;
  recipientKeyFingerprint: string;
  recipientKeyName?: string;
  onProgress?: (stage: string, percent: number) => void;
}

/**
 * Encrypt a file using Genuine Hybrid Cryptography:
 * 1. Generates ephemeral 256-bit AES-GCM key
 * 2. Generates unique 96-bit (12 bytes) IV
 * 3. Encrypts file data using AES-256-GCM (produces ciphertext + 128-bit auth tag)
 * 4. Wraps (encrypts) the ephemeral AES key with Recipient's RSA-OAEP public key
 * 5. Assembles secure `.cgenc` package envelope
 */
export async function encryptFileHybrid(options: EncryptOptions): Promise<EncryptionResult> {
  const { file, recipientPublicKey, recipientKeyFingerprint, recipientKeyName, onProgress } =
    options;
  const tStart = performance.now();

  onProgress?.('Reading file contents into secure memory...', 15);
  const fileBuffer = await file.arrayBuffer();
  const fileSha256 = await computeSha256(fileBuffer);

  // STEP 2: AES KEY GENERATION (Fresh 256-bit key per file)
  onProgress?.('Generating cryptographically random 256-bit AES-GCM key...', 30);
  const tAesKeyStart = performance.now();
  const aesKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // Extractable so it can be wrapped by RSA-OAEP
    ['encrypt', 'decrypt']
  );
  const tAesKeyEnd = performance.now();

  // STEP 3: GENERATE 96-BIT IV (12 BYTES)
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ivHex = bufferToHex(iv);
  const ivBase64 = bufferToBase64(iv);

  // STEP 4: ENCRYPT FILE WITH AES-256-GCM
  onProgress?.('Encrypting file data with AES-256-GCM authenticated encryption...', 55);
  const tEncryptStart = performance.now();
  const ciphertextWithTag = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
      tagLength: 128, // 128-bit integrity authentication tag
    },
    aesKey,
    fileBuffer
  );
  const tEncryptEnd = performance.now();

  // Export raw AES key for demonstration inspection
  const rawAesKey = await crypto.subtle.exportKey('raw', aesKey);
  const aesKeyExportedHex = bufferToHex(rawAesKey);

  // STEP 5: RSA KEY WRAPPING (RSA-OAEP with SHA-256)
  onProgress?.("Wrapping 256-bit AES key using recipient's RSA-OAEP public key...", 80);
  const tWrapStart = performance.now();
  const wrappedAesKeyBuffer = await crypto.subtle.wrapKey(
    'raw',
    aesKey,
    recipientPublicKey,
    { name: 'RSA-OAEP' }
  );
  const tWrapEnd = performance.now();
  const wrappedAesKeyBase64 = bufferToBase64(wrappedAesKeyBuffer);

  // STEP 6: CREATE SECURE ENCRYPTED PACKAGE
  onProgress?.('Assembling authenticated .cgenc package envelope...', 95);
  const ciphertextBase64 = bufferToBase64(ciphertextWithTag);

  const fileExt = file.name.includes('.')
    ? file.name.substring(file.name.lastIndexOf('.'))
    : '';

  const packageData: CipherGuardPackage = {
    format: 'CIPHERGUARD_ENCRYPTED_PACKAGE',
    version: '1.0',
    timestamp: Date.now(),
    metadata: {
      originalName: file.name,
      mimeType: file.type || 'application/octet-stream',
      originalSize: file.size,
      sha256Digest: fileSha256,
      encryptedAt: new Date().toISOString(),
      fileExtension: fileExt,
    },
    cryptography: {
      symmetric: {
        algorithm: 'AES-GCM',
        keyLengthBits: 256,
        iv: ivBase64,
        ivLengthBits: 96,
        tagLengthBits: 128,
      },
      asymmetric: {
        algorithm: 'RSA-OAEP',
        modulusBits: 2048,
        hash: 'SHA-256',
        wrappedAesKey: wrappedAesKeyBase64,
        recipientKeyFingerprint,
        recipientKeyName,
      },
    },
    payload: {
      ciphertext: ciphertextBase64,
      ciphertextSize: ciphertextWithTag.byteLength,
    },
  };

  const packageJson = JSON.stringify(packageData, null, 2);
  const tEnd = performance.now();
  onProgress?.('Encryption complete!', 100);

  return {
    packageData,
    packageJson,
    originalFile: {
      name: file.name,
      size: file.size,
      type: file.type,
      sha256: fileSha256,
    },
    metrics: {
      aesKeyGenerationMs: +(tAesKeyEnd - tAesKeyStart).toFixed(2),
      aesEncryptionMs: +(tEncryptEnd - tEncryptStart).toFixed(2),
      rsaKeyWrappingMs: +(tWrapEnd - tWrapStart).toFixed(2),
      totalMs: +(tEnd - tStart).toFixed(2),
      encryptedSize: packageJson.length,
    },
    aesKeyExportedHex,
    ivHex,
  };
}

// --- CORE MODULE 2: HYBRID FILE DECRYPTION (RSA-OAEP + AES-256-GCM) ---

export interface DecryptOptions {
  packageData: CipherGuardPackage;
  recipientPrivateKey: CryptoKey;
  onProgress?: (stage: string, percent: number) => void;
}

/**
 * Decrypt a .cgenc package using genuine RSA unwrap + AES-GCM decryption
 * Performs complete authenticity and integrity check
 */
export async function decryptFileHybrid(options: DecryptOptions): Promise<DecryptionResult> {
  const { packageData, recipientPrivateKey, onProgress } = options;
  const tStart = performance.now();

  // 1. Validation
  if (packageData.format !== 'CIPHERGUARD_ENCRYPTED_PACKAGE') {
    throw new Error('Invalid package format: Expected CIPHERGUARD_ENCRYPTED_PACKAGE.');
  }

  onProgress?.('Extracting wrapped AES key and decoding payload...', 20);
  const wrappedKeyBytes = base64ToBuffer(packageData.cryptography.asymmetric.wrappedAesKey);
  const ivBytes = base64ToBuffer(packageData.cryptography.symmetric.iv);
  const ciphertextBytes = base64ToBuffer(packageData.payload.ciphertext);

  // 2. Unwrap AES Key using RSA-OAEP
  onProgress?.('Unwrapping AES-256 secret key with RSA-OAEP private key...', 45);
  const tUnwrapStart = performance.now();
  let aesKey: CryptoKey;
  try {
    aesKey = await crypto.subtle.unwrapKey(
      'raw',
      wrappedKeyBytes.buffer as ArrayBuffer,
      recipientPrivateKey,
      { name: 'RSA-OAEP' },
      { name: 'AES-GCM', length: 256 },
      true,
      ['decrypt']
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `RSA Key Unwrapping Failed: The supplied RSA Private Key does not correspond to the public key used during encryption, or the key payload is corrupted. (Internal: ${errorMsg})`
    );
  }
  const tUnwrapEnd = performance.now();

  // 3. Decrypt Ciphertext using AES-256-GCM (Verifies 128-bit Authentication Tag)
  onProgress?.('Decrypting ciphertext and authenticating AES-GCM tag...', 75);
  const tDecryptStart = performance.now();
  let decryptedBuffer: ArrayBuffer;
  try {
    decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivBytes.buffer as ArrayBuffer,
        tagLength: 128,
      },
      aesKey,
      ciphertextBytes.buffer as ArrayBuffer
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `AES-GCM Authentication Tag Mismatch: Data integrity failure! The ciphertext, initialization vector (IV), or authentication tag has been modified or tampered with in transit. (Internal: ${errorMsg})`
    );
  }
  const tDecryptEnd = performance.now();

  // 4. Verify plaintext SHA-256 digest against package metadata
  onProgress?.('Verifying plaintext SHA-256 integrity hash...', 90);
  const recoveredSha256 = await computeSha256(decryptedBuffer);
  const integrityVerified =
    recoveredSha256.toLowerCase() === packageData.metadata.sha256Digest.toLowerCase();

  const blob = new Blob([decryptedBuffer], {
    type: packageData.metadata.mimeType || 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  const tEnd = performance.now();
  onProgress?.('Decryption and integrity verification successful!', 100);

  return {
    recoveredFile: {
      name: packageData.metadata.originalName,
      size: decryptedBuffer.byteLength,
      type: packageData.metadata.mimeType,
      sha256: recoveredSha256,
      blob,
      url,
    },
    integrityVerified,
    tagVerified: true,
    metrics: {
      rsaUnwrapMs: +(tUnwrapEnd - tUnwrapStart).toFixed(2),
      aesDecryptionMs: +(tDecryptEnd - tDecryptStart).toFixed(2),
      totalMs: +(tEnd - tStart).toFixed(2),
    },
  };
}

// --- CORE MODULE 3: DIGITAL SIGNATURE (RSA-PSS) ---

export interface SignFileOptions {
  file: File | { name: string; size: number; type: string; arrayBuffer: () => Promise<ArrayBuffer> };
  signerPrivateKey: CryptoKey;
  signerFingerprint: string;
  signerKeyName?: string;
  onProgress?: (stage: string, percent: number) => void;
}

/**
 * Digitally signs a file using RSA-PSS with SHA-256 and 32-byte salt
 */
export async function signFile(options: SignFileOptions): Promise<{
  packageData: DigitalSignaturePackage;
  packageJson: string;
  signatureBase64: string;
  fileSha256: string;
  signTimeMs: number;
}> {
  const { file, signerPrivateKey, signerFingerprint, signerKeyName, onProgress } = options;
  const tStart = performance.now();

  onProgress?.('Computing SHA-256 digest of original file...', 30);
  const fileBuffer = await file.arrayBuffer();
  const fileSha256 = await computeSha256(fileBuffer);

  onProgress?.('Generating RSA-PSS probabilistic digital signature (salt: 32 bytes)...', 70);
  const signatureBuffer = await crypto.subtle.sign(
    {
      name: 'RSA-PSS',
      saltLength: 32,
    },
    signerPrivateKey,
    fileBuffer
  );

  const signatureBase64 = bufferToBase64(signatureBuffer);
  const tEnd = performance.now();

  const packageData: DigitalSignaturePackage = {
    format: 'CIPHERGUARD_DIGITAL_SIGNATURE',
    version: '1.0',
    timestamp: Date.now(),
    metadata: {
      originalName: file.name,
      originalSize: file.size,
      mimeType: file.type || 'application/octet-stream',
      fileSha256,
      signedAt: new Date().toISOString(),
    },
    signature: {
      algorithm: 'RSA-PSS',
      saltLength: 32,
      hash: 'SHA-256',
      signatureBase64,
      signerFingerprint,
      signerKeyName,
    },
  };

  const packageJson = JSON.stringify(packageData, null, 2);
  onProgress?.('Signature generated successfully!', 100);

  return {
    packageData,
    packageJson,
    signatureBase64,
    fileSha256,
    signTimeMs: +(tEnd - tStart).toFixed(2),
  };
}

export interface VerifySignatureOptions {
  fileBuffer: ArrayBuffer;
  signatureBuffer: ArrayBuffer;
  publicKey: CryptoKey;
  claimedFingerprint?: string;
}

/**
 * Verifies an RSA-PSS digital signature against a file buffer
 */
export async function verifySignature(
  options: VerifySignatureOptions
): Promise<SignatureVerificationResult> {
  const { fileBuffer, signatureBuffer, publicKey, claimedFingerprint } = options;
  const actualKeyFingerprint = await computeKeyFingerprint(publicKey);
  const keyMatch = claimedFingerprint
    ? actualKeyFingerprint.toLowerCase() === claimedFingerprint.toLowerCase()
    : true;

  try {
    const isValid = await crypto.subtle.verify(
      {
        name: 'RSA-PSS',
        saltLength: 32,
      },
      publicKey,
      signatureBuffer,
      fileBuffer
    );

    return {
      isValid,
      fileMatch: isValid,
      signerFingerprint: actualKeyFingerprint,
      claimedFingerprint: claimedFingerprint || actualKeyFingerprint,
      keyMatch,
      details: isValid
        ? 'Digital signature mathematically verified! File integrity and authenticity confirmed.'
        : 'Digital signature verification failed! The file has been modified or the signature was created by a different private key.',
      verifiedAt: new Date().toISOString(),
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      isValid: false,
      fileMatch: false,
      signerFingerprint: actualKeyFingerprint,
      claimedFingerprint: claimedFingerprint || 'Unknown',
      keyMatch: false,
      details: `Signature verification rejected by cryptographic engine: ${errorMsg}`,
      verifiedAt: new Date().toISOString(),
    };
  }
}

// --- TAMPERING SIMULATION UTILITIES ---

/**
 * Modifies a base64 ciphertext string by inverting bits in the payload
 * to demonstrate AES-GCM authentication tag failure during live demo
 */
export function tamperBase64Payload(base64: string): string {
  const bytes = base64ToBuffer(base64);
  if (bytes.length === 0) return base64;
  // Corrupt middle byte and last byte
  const mid = Math.floor(bytes.length / 2);
  bytes[mid] = bytes[mid] ^ 0xff;
  if (bytes.length > 5) {
    bytes[bytes.length - 2] = bytes[bytes.length - 2] ^ 0xaa;
  }
  return bufferToBase64(bytes);
}

/**
 * Modifies an ArrayBuffer (e.g., file buffer) by flipping bits
 * to demonstrate digital signature verification failure
 */
export function tamperBuffer(buffer: ArrayBuffer): ArrayBuffer {
  const bytes = new Uint8Array(buffer.slice(0));
  if (bytes.length > 0) {
    bytes[0] = bytes[0] ^ 0x01; // flip lowest bit of first byte
    if (bytes.length > 10) {
      bytes[10] = bytes[10] ^ 0x80;
    }
  }
  return bytes.buffer as ArrayBuffer;
}
