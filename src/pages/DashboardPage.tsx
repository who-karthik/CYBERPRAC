import React from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Unlock, 
  Cpu, 
  KeyRound, 
  FileSignature, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  Layers,
  Sparkles,
  Zap,
  Play
} from 'lucide-react';
import { ArchitectureVisualizer } from '../components/dashboard/ArchitectureVisualizer';
import { useCrypto } from '../context/CryptoContext';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { keys, setIsDemoMode, setDemoStep } = useCrypto();

  const handleStartDemo = () => {
    setDemoStep(1);
    setIsDemoMode(true);
  };

  const encKeysCount = keys.filter((k) => k.purpose === 'encryption').length;
  const signKeysCount = keys.filter((k) => k.purpose === 'signing').length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Hero Section - Clean Enterprise White & Navy Blue */}
      <div className="relative bg-white rounded-3xl border border-slate-200 p-8 md:p-10 shadow-sm clean-grid overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>ACADEMIC CYBERSECURITY INTEGRATED PROJECT · PRACTICALS 3 & 4</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-slate-900 font-sans leading-tight">
            Your Files. Your Keys. <br />
            <span className="text-gradient-blue">Your Security.</span>
          </h1>

          <p className="text-slate-700 text-sm md:text-base leading-relaxed max-w-2xl font-sans">
            Advanced hybrid encryption combining high-performance <strong className="text-slate-900">AES-256-GCM</strong> authenticated symmetric encryption with <strong className="text-slate-900">RSA-OAEP</strong> asymmetric public-key key wrapping and <strong className="text-slate-900">RSA-PSS</strong> digital signatures. 100% computed inside your browser's Web Crypto engine.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('encrypt')}
              className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-2 transition-all shadow-sm active:scale-95"
            >
              <Lock className="w-4 h-4 text-blue-400" />
              <span>Encrypt A File</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => onNavigate('decrypt')}
              className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-2 transition-all active:scale-95 shadow-xs"
            >
              <Unlock className="w-4 h-4 text-purple-600" />
              <span>Decrypt A File</span>
            </button>

            <button
              onClick={handleStartDemo}
              className="px-4 py-3 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-2 transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-blue-700 text-blue-700" />
              <span>Launch College Presentation</span>
            </button>
          </div>
        </div>
      </div>

      {/* Two Prominent Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* ENCRYPT CARD */}
        <div 
          onClick={() => onNavigate('encrypt')}
          className="white-panel white-panel-hover rounded-2xl p-6 cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
              <Lock className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold uppercase">
              Practical 3 + 4
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 font-mono tracking-wide group-hover:text-blue-600 transition-colors">
            ENCRYPT A FILE
          </h3>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed font-sans">
            Protect documents, media, and archives using hardware-accelerated AES-256-GCM authenticated symmetric encryption, protected by the recipient's RSA public key.
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono font-bold text-blue-600">
            <span>Generate secure .cgenc package</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* DECRYPT CARD */}
        <div 
          onClick={() => onNavigate('decrypt')}
          className="white-panel white-panel-hover rounded-2xl p-6 cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 group-hover:scale-105 transition-transform">
              <Unlock className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-bold uppercase">
              Authentication Tag
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 font-mono tracking-wide group-hover:text-purple-600 transition-colors">
            DECRYPT A FILE
          </h3>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed font-sans">
            Recover original files using your RSA private key to unwrap the AES-256 key. Verifies the 128-bit authentication tag to ensure zero data tampering.
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono font-bold text-purple-600">
            <span>Verify & restore plaintext file</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Dashboard Cryptographic Spec Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="white-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Encryption Algorithm</span>
            <Lock className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="text-sm font-bold font-mono text-slate-900">AES-256-GCM</div>
          <p className="text-[11px] text-slate-600">96-bit IV · 128-bit GHASH Tag · Authenticated Stream</p>
        </div>

        <div className="white-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Key Protection</span>
            <KeyRound className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="text-sm font-bold font-mono text-slate-900">RSA-OAEP</div>
          <p className="text-[11px] text-slate-600">2048/3072-bit Modulus · SHA-256 MGF1 Padding</p>
        </div>

        <div className="white-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Digital Signature</span>
            <FileSignature className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-sm font-bold font-mono text-slate-900">RSA-PSS</div>
          <p className="text-[11px] text-slate-600">32-byte Random Salt · SHA-256 Digest Verification</p>
        </div>

        <div className="white-panel rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Processing Sandbox</span>
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div className="text-sm font-bold font-mono text-slate-900">Local Browser</div>
          <p className="text-[11px] text-slate-600">Web Crypto API · Zero Network Leakage</p>
        </div>

        <div className="white-panel rounded-xl p-4 space-y-2 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Architecture</span>
            <Layers className="w-3.5 h-3.5 text-blue-700" />
          </div>
          <div className="text-sm font-bold font-mono text-slate-900">Hybrid Encryption</div>
          <p className="text-[11px] text-slate-600">AES Speed + RSA Key Distribution Safety</p>
        </div>
      </div>

      {/* Interactive Cryptographic Pipeline Architecture Visualization */}
      <ArchitectureVisualizer />

      {/* "Why Hybrid Encryption?" Deep Educational Breakdown */}
      <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-mono text-slate-900 tracking-tight">
              WHY HYBRID ENCRYPTION?
            </h3>
            <p className="text-xs text-slate-600">
              Understanding the mathematical necessity of pairing Symmetric (AES) and Asymmetric (RSA) Cryptography
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Column 1: The Problem with Pure RSA on Files */}
          <div className="p-5 rounded-xl bg-red-50/60 border border-red-200 space-y-3">
            <div className="flex items-center gap-2 text-red-800 font-mono text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>THE FUNDAMENTAL LIMITATION OF PURE RSA</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-sans">
              RSA cannot directly encrypt large files. Due to the mathematics of modular arithmetic ($c \equiv m^e \pmod n$), the plaintext message $m$ must be strictly smaller than the modulus $n$.
            </p>
            <div className="p-3 rounded-lg bg-white border border-red-200 font-mono text-[11px] text-slate-700 space-y-1.5">
              <div className="flex justify-between">
                <span>2048-bit RSA Modulus:</span>
                <span className="text-slate-900 font-bold">256 bytes total</span>
              </div>
              <div className="flex justify-between text-red-700 font-semibold">
                <span>OAEP Padding Overhead:</span>
                <span>-66 bytes</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1 text-red-900 font-bold">
                <span>Maximum Direct Payload:</span>
                <span>Only 190 Bytes!</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-600">
              Encrypting a 50 MB video or a 5 MB PDF with pure RSA would require thousands of exponentiations, taking minutes or hours and inflating ciphertext size drastically.
            </p>
          </div>

          {/* Column 2: The Hybrid Solution */}
          <div className="p-5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 font-mono text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>THE ELEGANT HYBRID SOLUTION (CIPHERGUARD)</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-sans">
              By combining AES and RSA, CIPHERGUARD achieves the theoretical optimum in both performance and security:
            </p>
            <ul className="space-y-2 text-xs text-slate-700">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">AES-256-GCM</strong> handles bulk file data in microseconds using native hardware acceleration (AES-NI).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">RSA-OAEP</strong> encrypts <em>only the 32-byte AES key</em>, completely solving the symmetric key distribution problem without any performance penalty!
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">Zero Pre-Shared Secret:</strong> Sender and recipient never need to exchange secret passwords in advance.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Live Key Vault Quick Summary */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-slate-900 font-bold">Cryptographic Key Vault Active</span>
              <p className="text-slate-600 text-[11px] mt-0.5">
                {encKeysCount} RSA-OAEP Encryption Key(s) · {signKeysCount} RSA-PSS Signing Key(s) loaded
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('keys')}
            className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 flex items-center gap-1.5 transition-colors font-medium shadow-xs"
          >
            <span>Manage Keys</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
