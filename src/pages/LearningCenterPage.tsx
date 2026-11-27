import React, { useState } from 'react';
import { 
  GraduationCap, 
  Key, 
  Lock, 
  ShieldCheck, 
  Layers, 
  Scale, 
  ShieldAlert, 
  Sparkles
} from 'lucide-react';

export const LearningCenterPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'concepts' | 'symmetric' | 'asymmetric' | 'comparison' | 'hybrid' | 'ciatriad'>('concepts');

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-700 uppercase tracking-wider mb-1 font-bold">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Interactive Cryptography Education</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            CRYPTOGRAPHY LEARNING CENTER
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Visual explanations and mathematical foundations of Symmetric, Asymmetric, and Hybrid Cryptography
          </p>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'concepts', label: '1. What is Cryptography?', icon: Sparkles },
          { id: 'symmetric', label: '2. Symmetric (AES)', icon: Lock },
          { id: 'asymmetric', label: '3. Asymmetric (RSA)', icon: Key },
          { id: 'comparison', label: '4. AES vs RSA Matrix', icon: Scale },
          { id: 'hybrid', label: '5. Hybrid Architecture', icon: Layers },
          { id: 'ciatriad', label: '6. The CIA Triad', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold whitespace-nowrap flex items-center gap-2 border transition-all ${
                isActive
                  ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                  : 'bg-white border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: WHAT IS CRYPTOGRAPHY */}
      {activeTab === 'concepts' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
            <div className="max-w-3xl space-y-3">
              <h3 className="text-xl font-bold font-mono text-slate-900">
                The Science of Secure Communication
              </h3>
              <p className="text-xs md:text-sm text-slate-700 leading-relaxed font-sans">
                Cryptography (from Greek <em>kryptos</em> = "hidden", and <em>graphein</em> = "to write") is the practice and study of techniques for secure communication in the presence of adversarial third parties.
              </p>
            </div>

            {/* Interactive Concept Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono text-blue-700 uppercase font-bold">Input</span>
                <h4 className="text-sm font-bold text-slate-900 font-mono">Plaintext ($P$)</h4>
                <p className="text-xs text-slate-600 font-sans">
                  The original unencrypted message or file stream (e.g. human-readable text, PDF, image).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono text-purple-700 uppercase font-bold">Output</span>
                <h4 className="text-sm font-bold text-slate-900 font-mono">Ciphertext ($C$)</h4>
                <p className="text-xs text-slate-600 font-sans">
                  The enciphered, unreadable pseudorandom data produced by an encryption algorithm using a key.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono text-emerald-700 uppercase font-bold">Transformation</span>
                <h4 className="text-sm font-bold text-slate-900 font-mono">Cipher ($E_k$ & $D_k$)</h4>
                <p className="text-xs text-slate-600 font-sans">
                  The mathematical formula that turns plaintext into ciphertext and vice versa.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono text-amber-700 uppercase font-bold">Security Engine</span>
                <h4 className="text-sm font-bold text-slate-900 font-mono">Secret Key ($K$)</h4>
                <p className="text-xs text-slate-600 font-sans">
                  A string of random bits that controls the operation of the cipher. Without it, decryption is computationally infeasible.
                </p>
              </div>
            </div>

            {/* Kerckhoffs's Principle */}
            <div className="p-5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-950 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-mono font-bold text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>KERCKHOFFS'S PRINCIPLE (THE GOLDEN RULE OF MODERN CRYPTOGRAPHY)</span>
              </div>
              <p className="font-sans leading-relaxed text-slate-800">
                <em>"A cryptosystem should be secure even if everything about the system, except the key, is public knowledge."</em>
              </p>
              <p className="text-[11px] text-blue-800 font-mono font-medium">
                CIPHERGUARD adheres 100% to this principle by using publicly audited standards (AES-GCM, RSA-OAEP, RSA-PSS) rather than obscure proprietary algorithms.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: SYMMETRIC (AES) */}
      {activeTab === 'symmetric' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-mono text-slate-900">
                  Symmetric Key Cryptography: Advanced Encryption Standard (AES)
                </h3>
                <p className="text-xs text-slate-600">
                  Practical 3: Single Shared Secret Key for Bulk Data Protection
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  In symmetric cryptography, the <strong>exact same secret key</strong> is used for both encrypting the original file and decrypting the ciphertext.
                </p>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-mono">
                  <span className="text-blue-800 font-bold block">How AES-GCM Works:</span>
                  <ul className="space-y-1.5 text-slate-700 text-[11px]">
                    <li>• <strong>Key Size:</strong> 256 bits (32 bytes) providing $2^{256}$ keyspace (immune to brute force).</li>
                    <li>• <strong>IV (Initialization Vector):</strong> 96 bits of fresh entropy generated per file to ensure identical files produce completely different ciphertexts.</li>
                    <li>• <strong>Galois Counter Mode (GCM):</strong> Turns block cipher into a stream cipher and appends a 128-bit GHASH authentication tag for integrity verification.</li>
                  </ul>
                </div>
              </div>

              {/* The Key Distribution Problem */}
              <div className="p-5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-mono text-xs font-bold">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>THE CRITICAL KEY DISTRIBUTION PROBLEM</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  While AES is blindingly fast, it suffers from a fundamental logistical barrier:
                </p>
                <div className="p-3 rounded-lg bg-white border border-amber-200 font-mono text-xs text-amber-950">
                  "If Alice and Bob must first share a secret key before communicating securely, how do they transmit the key over an insecure channel without Eve intercepting it?"
                </div>
                <p className="text-[11px] text-slate-600 font-sans">
                  This exact challenge led to the revolutionary discovery of Public Key Cryptography (RSA).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: ASYMMETRIC (RSA) */}
      {activeTab === 'asymmetric' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-mono text-slate-900">
                  Asymmetric Key Cryptography: RSA (Rivest–Shamir–Adleman)
                </h3>
                <p className="text-xs text-slate-600">
                  Practical 4: Public/Private Key Pairs & Trapdoor One-Way Functions
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  Asymmetric cryptography decouples the encryption key from the decryption key:
                </p>
                <div className="space-y-2 text-xs font-mono">
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                    <strong className="block text-blue-950 font-bold">Public Key ($e, n$):</strong>
                    Published openly to the entire world. Anyone can use it to encrypt a message destined for you or verify your digital signature.
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900">
                    <strong className="block text-purple-950 font-bold">Private Key ($d, n$):</strong>
                    Kept strictly secret on your local device. Only you can use it to unwrap the ciphertext or create authentic digital signatures.
                  </div>
                </div>
              </div>

              {/* Mathematical Foundation */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 font-mono text-xs">
                <span className="text-purple-800 font-bold block">MATHEMATICAL FOUNDATION:</span>
                <p className="text-slate-700 font-sans text-xs">
                  RSA relies on the prime factorization problem. Multiplying two large prime numbers $p$ and $q$ ($n = p \times q$) is computationally trivial, but factoring $n$ back into $p$ and $q$ would take classical supercomputers millions of years.
                </p>
                <div className="p-3 rounded bg-white border border-slate-200 text-slate-800 space-y-1 text-[11px] font-semibold">
                  <div>Encryption: $c \equiv m^e \pmod n$</div>
                  <div>Decryption: $m \equiv c^d \pmod n$</div>
                  <div>Signature: $s \equiv m^d \pmod n$</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: AES VS RSA COMPARISON */}
      {activeTab === 'comparison' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold font-mono text-slate-900">
              Symmetric (AES) vs Asymmetric (RSA) Comparison Matrix
            </h3>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3.5 px-4 font-bold">Evaluation Parameter</th>
                    <th className="py-3.5 px-4 font-bold text-blue-800">AES (Symmetric)</th>
                    <th className="py-3.5 px-4 font-bold text-purple-800">RSA (Asymmetric)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Key Type</td>
                    <td className="py-3 px-4 text-blue-700 font-semibold">Single shared secret key</td>
                    <td className="py-3 px-4 text-purple-700 font-semibold">Public & Private key pair</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Speed & Performance</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">Extremely fast (Hardware Gbps)</td>
                    <td className="py-3 px-4 text-amber-700 font-semibold">Comparatively slow (~1000x slower)</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Standard Key Length</td>
                    <td className="py-3 px-4">256 bits</td>
                    <td className="py-3 px-4">2048 or 3072 bits</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Data Size Limit</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">Practically unlimited (Gigabytes)</td>
                    <td className="py-3 px-4 text-red-700 font-bold">Strictly bounded (&lt; 190 bytes)</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Key Distribution</td>
                    <td className="py-3 px-4 text-red-700 font-semibold">Difficult (Pre-shared channel required)</td>
                    <td className="py-3 px-4 text-emerald-700 font-bold">Effortless (Public key can be public)</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Digital Signatures</td>
                    <td className="py-3 px-4 text-slate-500">Not supported directly (MAC only)</td>
                    <td className="py-3 px-4 text-purple-700 font-bold">Native (RSA-PSS with SHA-256)</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Primary Role in CIPHERGUARD</td>
                    <td className="py-3 px-4 text-blue-700 font-bold">Bulk file encryption</td>
                    <td className="py-3 px-4 text-purple-700 font-bold">Key wrapping & Signing</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: HYBRID ENCRYPTION */}
      {activeTab === 'hybrid' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-mono text-slate-900">
                  The Power of Hybrid Encryption
                </h3>
                <p className="text-xs text-slate-600">
                  Combining the Speed of AES with the Key Exchange Power of RSA
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed font-sans">
              Neither AES nor RSA is sufficient alone for modern secure file transfer. Hybrid encryption harmonizes both into a unified system used universally across the internet (TLS, HTTPS, PGP, Signal):
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-blue-200 space-y-2">
                <span className="text-blue-800 font-bold">PHASE 1: BULK FILE ENCRYPTION</span>
                <p className="text-slate-700 font-sans text-xs">
                  Generate a temporary 256-bit AES key. Encrypt the entire file with AES-256-GCM.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-purple-200 space-y-2">
                <span className="text-purple-800 font-bold">PHASE 2: KEY WRAPPING</span>
                <p className="text-slate-700 font-sans text-xs">
                  Encrypt the 32-byte AES key using the recipient's RSA-OAEP public key.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-emerald-200 space-y-2">
                <span className="text-emerald-800 font-bold">PHASE 3: SECURE ENVELOPE</span>
                <p className="text-slate-700 font-sans text-xs">
                  Transmit both together inside a .cgenc package. Only the recipient's private key can open it.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: THE CIA TRIAD */}
      {activeTab === 'ciatriad' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold font-mono text-slate-900">
              The CIA Triad & CIPHERGUARD's Architecture
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* C: Confidentiality */}
              <div className="p-5 rounded-xl bg-slate-50 border border-blue-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-mono font-bold text-base">
                  C
                </div>
                <h4 className="text-sm font-bold font-mono text-slate-900">CONFIDENTIALITY</h4>
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  Ensures sensitive data is shielded from unauthorized observation or interception.
                </p>
                <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-blue-800 font-medium">
                  <strong>CIPHERGUARD Implementation:</strong> AES-256-GCM authenticated cipher + RSA-OAEP key wrapping.
                </div>
              </div>

              {/* I: Integrity */}
              <div className="p-5 rounded-xl bg-slate-50 border border-purple-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-mono font-bold text-base">
                  I
                </div>
                <h4 className="text-sm font-bold font-mono text-slate-900">INTEGRITY</h4>
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  Guarantees that data cannot be modified, deleted, or inserted in transit without immediate mathematical detection.
                </p>
                <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-purple-800 font-medium">
                  <strong>CIPHERGUARD Implementation:</strong> 128-bit GHASH authentication tag + SHA-256 hashing + RSA-PSS digital signatures.
                </div>
              </div>

              {/* A: Availability */}
              <div className="p-5 rounded-xl bg-slate-50 border border-emerald-200 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-mono font-bold text-base">
                  A
                </div>
                <h4 className="text-sm font-bold font-mono text-slate-900">AVAILABILITY</h4>
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  Ensures cryptographic services and recovered files remain accessible to authorized users when needed without single points of failure.
                </p>
                <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-emerald-800 font-medium">
                  <strong>CIPHERGUARD Implementation:</strong> 100% Client-side Web Crypto API (works completely offline, independent of external cloud servers).
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
