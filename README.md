# CIPHERGUARD
### Hybrid Encryption & Secure File Transfer Platform
> *"Encrypt Anything. Share Securely. Verify Everything."*

---

## 🛡️ Academic Project Overview

**CIPHERGUARD** is a commercial-grade, fully functional web cybersecurity application engineered for the integrated practical examination:
- **Practical 3:** Implementation of Symmetric Key Cryptography (**AES-256-GCM** with 96-bit IV and 128-bit GHASH authentication tag).
- **Practical 4:** Implementation of Public Key Cryptography (**RSA-OAEP** with SHA-256 for key protection & **RSA-PSS** with SHA-256 for digital signatures).

The platform performs **100% genuine cryptographic operations** using the browser's native **W3C Web Cryptography API (`window.crypto.subtle`)**. All operations occur strictly on the client device inside secure memory—zero plaintext, private keys, or decrypted documents are ever transmitted over external networks.

---

## 🚀 Key Features

### 1. Hybrid File Encryption (`.cgenc`)
- **AES-256-GCM:** Generates an ephemeral cryptographically secure 256-bit symmetric key and a fresh 96-bit Initialization Vector (IV) for every file.
- **RSA-OAEP Key Protection:** Wraps (encrypts) the ephemeral AES key using the recipient's 2048/3072-bit RSA public key with Optimal Asymmetric Encryption Padding (OAEP) and SHA-256.
- **Authenticated Envelope:** Bundles the ciphertext, 128-bit authentication tag, 96-bit IV, wrapped AES key, and file metadata into a standard `.cgenc` package.

### 2. Authenticated File Decryption
- **RSA-OAEP Key Unwrapping:** Unwraps the ephemeral AES key using the recipient's private key.
- **Authenticated Decryption:** Decrypts the ciphertext using AES-256-GCM and verifies the 128-bit GHASH authentication tag.
- **Tamper Resistance:** If even a single bit of ciphertext or IV is altered, the Web Crypto engine immediately aborts and halts decryption, discharging zero corrupted bytes.

### 3. RSA Key Management Vault
- **Dual-Purpose Key Isolation:** Generates dedicated **RSA-OAEP** keys for encryption and **RSA-PSS** keys for signing (strictly adhering to cryptographic hygiene to prevent chosen-ciphertext oracle attacks).
- **Standardized Export / Import:** Export public keys as SPKI PEM or JWK; export private keys as PKCS#8 PEM or JWK with security warnings.
- **Local Persistence:** Keys are stored safely in local browser storage and rehydrated upon reload.

### 4. Digital Signature Module (RSA-PSS)
- **Probabilistic Signature Scheme (PSS):** Signs files with SHA-256 and a 32-byte cryptographically random salt (`crypto.subtle.sign`).
- **Signature Verification:** Verifies authenticity and non-repudiation against the signer's public key (`crypto.subtle.verify`).
- **Live Forgery Testing:** Interactive sandbox demonstrating that modifying even a single byte of a signed file causes verification to fail.

### 5. Interactive Cryptography Learning Center
- Detailed interactive educational modules on Symmetric Ciphers (AES), Asymmetric Ciphers (RSA), the CIA Triad, and an extensive AES vs. RSA comparison matrix.
- Visual demonstration of the mathematical limitation of pure RSA ($c \equiv m^e \pmod n$) showing why hybrid encryption is universally required for files larger than ~190 bytes.

### 6. Security Analysis & Threat Lab
- Interactive adversary attack simulations:
  1. Man-in-the-Middle Package Interception.
  2. 1-Bit Ciphertext Tampering.
  3. Decryption with Wrong RSA Private Key.
  4. Digital Signature Forgery / Content Modification.

### 7. Stage Presentation / Demo Mode
- A 7-step guided presentation mode designed for college auditoriums and projector screens with large typography and live execution buttons.

---

## 🔬 Cryptographic Specification

| Cryptographic Primitive | Implementation Standard | Parameters |
| :--- | :--- | :--- |
| **Symmetric Bulk Cipher** | AES-GCM (Galois/Counter Mode) | 256-bit Key, 96-bit IV, 128-bit Tag |
| **Key Wrapping / KEM** | RSA-OAEP | 2048 / 3072-bit Modulus, SHA-256, MGF1 |
| **Digital Signatures** | RSA-PSS | 2048 / 3072-bit Modulus, SHA-256, 32-byte Salt |
| **Message Digest** | SHA-256 | 256-bit Output Hash |
| **Key Export Formats** | SPKI (Public), PKCS#8 (Private) | PEM & JWK (RFC 7517) |
| **API Architecture** | W3C Web Cryptography API | Native `window.crypto.subtle` |

---

## 🛠️ Technology Stack

- **Frontend Framework:** React 19 + TypeScript
- **Build System:** Vite 8
- **Styling:** Tailwind CSS (Dark Midnight Navy `#080D18`, Electric Cyan `#00D9FF`, Violet `#8875FF`)
- **Icons:** Lucide React
- **Celebration Effects:** Canvas Confetti
- **Cryptographic Engine:** Browser Native Web Crypto API (SubtleCrypto)

---

## 💻 Running the Application Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```

### 3. Build for Production
```bash
npm run build
```

### 4. Run the Automated Cryptographic Verification Suite
```bash
node tests/verify-crypto.mjs
```

---

## 🎓 Academic Credentials

This project fulfills the integrated cybersecurity curriculum requirements for:
- **Course:** Information & Network Security / Applied Cryptography Lab
- **Practical 3:** Implementation of Symmetric Key Cryptography (AES)
- **Practical 4:** Implementation of Public Key Cryptography (RSA)
