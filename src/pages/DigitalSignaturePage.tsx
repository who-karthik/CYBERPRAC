import React, { useState, useRef } from 'react';
import { 
  FileSignature, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  ShieldCheck, 
  FileText, 
  Bug, 
  ArrowRight,
  Info
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCrypto } from '../context/CryptoContext';
import { 
  signFile, 
  verifySignature, 
  tamperBuffer, 
  base64ToBuffer 
} from '../services/cryptoService';
import { formatBytes, downloadBlob } from '../utils/formatters';
import type { 
  DigitalSignaturePackage, 
  SignatureVerificationResult 
} from '../types/crypto';

export const DigitalSignaturePage: React.FC = () => {
  const { 
    keys, 
    activeSignerKey, 
    activeSignerKeyId, 
    setActiveSignerKeyId,
    setLastSignedFilePackage,
    addToast 
  } = useCrypto();

  const [activeTab, setActiveTab] = useState<'sign' | 'verify'>('sign');

  // Sign State
  const [signFileTarget, setSignFileTarget] = useState<File | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const [signatureResult, setSignatureResult] = useState<{
    packageData: DigitalSignaturePackage;
    packageJson: string;
    signatureBase64: string;
    fileSha256: string;
    signTimeMs: number;
  } | null>(null);

  // Verify State
  const [verifyFileTarget, setVerifyFileTarget] = useState<File | null>(null);
  const [parsedSigPackage, setParsedSigPackage] = useState<DigitalSignaturePackage | null>(null);
  const [verifyKeyId, setVerifyKeyId] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<SignatureVerificationResult | null>(null);
  const [isFileTampered, setIsFileTampered] = useState(false);
  const [tamperedFileBuffer, setTamperedFileBuffer] = useState<ArrayBuffer | null>(null);

  const signFileInputRef = useRef<HTMLInputElement>(null);
  const verifyFileInputRef = useRef<HTMLInputElement>(null);
  const verifySigInputRef = useRef<HTMLInputElement>(null);

  const signingKeys = keys.filter((k) => k.purpose === 'signing');

  // Handle Signing
  const handleSignFile = async () => {
    if (!signFileTarget) {
      addToast('Please select a file to sign', 'warning');
      return;
    }
    if (!activeSignerKey || !activeSignerKey.privateKey) {
      addToast('Please select an RSA-PSS signing key with a private key', 'warning');
      return;
    }

    try {
      setIsSigning(true);
      const res = await signFile({
        file: signFileTarget,
        signerPrivateKey: activeSignerKey.privateKey,
        signerFingerprint: activeSignerKey.fingerprint,
        signerKeyName: activeSignerKey.name,
      });

      setSignatureResult(res);
      setLastSignedFilePackage(res.packageJson);

      try {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#059669', '#2563EB', '#0F172A'],
        });
      } catch (err) {
        console.log('Confetti skipped', err);
      }

      addToast(`Generated RSA-PSS signature for ${signFileTarget.name}`, 'success', 'File Digitally Signed');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addToast(`Signing failed: ${msg}`, 'error');
    } finally {
      setIsSigning(false);
    }
  };

  const handleDownloadSig = () => {
    if (!signatureResult) return;
    const filename = `${signatureResult.packageData.metadata.originalName}.cgsig`;
    downloadBlob(signatureResult.packageJson, filename, 'application/json');
    addToast(`Downloaded signature package: ${filename}`, 'info');
  };

  const handleQuickVerify = async () => {
    if (!signatureResult || !signFileTarget) return;
    setVerifyFileTarget(signFileTarget);
    setParsedSigPackage(signatureResult.packageData);
    if (activeSignerKey) {
      setVerifyKeyId(activeSignerKey.id);
    }
    setActiveTab('verify');
    setVerificationResult(null);
    setIsFileTampered(false);
    setTamperedFileBuffer(null);
  };

  const handleVerifySigPackageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = (event.target?.result as string) || '';
        try {
          const parsed = JSON.parse(text) as DigitalSignaturePackage;
          if (parsed.format !== 'CIPHERGUARD_DIGITAL_SIGNATURE') {
            throw new Error('Invalid signature package format');
          }
          setParsedSigPackage(parsed);

          const matchingKey = signingKeys.find(
            (k) => k.fingerprint.toLowerCase() === parsed.signature.signerFingerprint.toLowerCase()
          );
          if (matchingKey) {
            setVerifyKeyId(matchingKey.id);
          }
        } catch (err) {
          addToast('Invalid .cgsig signature package file', 'error');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleVerifyExecution = async () => {
    if (!verifyFileTarget) {
      addToast('Please upload the file to verify', 'warning');
      return;
    }
    if (!parsedSigPackage) {
      addToast('Please upload or paste a .cgsig signature package', 'warning');
      return;
    }

    const keyObj = signingKeys.find((k) => k.id === verifyKeyId) || activeSignerKey;
    if (!keyObj) {
      addToast('Please select a public key for signature verification', 'warning');
      return;
    }

    try {
      setIsVerifying(true);
      const fileBuf = tamperedFileBuffer || (await verifyFileTarget.arrayBuffer());
      const sigBuf = base64ToBuffer(parsedSigPackage.signature.signatureBase64).buffer as ArrayBuffer;

      const result = await verifySignature({
        fileBuffer: fileBuf,
        signatureBuffer: sigBuf,
        publicKey: keyObj.publicKey,
        claimedFingerprint: parsedSigPackage.signature.signerFingerprint,
      });

      setVerificationResult(result);

      if (result.isValid) {
        addToast('Digital Signature Verified! File integrity authentic.', 'success', 'VALID SIGNATURE');
      } else {
        addToast('Verification Failed: Signature mismatch or file modified.', 'error', 'INVALID SIGNATURE');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addToast(`Verification error: ${msg}`, 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSimulateTamperFile = async () => {
    if (!verifyFileTarget) return;
    try {
      const originalBuf = await verifyFileTarget.arrayBuffer();
      const corruptedBuf = tamperBuffer(originalBuf);
      setTamperedFileBuffer(corruptedBuf);
      setIsFileTampered(true);
      setVerificationResult(null);
      addToast('File modified by 1 bit! Re-verify to see signature fail.', 'warning', 'File Tampered');
    } catch (err) {
      console.error(err);
    }
  };

  const handleRestoreFile = () => {
    setTamperedFileBuffer(null);
    setIsFileTampered(false);
    setVerificationResult(null);
    addToast('Restored pristine file buffer', 'info');
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Title & Nav Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 uppercase tracking-wider mb-1 font-bold">
            <FileSignature className="w-3.5 h-3.5" />
            <span>Practical 4 · RSA-PSS Digital Signatures</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            DIGITAL SIGNATURE MODULE
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Generate and verify non-repudiation digital signatures using RSA-PSS with SHA-256 and 32-byte probabilistic salt
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            onClick={() => setActiveTab('sign')}
            className={`px-4 py-2 rounded-lg font-mono text-xs font-bold transition-all ${
              activeTab === 'sign'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Sign A File
          </button>
          <button
            onClick={() => setActiveTab('verify')}
            className={`px-4 py-2 rounded-lg font-mono text-xs font-bold transition-all ${
              activeTab === 'verify'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Verify Signature
          </button>
        </div>
      </div>

      {/* Visual Pipeline Flow for Digital Signatures */}
      <div className="white-panel rounded-2xl p-5">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-900 mb-3">
          <Info className="w-4 h-4 text-blue-600" />
          <span>MATHEMATICAL FLOW OF RSA-PSS DIGITAL SIGNATURES</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-slate-50 border border-blue-200 space-y-2">
            <span className="text-blue-800 font-bold block text-[11px]">
              SIGNING PROCESS (SENDER WITH PRIVATE KEY):
            </span>
            <div className="p-2.5 rounded bg-white border border-slate-200 text-slate-800 space-y-1 text-[11px]">
              <div>File ➔ SHA-256 Digest ➔ Salt (32 bytes) ➔ EMSA-PSS ➔ Private Key $s = m^d \pmod n$ ➔ Signature</div>
            </div>
            <p className="text-[11px] text-slate-600 font-sans">
              Notice: The digital signature <em>does not encrypt</em> the file. It provides unforgeable cryptographic proof of origin and integrity.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-purple-200 space-y-2">
            <span className="text-purple-800 font-bold block text-[11px]">
              VERIFICATION PROCESS (RECIPIENT WITH PUBLIC KEY):
            </span>
            <div className="p-2.5 rounded bg-white border border-slate-200 text-slate-800 space-y-1 text-[11px]">
              <div>File + Signature + Public Key ➔ Compute Hash ➔ RSA Exponentiation $s^e \pmod n$ ➔ Match Result</div>
            </div>
            <p className="text-[11px] text-slate-600 font-sans">
              Any alteration to even 1 bit of the signed file causes the mathematical verification equation to immediately return false.
            </p>
          </div>
        </div>
      </div>

      {/* TAB 1: SIGN FILE */}
      {activeTab === 'sign' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* File Ingestion */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
                  <span className="w-6 h-6 rounded bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-bold">
                    01
                  </span>
                  SELECT FILE TO SIGN
                </h3>
              </div>

              {!signFileTarget ? (
                <div
                  onClick={() => signFileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-8 text-center cursor-pointer transition-all hover:bg-slate-50/50"
                >
                  <input
                    ref={signFileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setSignFileTarget(e.target.files[0]);
                        setSignatureResult(null);
                      }
                    }}
                  />
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 font-mono">
                    Select File for Digital Signature
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Accepts contracts, source code, images, audio, or binaries
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-blue-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 font-mono">{signFileTarget.name}</h4>
                      <p className="text-xs text-slate-600 font-mono">
                        {formatBytes(signFileTarget.size)} · {signFileTarget.type || 'Raw File'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSignFileTarget(null);
                      setSignatureResult(null);
                    }}
                    className="text-xs font-mono text-slate-500 hover:text-red-600 font-semibold"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Signer Key Selection */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-purple-100 text-purple-800 flex items-center justify-center text-xs font-bold">
                  02
                </span>
                SELECT SENDER'S RSA-PSS SIGNING KEY
              </h3>

              {signingKeys.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  No RSA-PSS signing keys found in vault. Please generate one in Key Management.
                </div>
              ) : (
                <div className="space-y-3">
                  <select
                    value={activeSignerKeyId}
                    onChange={(e) => setActiveSignerKeyId(e.target.value)}
                    className="w-full bg-white border border-slate-300 focus:border-purple-600 rounded-xl px-4 py-3 text-xs font-mono text-slate-900 outline-none shadow-xs font-medium"
                  >
                    {signingKeys.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} ({k.keySize}-bit {k.algorithm})
                      </option>
                    ))}
                  </select>

                  {activeSignerKey && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Scheme:</span>
                        <span className="text-slate-900 font-bold">RSA-PSS (Salt: 32 bytes)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Fingerprint:</span>
                        <span className="text-emerald-700 text-[11px] font-bold">
                          {activeSignerKey.fingerprint.substring(0, 24)}...
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Action Trigger & Signature Result Screen */}
          <div className="space-y-6">
            <div className="white-panel rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
                  SIGNATURE ACTIONS
                </h3>
              </div>

              <button
                onClick={handleSignFile}
                disabled={!signFileTarget || !activeSignerKey || isSigning}
                className={`w-full py-3.5 rounded-xl font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm ${
                  !signFileTarget || !activeSignerKey || isSigning
                    ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95'
                }`}
              >
                <FileSignature className="w-4 h-4" />
                <span>{isSigning ? 'Computing Signature...' : 'Generate RSA-PSS Signature'}</span>
              </button>

              {signatureResult && (
                <div className="space-y-4 pt-3 border-t border-slate-200 animate-in fade-in">
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-mono space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Signature Created ({signatureResult.signTimeMs} ms)</span>
                    </div>
                    <div className="text-[10px] text-slate-800 break-all select-all p-2 rounded bg-white border border-emerald-200">
                      {signatureResult.signatureBase64.substring(0, 80)}...
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={handleDownloadSig}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-mono text-slate-800 font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4 text-emerald-600" />
                      <span>Download .cgsig Package</span>
                    </button>

                    <button
                      onClick={handleQuickVerify}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      <span>Verify This Signature Now</span>
                      <ArrowRight className="w-4 h-4 text-blue-400" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VERIFY SIGNATURE */}
      {activeTab === 'verify' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Upload Original File */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-purple-100 text-purple-800 flex items-center justify-center text-xs font-bold">
                  01
                </span>
                ORIGINAL FILE TO VERIFY
              </h3>

              {!verifyFileTarget ? (
                <div
                  onClick={() => verifyFileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-purple-400 rounded-xl p-6 text-center cursor-pointer transition-all hover:bg-slate-50/50"
                >
                  <input
                    ref={verifyFileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setVerifyFileTarget(e.target.files[0]);
                        setVerificationResult(null);
                        setIsFileTampered(false);
                        setTamperedFileBuffer(null);
                      }
                    }}
                  />
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-2">
                    <Upload className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 font-mono">Select Original File</h4>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-6 h-6 text-purple-600" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 font-mono">{verifyFileTarget.name}</h4>
                      <p className="text-xs text-slate-600 font-mono">
                        {formatBytes(verifyFileTarget.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setVerifyFileTarget(null);
                      setVerificationResult(null);
                      setIsFileTampered(false);
                      setTamperedFileBuffer(null);
                    }}
                    className="text-xs font-mono text-slate-500 hover:text-red-600 font-semibold"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>

            {/* Step 2: Upload Signature (.cgsig) */}
            <div className="white-panel rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-bold">
                  02
                </span>
                SIGNATURE PACKAGE (.cgsig)
              </h3>

              {!parsedSigPackage ? (
                <div
                  onClick={() => verifySigInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-6 text-center cursor-pointer transition-all hover:bg-slate-50/50"
                >
                  <input
                    ref={verifySigInputRef}
                    type="file"
                    accept=".cgsig,.json"
                    className="hidden"
                    onChange={handleVerifySigPackageUpload}
                  />
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2">
                    <Upload className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 font-mono">
                    Upload .cgsig Digital Signature File
                  </h4>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-blue-200 space-y-2 text-xs font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Claimed Signer:</span>
                    <span className="text-blue-800 font-bold">
                      {parsedSigPackage.signature.signerKeyName || 'RSA-PSS Signer'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Signer Fingerprint:</span>
                    <span className="text-purple-700 font-bold text-[11px]">
                      {parsedSigPackage.signature.signerFingerprint.substring(0, 20)}...
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Select Verification Public Key */}
            <div className="white-panel rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
                  03
                </span>
                PUBLIC VERIFICATION KEY
              </h3>

              <select
                value={verifyKeyId}
                onChange={(e) => setVerifyKeyId(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-emerald-600 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 outline-none shadow-xs font-medium"
              >
                {signingKeys.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} ({k.keySize}-bit {k.algorithm})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Verification Execution & Live Tamper Attack */}
          <div className="space-y-6">
            <div className="white-panel rounded-2xl p-6 space-y-5">
              <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600" />
                VERIFICATION AUDIT
              </h3>

              <button
                onClick={handleVerifyExecution}
                disabled={!verifyFileTarget || !parsedSigPackage || isVerifying}
                className={`w-full py-3.5 rounded-xl font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm ${
                  !verifyFileTarget || !parsedSigPackage || isVerifying
                    ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-slate-900 hover:bg-slate-800 text-white active:scale-95'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{isVerifying ? 'Authenticating...' : 'Verify Digital Signature'}</span>
              </button>

              {/* LIVE TAMPER DEMONSTRATION BUTTON */}
              {verifyFileTarget && parsedSigPackage && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-amber-900 font-bold">
                    <Bug className="w-4 h-4 text-amber-600" />
                    <span>Live Tamper Attack Simulation</span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                    Flip a single bit in the original file buffer and re-verify. Observe how RSA-PSS instantaneously detects unauthorized modification.
                  </p>
                  {!isFileTampered ? (
                    <button
                      onClick={handleSimulateTamperFile}
                      className="w-full py-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-mono text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Bug className="w-3.5 h-3.5" />
                      <span>Tamper File Buffer (Flip 1 Bit)</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleRestoreFile}
                      className="w-full py-2.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 font-mono text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>Restore Pristine File Buffer</span>
                    </button>
                  )}
                </div>
              )}

              {/* Outcome Display */}
              {verificationResult && (
                <div
                  className={`p-5 rounded-2xl border space-y-2 animate-in zoom-in-95 ${
                    verificationResult.isValid
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono font-bold text-xs uppercase">
                    {verificationResult.isValid ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span className="text-emerald-800">VALID SIGNATURE CONFIRMED</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                        <span className="text-red-800">SIGNATURE VERIFICATION FAILED</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed font-sans">{verificationResult.details}</p>
                  <div className="pt-2 text-[10px] font-mono border-t border-slate-200 text-slate-700">
                    <div>Signer Key: {verificationResult.signerFingerprint.substring(0, 20)}...</div>
                    <div>Key Match: {verificationResult.keyMatch ? 'YES (Verified)' : 'NO (Mismatch)'}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
