/**
 * CIPHERGUARD Cryptographic Verification Suite
 * Tests all 10 Mandatory Cryptographic Requirements against Native Web Crypto API
 */

import { webcrypto } from 'node:crypto';

// Polyfill global crypto for Node environment
if (!globalThis.crypto) {
  globalThis.crypto = webcrypto;
}

// Convert functions directly
function bufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(base64) {
  const binary = atob(base64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bufferToHex(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function computeSha256(data) {
  let buffer;
  if (typeof data === 'string') {
    buffer = new TextEncoder().encode(data).buffer;
  } else if (data instanceof Uint8Array) {
    buffer = data.buffer;
  } else {
    buffer = data;
  }
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return bufferToHex(hashBuffer);
}

async function runTests() {
  console.log('====================================================');
  console.log('   CIPHERGUARD CRYPTOGRAPHIC VERIFICATION SUITE     ');
  console.log('====================================================\n');

  let passedTests = 0;
  const totalTests = 8;

  // 1. KEY GENERATION
  console.log('--- TEST 1: RSA-OAEP & RSA-PSS Key Generation ---');
  const recipientKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['wrapKey', 'unwrapKey', 'encrypt', 'decrypt']
  );

  const signerKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-PSS',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );

  const attackerKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['wrapKey', 'unwrapKey', 'encrypt', 'decrypt']
  );
  console.log('✓ Generated legitimate recipient RSA-OAEP key pair');
  console.log('✓ Generated sender RSA-PSS signing key pair');
  console.log('✓ Generated attacker rogue RSA-OAEP key pair');
  passedTests++;

  // 2. HYBRID ENCRYPTION (AES-256-GCM + RSA-OAEP)
  console.log('\n--- TEST 2: Hybrid File Encryption (AES-256-GCM + RSA-OAEP) ---');
  const plaintext = new TextEncoder().encode('CONFIDENTIAL ACADEMIC CYBERSECURITY THESIS DATA 2026');
  const originalSha256 = await computeSha256(plaintext);
  console.log(`Original Plaintext SHA-256: ${originalSha256}`);

  // Generate AES-256 key
  const aesKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  // Generate 96-bit IV
  const iv = crypto.getRandomValues(new Uint8Array(12));

  // Encrypt with AES-GCM
  const ciphertextWithTag = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv, tagLength: 128 },
    aesKey,
    plaintext
  );

  // Wrap AES key with Recipient RSA-OAEP public key
  const wrappedAesKey = await crypto.subtle.wrapKey(
    'raw',
    aesKey,
    recipientKeyPair.publicKey,
    { name: 'RSA-OAEP' }
  );

  console.log(`✓ Plaintext encrypted with AES-256-GCM (${ciphertextWithTag.byteLength} bytes)`);
  console.log(`✓ 256-bit AES key wrapped with RSA-OAEP (${wrappedAesKey.byteLength} bytes)`);
  console.log(`✓ 96-bit IV: ${bufferToHex(iv)}`);
  passedTests++;

  // 3. HYBRID DECRYPTION WITH CORRECT KEY
  console.log('\n--- TEST 3: Hybrid Decryption with Legitimate RSA Private Key ---');
  const unwrappedAesKey = await crypto.subtle.unwrapKey(
    'raw',
    wrappedAesKey,
    recipientKeyPair.privateKey,
    { name: 'RSA-OAEP' },
    { name: 'AES-GCM', length: 256 },
    true,
    ['decrypt']
  );

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv, tagLength: 128 },
    unwrappedAesKey,
    ciphertextWithTag
  );

  const recoveredSha256 = await computeSha256(decryptedBuffer);
  const recoveredText = new TextDecoder().decode(decryptedBuffer);
  if (recoveredSha256 === originalSha256) {
    console.log(`✓ Decrypted file SHA-256 exact match: ${recoveredSha256}`);
    console.log(`✓ Recovered plaintext: "${recoveredText}"`);
    passedTests++;
  } else {
    throw new Error('Decryption SHA-256 mismatch!');
  }

  // 4. DECRYPTION WITH WRONG (ATTACKER) PRIVATE KEY
  console.log('\n--- TEST 4: Decryption Attempt with Wrong RSA Private Key ---');
  let wrongKeyFailed = false;
  try {
    await crypto.subtle.unwrapKey(
      'raw',
      wrappedAesKey,
      attackerKeyPair.privateKey,
      { name: 'RSA-OAEP' },
      { name: 'AES-GCM', length: 256 },
      true,
      ['decrypt']
    );
  } catch (err) {
    wrongKeyFailed = true;
    console.log(`✓ Expected Rejection: RSA-OAEP unwrap rejected attacker private key! (${err.message})`);
    passedTests++;
  }
  if (!wrongKeyFailed) throw new Error('Security Breach: Wrong RSA key unwrapped secret AES key!');

  // 5. CIPHERTEXT TAMPERING DETECTION (AES-GCM TAG MISMATCH)
  console.log('\n--- TEST 5: Ciphertext Modification / Tamper Detection ---');
  const tamperedCiphertext = new Uint8Array(ciphertextWithTag.slice(0));
  // Flip lowest bit of first byte
  tamperedCiphertext[0] ^= 0x01;

  let tamperFailed = false;
  try {
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv, tagLength: 128 },
      unwrappedAesKey,
      tamperedCiphertext
    );
  } catch (err) {
    tamperFailed = true;
    console.log(`✓ Expected Rejection: AES-GCM GHASH tag verification failed on 1-bit altered ciphertext! (${err.message})`);
    passedTests++;
  }
  if (!tamperFailed) throw new Error('Security Breach: Tampered ciphertext was decrypted without tag error!');

  // 6. DIGITAL SIGNATURE GENERATION (RSA-PSS)
  console.log('\n--- TEST 6: Digital Signature Creation (RSA-PSS) ---');
  const signatureBuffer = await crypto.subtle.sign(
    { name: 'RSA-PSS', saltLength: 32 },
    signerKeyPair.privateKey,
    plaintext
  );
  console.log(`✓ RSA-PSS signature generated (${signatureBuffer.byteLength} bytes) with 32-byte salt`);
  passedTests++;

  // 7. DIGITAL SIGNATURE VERIFICATION (PRISTINE FILE)
  console.log('\n--- TEST 7: Signature Verification on Pristine File ---');
  const isSignatureValid = await crypto.subtle.verify(
    { name: 'RSA-PSS', saltLength: 32 },
    signerKeyPair.publicKey,
    signatureBuffer,
    plaintext
  );
  if (isSignatureValid === true) {
    console.log('✓ Signature verified: Authenticity and file integrity mathematically confirmed.');
    passedTests++;
  } else {
    throw new Error('Signature verification returned false on authentic file!');
  }

  // 8. SIGNATURE VERIFICATION ON TAMPERED FILE
  console.log('\n--- TEST 8: Signature Verification on Tampered File ---');
  const tamperedFile = new Uint8Array(plaintext.slice(0));
  tamperedFile[tamperedFile.length - 1] ^= 0xff; // Modify last byte

  const isTamperedValid = await crypto.subtle.verify(
    { name: 'RSA-PSS', saltLength: 32 },
    signerKeyPair.publicKey,
    signatureBuffer,
    tamperedFile
  );
  if (isTamperedValid === false) {
    console.log('✓ Tampered file signature verification returned false! Modification detected.');
    passedTests++;
  } else {
    throw new Error('Security Breach: Modified file passed digital signature verification!');
  }

  console.log('\n====================================================');
  console.log(`   ALL ${passedTests}/${totalTests} CRYPTOGRAPHIC TESTS PASSED SUCCESSFULLY! `);
  console.log('====================================================');
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
