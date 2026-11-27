import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  Unlock, 
  ShieldCheck, 
  Download, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Clock, 
  Fingerprint, 
  AlertCircle, 
  Bug, 
  Info 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCrypto } from '../context/CryptoContext';
import { 
  decryptFileHybrid, 
  tamperBase64Payload 
} from '../services/cryptoService';
import { formatBytes } from '../utils/formatters';
import type { CipherGuardPackage, DecryptionResult } from '../types/crypto';

interface DecryptionPageProps {
  onNavigate: (tab: string) => void;
}

export const DecryptionPage: React.FC<DecryptionPageProps> = ({ onNavigate }) => {
  const { 
    keys, 
    lastEncryptedPackage, 
    addToast 
  } = useCrypto();

  const [parsedPackage, setParsedPackage] = useState<CipherGuardPackage | null>(null);
  const [selectedKeyId, setSelectedKeyId] = useState<string>('');
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [progressStage, setProgressStage] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [decryptionResult, setDecryptionResult] = useState<DecryptionResult | null>(null);
  const [decryptionError, setDecryptionError] = useState<string | null>(null);
  const [isTampered, setIsTampered] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter keys that have private keys for decryption
  const usableKeys = keys.filter((k) => k.purpose === 'encryption' && k.privateKey);

  // Set default selected key if available
  useEffect(() => {
    if (usableKeys.length > 0 && !selectedKeyId) {
      if (parsedPackage?.cryptography.asymmetric.recipientKeyFingerprint) {
        const matching = usableKeys.find(
          (k) =>
            k.fingerprint.toLowerCase() ===
            parsedPackage.cryptography.asymmetric.recipientKeyFingerprint.toLowerCase()
        );
        if (matching) {
          setSelectedKeyId(matching.id);
          return;
        }
      }
      setSelectedKeyId(usableKeys[0].id);
    }
  }, [usableKeys, selectedKeyId, parsedPackage]);

  const handleLoadFromLastSession = () => {
    if (lastEncryptedPackage) {
      loadPackageString(lastEncryptedPackage);
      addToast('Loaded package from active session', 'info');
    }
  };

  const loadPackageString = (rawText: string) => {
    try {
      const parsed = JSON.parse(rawText) as CipherGuardPackage;
      if (parsed.format !== 'CIPHERGUARD_ENCRYPTED_PACKAGE') {
        throw new Error('Unsupported envelope format: Missing CIPHERGUARD_ENCRYPTED_PACKAGE signature.');
      }
      setParsedPackage(parsed);
      setDecryptionResult(null);
      setDecryptionError(null);
      setIsTampered(false);

      const matchingKey = usableKeys.find(
        (k) =>
          k.fingerprint.toLowerCase() ===
          parsed.cryptography.asymmetric.recipientKeyFingerprint.toLowerCase()
      );
      if (matchingKey) {
        setSelectedKeyId(matchingKey.id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addToast(`Invalid .cgenc package: ${msg}`, 'error');
      setParsedPackage(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        loadPackageString(text);
      };
      reader.readAsText(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        loadPackageString(text);
      };
      reader.readAsText(file);
    }
  };

  const handleDecrypt = async () => {
    if (!parsedPackage) {
      addToast('Please upload or load a valid .cgenc package first', 'warning');
      return;
    }

    const selectedKey = usableKeys.find((k) => k.id === selectedKeyId);
    if (!selectedKey || !selectedKey.privateKey) {
      addToast('Please select a valid RSA Private Key for decryption', 'warning');
      return;
    }

    try {
      setIsDecrypting(true);
      setDecryptionError(null);
      setDecryptionResult(null);
      setProgressStage('Initializing RSA-OAEP Key Unwrapping...');
      setProgressPercent(15);

      const result = await decryptFileHybrid({
        packageData: parsedPackage,
        recipientPrivateKey: selectedKey.privateKey,
        onProgress: (stage, percent) => {
          setProgressStage(stage);
          setProgressPercent(percent);
        },
      });

      setDecryptionResult(result);

      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#2563EB', '#0F172A', '#10B981'],
        });
      } catch (e) {
        console.log('Confetti trigger skipped', e);
      }

      addToast(
        `Recovered ${result.recoveredFile.name} successfully!`,
        'success',
        'FILE SUCCESSFULLY DECRYPTED'
      );
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setDecryptionError(errorMsg);
      addToast('Decryption rejected: Cryptographic verification failed.', 'error', 'Operation Failed');
    } finally {
      setIsDecrypting(false);
    }
  };

  const handleTamperPayload = () => {
    if (!parsedPackage) return;
    try {
      const tamperedCiphertext = tamperBase64Payload(parsedPackage.payload.ciphertext);
      const tamperedPkg: CipherGuardPackage = {
        ...parsedPackage,
        payload: {
          ...parsedPackage.payload,
          ciphertext: tamperedCiphertext,
        },
      };
      setParsedPackage(tamperedPkg);
      setIsTampered(true);
      setDecryptionResult(null);
      setDecryptionError(null);
      addToast(
        '1 byte inverted in AES ciphertext! AES-GCM GHASH tag verification will now fail.',
        'warning',
        'Ciphertext Tampered'
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownloadRecovered = () => {
    if (!decryptionResult) return;
    const a = document.createElement('a');
    a.href = decryptionResult.recoveredFile.url;
    a.download = decryptionResult.recoveredFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    addToast(`Downloaded recovered file: ${decryptionResult.recoveredFile.name}`, 'info');
  };

  const resetAll = () => {
    setParsedPackage(null);
    setDecryptionResult(null);
    setDecryptionError(null);
    setIsTampered(false);
  };

  const selectedKey = usableKeys.find((k) => k.id === selectedKeyId);
  const keyMatchesPackage =
    selectedKey &&
    parsedPackage &&
    selectedKey.fingerprint.toLowerCase() ===
      parsedPackage.cryptography.asymmetric.recipientKeyFingerprint.toLowerCase();

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Title & Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-purple-700 uppercase tracking-wider mb-1 font-bold">
            <Unlock className="w-3.5 h-3.5" />
            <span>Practical 3 & 4 · Hybrid Decryption Engine</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            SECURE FILE DECRYPTION
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Unwrap ephemeral AES-256 key via RSA-OAEP private key and authenticate AES-GCM 128-bit integrity tag
          </p>
        </div>

        {lastEncryptedPackage && !parsedPackage && (
          <button
            onClick={handleLoadFromLastSession}
            className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-mono text-blue-800 font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Load Last Encrypted Package</span>
          </button>
        )}
      </div>

      {/* Main Decryption Workspace */}
      {!decryptionResult ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Package Ingestion & Private Key Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* STEP 1: UPLOAD .CGENC PACKAGE */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-purple-100 text-purple-800 flex items-center justify-center font-mono text-xs font-bold">
                    01
                  </span>
                  <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                    UPLOAD ENCRYPTED PACKAGE (.cgenc)
                  </h3>
                </div>
                {parsedPackage && (
                  <button
                    onClick={resetAll}
                    className="text-xs font-mono text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </button>
                )}
              </div>

              {!parsedPackage ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-purple-400 rounded-xl p-8 text-center cursor-pointer transition-all hover:bg-slate-50/50"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".cgenc,.json"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-3">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 font-mono">
                    Select or Drop .cgenc File
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Upload the encrypted package envelope created during file encryption.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-purple-200 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 font-mono">
                          {parsedPackage.metadata.originalName}
                        </h4>
                        <div className="flex items-center gap-3 text-xs text-slate-600 font-mono mt-0.5">
                          <span>Original: {formatBytes(parsedPackage.metadata.originalSize)}</span>
                          <span>•</span>
                          <span className="text-blue-700 font-bold">
                            {parsedPackage.cryptography.symmetric.algorithm}
                          </span>
                        </div>
                      </div>
                    </div>

                    {isTampered && (
                      <span className="px-2 py-1 rounded bg-red-100 border border-red-300 text-red-700 font-mono text-[10px] font-bold uppercase animate-pulse">
                        Payload Tampered
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5 text-[11px] font-mono text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target Key Fingerprint:</span>
                      <span className="text-purple-700 font-bold">
                        {parsedPackage.cryptography.asymmetric.recipientKeyFingerprint.substring(0, 20)}...
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Encrypted At:</span>
                      <span className="text-slate-900">{parsedPackage.metadata.encryptedAt}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* STEP 2: SELECT MATCHING RSA PRIVATE KEY */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-800 flex items-center justify-center font-mono text-xs font-bold">
                    02
                  </span>
                  <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                    SELECT RSA PRIVATE KEY
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-blue-700 font-bold">Private Key Protection</span>
              </div>

              {usableKeys.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-mono font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>No RSA Private Keys Found</span>
                  </div>
                  <p>
                    Decryption requires the recipient's matching RSA private key. Please generate or import a key pair in Key Management.
                  </p>
                  <button
                    onClick={() => onNavigate('keys')}
                    className="px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 font-mono text-xs transition-colors font-bold"
                  >
                    Open Key Management →
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <select
                    value={selectedKeyId}
                    onChange={(e) => setSelectedKeyId(e.target.value)}
                    disabled={isDecrypting}
                    className="w-full bg-white border border-slate-300 focus:border-purple-600 rounded-xl px-4 py-3 text-xs font-mono text-slate-900 outline-none transition-colors shadow-xs font-medium"
                  >
                    {usableKeys.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} ({k.keySize}-bit {k.algorithm})
                      </option>
                    ))}
                  </select>

                  {/* Fingerprint Match indicator */}
                  {parsedPackage && (
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs font-mono ${
                        keyMatchesPackage
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {keyMatchesPackage ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span>
                          {keyMatchesPackage
                            ? 'Selected Private Key matches package recipient fingerprint'
                            : 'Warning: Key fingerprint does not match recipient! Unwrapping will fail.'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Error Display */}
            {decryptionError && (
              <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-2 animate-in fade-in">
                <div className="flex items-center gap-2 font-mono font-bold text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>CRYPTOGRAPHIC DECRYPTION HALTED</span>
                </div>
                <p className="text-xs leading-relaxed font-sans">{decryptionError}</p>
                <div className="pt-2 text-[11px] font-mono text-red-700 border-t border-red-200">
                  Zero corrupted data discharged. Web Crypto API enforces strict authenticated integrity.
                </div>
              </div>
            )}
          </div>

          {/* Right Col: Actions & Tamper Testing Sandbox */}
          <div className="space-y-6">
            <div className="white-panel rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600" />
                <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                  DECRYPTION CONTROLS
                </h3>
              </div>

              {/* Decrypt Button */}
              <div>
                <button
                  onClick={handleDecrypt}
                  disabled={!parsedPackage || !selectedKeyId || isDecrypting}
                  className={`w-full py-3.5 rounded-xl font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm ${
                    !parsedPackage || !selectedKeyId || isDecrypting
                      ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/10 active:scale-95'
                  }`}
                >
                  {isDecrypting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      <span>Verifying & Decrypting...</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4 text-purple-400" />
                      <span>Authenticate & Decrypt</span>
                    </>
                  )}
                </button>
              </div>

              {/* Progress animation */}
              {isDecrypting && (
                <div className="space-y-2 pt-2 animate-in fade-in">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-purple-700 font-bold truncate max-w-[220px]">{progressStage}</span>
                    <span className="text-slate-900 font-bold">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-600 to-blue-600 transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* LIVE DEMO: TAMPERING SIMULATION BUTTON */}
              {parsedPackage && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-800 font-bold">
                    <Bug className="w-4 h-4 text-amber-600" />
                    <span>Live Attack Simulation</span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                    Test the tamper resistance of AES-256-GCM. Invert bits in the ciphertext and witness the GHASH authentication tag reject it instantly.
                  </p>
                  <button
                    onClick={handleTamperPayload}
                    disabled={isTampered}
                    className={`w-full py-2.5 rounded-lg font-mono text-xs font-semibold flex items-center justify-center gap-2 border transition-all ${
                      isTampered
                        ? 'bg-red-50 border-red-200 text-red-700 cursor-not-allowed'
                        : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900 font-bold'
                    }`}
                  >
                    <Bug className="w-3.5 h-3.5" />
                    <span>{isTampered ? 'Ciphertext Inverted (Tampered)' : 'Tamper Ciphertext (Flip 1 Bit)'}</span>
                  </button>
                </div>
              )}

              {/* Security Details */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-mono text-slate-600">
                <div className="flex items-center gap-1.5 text-slate-900 font-bold">
                  <Info className="w-3.5 h-3.5 text-blue-600" />
                  <span>AES-GCM Authenticated Decryption</span>
                </div>
                <p className="text-[11px] font-sans leading-relaxed text-slate-600">
                  Decryption verifies the 128-bit authentication tag before any file buffer is committed to memory, mathematically guaranteeing that the file was not altered in transit.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* FILE SUCCESSFULLY DECRYPTED SCREEN */
        <div className="white-panel rounded-3xl border-2 border-emerald-500/40 p-8 space-y-8 animate-in zoom-in-95">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold uppercase">
                  FILE SUCCESSFULLY DECRYPTED
                </span>
                <h3 className="text-xl md:text-2xl font-bold font-mono text-slate-900 mt-1">
                  Integrity & Authenticity Verified
                </h3>
                <p className="text-xs text-slate-600">
                  AES key unwrapped via RSA-OAEP. AES-GCM 128-bit authentication tag fully authenticated.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleDownloadRecovered}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-2 shadow-sm transition-all active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Download Recovered File</span>
              </button>

              <button
                onClick={resetAll}
                className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-colors"
                title="Decrypt another package"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Metrics & Cryptographic Audit */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Recovered File</span>
              <div className="text-sm font-bold text-slate-900 font-mono truncate">
                {decryptionResult.recoveredFile.name}
              </div>
              <p className="text-xs font-mono text-blue-700 font-bold">
                {formatBytes(decryptionResult.recoveredFile.size)}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Integrity Verification</span>
              <div className="text-sm font-bold text-emerald-700 font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>SHA-256 Bit-Exact Match</span>
              </div>
              <p className="text-[11px] font-mono text-slate-600">
                Authentication Tag: 128-bit GHASH Validated
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Decryption Latency</span>
              <div className="text-sm font-bold text-slate-900 font-mono flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-purple-600" />
                <span>{decryptionResult.metrics.totalMs} ms</span>
              </div>
              <p className="text-[11px] font-mono text-slate-600">
                RSA Unwrap: {decryptionResult.metrics.rsaUnwrapMs}ms · AES Decrypt: {decryptionResult.metrics.aesDecryptionMs}ms
              </p>
            </div>
          </div>

          {/* Plaintext Hash match */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-mono font-bold text-slate-900">
                RECOVERED FILE SHA-256 CHECKSUM
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-emerald-800 font-mono text-xs break-all select-all font-semibold">
              {decryptionResult.recoveredFile.sha256}
            </div>
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-slate-200">
            <button
              onClick={resetAll}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-mono text-slate-800 transition-colors font-semibold"
            >
              Decrypt Another Package
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
