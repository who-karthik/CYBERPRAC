import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Lock, 
  Key, 
  ShieldCheck, 
  Download, 
  Trash2, 
  CheckCircle2, 
  RefreshCw, 
  Cpu, 
  Info,
  Clock,
  ArrowRight,
  Fingerprint
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCrypto } from '../context/CryptoContext';
import { encryptFileHybrid } from '../services/cryptoService';
import { formatBytes, downloadBlob } from '../utils/formatters';
import type { EncryptionResult } from '../types/crypto';

interface EncryptionPageProps {
  onNavigate: (tab: string) => void;
}

export const EncryptionPage: React.FC<EncryptionPageProps> = ({ onNavigate }) => {
  const { 
    keys, 
    activeRecipientKey, 
    activeRecipientKeyId, 
    setActiveRecipientKeyId,
    setLastEncryptedPackage,
    addToast
  } = useCrypto();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [encryptionResult, setEncryptionResult] = useState<EncryptionResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const encryptionKeys = keys.filter((k) => k.purpose === 'encryption');

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
      setEncryptionResult(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      setEncryptionResult(null);
    }
  };

  const handleEncrypt = async () => {
    if (!selectedFile) {
      addToast('Please select a file to encrypt', 'warning');
      return;
    }
    if (!activeRecipientKey) {
      addToast('Please select or generate an RSA-OAEP recipient key first', 'warning');
      return;
    }

    try {
      setIsEncrypting(true);
      setProgressStage('Initializing cryptographic context...');
      setProgressPercent(10);

      const result = await encryptFileHybrid({
        file: selectedFile,
        recipientPublicKey: activeRecipientKey.publicKey,
        recipientKeyFingerprint: activeRecipientKey.fingerprint,
        recipientKeyName: activeRecipientKey.name,
        onProgress: (stage, percent) => {
          setProgressStage(stage);
          setProgressPercent(percent);
        },
      });

      setEncryptionResult(result);
      setLastEncryptedPackage(result.packageJson);

      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#2563EB', '#0F172A', '#10B981'],
        });
      } catch (err) {
        console.log('Confetti trigger skipped', err);
      }

      addToast(`Encrypted ${selectedFile.name} successfully!`, 'success', 'Hybrid Encryption Complete');
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      addToast(errorMsg, 'error', 'Encryption Failed');
      console.error(err);
    } finally {
      setIsEncrypting(false);
    }
  };

  const handleDownloadPackage = () => {
    if (!encryptionResult) return;
    const filename = `${encryptionResult.originalFile.name}.cgenc`;
    downloadBlob(encryptionResult.packageJson, filename, 'application/json');
    addToast(`Downloaded ${filename}`, 'info');
  };

  const handleTestInDecrypt = () => {
    if (!encryptionResult) return;
    setLastEncryptedPackage(encryptionResult.packageJson);
    onNavigate('decrypt');
  };

  const resetAll = () => {
    setSelectedFile(null);
    setEncryptionResult(null);
    setProgressPercent(0);
    setProgressStage('');
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-700 uppercase tracking-wider mb-1 font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>Practical 3 & 4 · Hybrid Encryption Core</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            SECURE FILE ENCRYPTION
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Hardware-accelerated AES-256-GCM symmetric file encryption wrapped by RSA-OAEP public-key protection
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('keys')}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Key className="w-3.5 h-3.5 text-blue-600" />
            <span>Key Vault ({encryptionKeys.length})</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Layout */}
      {!encryptionResult ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: File Upload & Key Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* STEP 1: FILE SELECTION */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-800 flex items-center justify-center font-mono text-xs font-bold">
                    01
                  </span>
                  <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                    SELECT SOURCE FILE
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-500 font-semibold">Any file type supported</span>
              </div>

              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-150 ${
                    isDragging
                      ? 'border-blue-600 bg-blue-50/60 scale-[0.99]'
                      : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 font-mono">
                    Drag and drop file here, or click to browse
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                    Supports PDF, DOCX, TXT, JPG, PNG, MP4, ZIP, and binary files.
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-600">
                    <Cpu className="w-3 h-3 text-emerald-600" />
                    <span>Processed 100% in local memory · Never leaves device</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-blue-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 font-mono truncate">
                        {selectedFile.name}
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-slate-600 font-mono mt-0.5">
                        <span>{formatBytes(selectedFile.size)}</span>
                        <span>•</span>
                        <span className="truncate">{selectedFile.type || 'Binary / Raw file'}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedFile(null)}
                    disabled={isEncrypting}
                    className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors shrink-0"
                    title="Remove file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* STEP 2: RECIPIENT PUBLIC KEY SELECTION */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-purple-100 text-purple-800 flex items-center justify-center font-mono text-xs font-bold">
                    02
                  </span>
                  <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                    SELECT RECIPIENT'S RSA PUBLIC KEY
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-purple-700 font-bold">RSA-OAEP Key Protection</span>
              </div>

              {encryptionKeys.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-3">
                  <div className="flex items-center gap-2 font-mono font-bold">
                    <Info className="w-4 h-4 text-amber-600" />
                    <span>No RSA-OAEP Keys Available in Vault</span>
                  </div>
                  <p>
                    Hybrid encryption requires an RSA Public Key to protect the generated AES-256 symmetric secret key.
                  </p>
                  <button
                    onClick={() => onNavigate('keys')}
                    className="px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 font-mono text-xs transition-colors font-bold"
                  >
                    Generate or Import RSA Key in Vault →
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="text-xs font-mono text-slate-700 font-bold block">
                    Choose Recipient Public Key:
                  </label>
                  <select
                    value={activeRecipientKeyId}
                    onChange={(e) => setActiveRecipientKeyId(e.target.value)}
                    disabled={isEncrypting}
                    className="w-full bg-white border border-slate-300 focus:border-blue-600 rounded-xl px-4 py-3 text-xs font-mono text-slate-900 outline-none transition-colors shadow-xs"
                  >
                    {encryptionKeys.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} ({k.keySize}-bit {k.algorithm})
                      </option>
                    ))}
                  </select>

                  {activeRecipientKey && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-mono">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Algorithm:</span>
                        <span className="text-slate-900 font-bold">
                          {activeRecipientKey.algorithm} (SHA-256)
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Modulus Length:</span>
                        <span className="text-blue-700 font-bold">
                          {activeRecipientKey.keySize} bits
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Public Key Fingerprint:</span>
                        <span className="text-purple-700 font-bold text-[11px] truncate max-w-[280px]">
                          {activeRecipientKey.fingerprint.substring(0, 24)}...
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Col: Hybrid Security Parameters & Action Trigger */}
          <div className="space-y-6">
            <div className="white-panel rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                  CRYPTOGRAPHIC PIPELINE
                </h3>
              </div>

              <div className="space-y-3 font-mono text-xs text-slate-700">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between text-slate-500 text-[10px] font-bold">
                    <span>STEP 1: SYMMETRIC CIPHER</span>
                    <span className="text-blue-700">HARDWARE ACCELERATED</span>
                  </div>
                  <div className="font-bold text-slate-900">AES-256-GCM</div>
                  <p className="text-[11px] text-slate-600 font-sans">
                    A fresh random 256-bit key + fresh 96-bit IV generated for this operation.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between text-slate-500 text-[10px] font-bold">
                    <span>STEP 2: ASYMMETRIC WRAP</span>
                    <span className="text-purple-700">ZERO KNOWLEDGE</span>
                  </div>
                  <div className="font-bold text-slate-900">RSA-OAEP-SHA256</div>
                  <p className="text-[11px] text-slate-600 font-sans">
                    The 256-bit AES key is securely wrapped with the recipient's public key.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between text-slate-500 text-[10px] font-bold">
                    <span>STEP 3: PACKAGE ENVELOPE</span>
                    <span className="text-emerald-700">AUTHENTICATED</span>
                  </div>
                  <div className="font-bold text-slate-900">.cgenc Envelope</div>
                  <p className="text-[11px] text-slate-600 font-sans">
                    Bundles ciphertext, 128-bit GHASH tag, IV, wrapped key, and file metadata.
                  </p>
                </div>
              </div>

              {/* Encrypt Trigger Button */}
              <div className="pt-2">
                <button
                  onClick={handleEncrypt}
                  disabled={!selectedFile || !activeRecipientKey || isEncrypting}
                  className={`w-full py-3.5 rounded-xl font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm ${
                    !selectedFile || !activeRecipientKey || isEncrypting
                      ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/10 active:scale-95'
                  }`}
                >
                  {isEncrypting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      <span>Encrypting...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-blue-400" />
                      <span>Execute Hybrid Encryption</span>
                    </>
                  )}
                </button>
              </div>

              {/* Real-time Progress Animation */}
              {isEncrypting && (
                <div className="space-y-2 pt-2 animate-in fade-in">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-blue-700 font-bold truncate max-w-[220px]">{progressStage}</span>
                    <span className="text-slate-900 font-bold">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* SUCCESS SCREEN */
        <div className="white-panel rounded-3xl border-2 border-emerald-500/40 p-8 space-y-8 animate-in zoom-in-95">
          {/* Top Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold uppercase">
                  HYBRID ENCRYPTION SUCCESSFUL
                </span>
                <h3 className="text-xl md:text-2xl font-bold font-mono text-slate-900 mt-1">
                  Secure Package Generated (.cgenc)
                </h3>
                <p className="text-xs text-slate-600">
                  Plaintext data encrypted with AES-256-GCM. AES key wrapped with RSA-OAEP.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleDownloadPackage}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-2 shadow-sm transition-all active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Download .cgenc Package</span>
              </button>

              <button
                onClick={resetAll}
                className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-colors"
                title="Encrypt another file"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Cryptographic Proof & Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Original File</span>
              <div className="text-sm font-bold text-slate-900 font-mono truncate">
                {encryptionResult.originalFile.name}
              </div>
              <p className="text-xs font-mono text-blue-700 font-bold">
                {formatBytes(encryptionResult.originalFile.size)}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Package Size</span>
              <div className="text-sm font-bold text-slate-900 font-mono">
                {formatBytes(encryptionResult.metrics.encryptedSize)}
              </div>
              <p className="text-xs font-mono text-purple-700 font-bold">
                Ciphertext + Auth Tag + Envelope
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Cryptographic Time</span>
              <div className="text-sm font-bold text-slate-900 font-mono flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>{encryptionResult.metrics.totalMs} ms</span>
              </div>
              <p className="text-[11px] font-mono text-slate-600">
                AES: {encryptionResult.metrics.aesEncryptionMs}ms · RSA: {encryptionResult.metrics.rsaKeyWrappingMs}ms
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Recipient Key</span>
              <div className="text-sm font-bold text-slate-900 font-mono truncate">
                {encryptionResult.packageData.cryptography.asymmetric.recipientKeyName || 'RSA-OAEP'}
              </div>
              <p className="text-[11px] font-mono text-purple-700 truncate font-bold">
                {encryptionResult.packageData.cryptography.asymmetric.recipientKeyFingerprint.substring(0, 16)}...
              </p>
            </div>
          </div>

          {/* Educational Cryptographic Inspection Box */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold font-mono tracking-wider text-slate-900">
                  CRYPTOGRAPHIC PARAMETERS AUDIT (WEB CRYPTO API)
                </h4>
              </div>
              <span className="text-[10px] font-mono text-emerald-700 font-bold">Verified GCM Tag: 128-bit</span>
            </div>

            <div className="space-y-2.5 font-mono text-xs">
              <div>
                <span className="text-slate-600 text-[11px] font-bold block mb-1">
                  Fresh 96-Bit Initialization Vector (IV Hex):
                </span>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-blue-800 break-all select-all text-[11px] font-semibold">
                  {encryptionResult.ivHex}
                </div>
              </div>

              <div>
                <span className="text-slate-600 text-[11px] font-bold block mb-1">
                  Plaintext SHA-256 Digest (Integrity Hash):
                </span>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-emerald-800 break-all select-all text-[11px] font-semibold">
                  {encryptionResult.originalFile.sha256}
                </div>
              </div>

              <div>
                <span className="text-slate-600 text-[11px] font-bold block mb-1">
                  RSA-OAEP Wrapped AES-256 Secret Key (Base64 Preview):
                </span>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-purple-800 break-all text-[11px] line-clamp-2">
                  {encryptionResult.packageData.cryptography.asymmetric.wrappedAesKey}
                </div>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
            <button
              onClick={resetAll}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-mono text-slate-800 transition-colors font-semibold"
            >
              Encrypt Another File
            </button>

            <button
              onClick={handleTestInDecrypt}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-2 transition-all shadow-sm"
            >
              <span>Test In Decryption Workspace</span>
              <ArrowRight className="w-4 h-4 text-blue-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
