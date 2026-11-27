import React, { useState } from 'react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Lock, 
  Unlock, 
  FileSignature, 
  Bug, 
  CheckCircle2, 
  AlertTriangle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCrypto } from '../../context/CryptoContext';
import { 
  encryptFileHybrid, 
  decryptFileHybrid, 
  signFile, 
  verifySignature, 
  tamperBase64Payload, 
  base64ToBuffer 
} from '../../services/cryptoService';
import type { CipherGuardPackage } from '../../types/crypto';

export const DemoModal: React.FC = () => {
  const { isDemoMode, setIsDemoMode, demoStep, setDemoStep, activeRecipientKey, activeSignerKey, addToast } = useCrypto();

  const [liveState, setLiveState] = useState<{
    encryptedPackage?: CipherGuardPackage;
    tamperedPackage?: CipherGuardPackage;
    decryptedSuccess?: boolean;
    signatureBase64?: string;
    verifySuccess?: boolean;
    tamperedVerifySuccess?: boolean;
  }>({});
  const [isRunningAction, setIsRunningAction] = useState(false);

  if (!isDemoMode) return null;

  const totalSteps = 7;

  const nextStep = () => {
    if (demoStep < totalSteps) setDemoStep((s) => s + 1);
  };
  const prevStep = () => {
    if (demoStep > 1) setDemoStep((s) => s - 1);
  };

  const runLiveAesEncrypt = async () => {
    if (!activeRecipientKey) {
      addToast('Recipient key missing', 'warning');
      return;
    }
    try {
      setIsRunningAction(true);
      const sampleFile = new File(
        ['TOP SECRET: CIPHERGUARD HYBRID CRYPTOGRAPHY DEMO FILE'],
        'Research_Project_Final.pdf',
        { type: 'application/pdf' }
      );
      const res = await encryptFileHybrid({
        file: sampleFile,
        recipientPublicKey: activeRecipientKey.publicKey,
        recipientKeyFingerprint: activeRecipientKey.fingerprint,
      });

      setLiveState((prev) => ({
        ...prev,
        encryptedPackage: res.packageData,
      }));

      try {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      } catch (e) {
        console.log(e);
      }
      addToast('Live AES-256-GCM + RSA-OAEP Encryption Complete!', 'success');
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningAction(false);
    }
  };

  const runLiveDecrypt = async () => {
    if (!liveState.encryptedPackage || !activeRecipientKey?.privateKey) {
      addToast('Please complete encryption step first', 'warning');
      return;
    }
    try {
      setIsRunningAction(true);
      await decryptFileHybrid({
        packageData: liveState.encryptedPackage,
        recipientPrivateKey: activeRecipientKey.privateKey,
      });
      setLiveState((prev) => ({ ...prev, decryptedSuccess: true }));
      try {
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.7 } });
      } catch (e) {
        console.log(e);
      }
      addToast('Live Decryption & Integrity Verification Succeeded!', 'success');
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningAction(false);
    }
  };

  const runLiveSign = async () => {
    if (!activeSignerKey?.privateKey) return;
    try {
      setIsRunningAction(true);
      const testDoc = new File(['OFFICIAL COLLEGE PROJECT SUBMISSION'], 'Practical_Submission.pdf', {
        type: 'text/plain',
      });
      const res = await signFile({
        file: testDoc,
        signerPrivateKey: activeSignerKey.privateKey,
        signerFingerprint: activeSignerKey.fingerprint,
      });
      const sigBuf = base64ToBuffer(res.signatureBase64).buffer as ArrayBuffer;
      const fileBuf = await testDoc.arrayBuffer();

      const verifyRes = await verifySignature({
        fileBuffer: fileBuf,
        signatureBuffer: sigBuf,
        publicKey: activeSignerKey.publicKey,
      });

      setLiveState((prev) => ({
        ...prev,
        signatureBase64: res.signatureBase64,
        verifySuccess: verifyRes.isValid,
      }));
      addToast('Live RSA-PSS Signature Created & Verified!', 'success');
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningAction(false);
    }
  };

  const runLiveTamperDemo = async () => {
    if (!liveState.encryptedPackage || !activeRecipientKey?.privateKey) {
      await runLiveAesEncrypt();
    }
    try {
      setIsRunningAction(true);
      const pkg = liveState.encryptedPackage!;
      const corruptedB64 = tamperBase64Payload(pkg.payload.ciphertext);
      const corruptedPkg = {
        ...pkg,
        payload: { ...pkg.payload, ciphertext: corruptedB64 },
      };

      try {
        await decryptFileHybrid({
          packageData: corruptedPkg,
          recipientPrivateKey: activeRecipientKey!.privateKey!,
        });
        setLiveState((prev) => ({ ...prev, tamperedVerifySuccess: false }));
      } catch (err) {
        setLiveState((prev) => ({
          ...prev,
          tamperedPackage: corruptedPkg,
          tamperedVerifySuccess: true,
        }));
        addToast('Tampering detected! AES-GCM GHASH tag rejected corruption.', 'error', 'Tag Mismatch');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningAction(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/90 backdrop-blur-md flex flex-col p-4 md:p-8 overflow-y-auto">
      {/* Top Bar for Presentation Mode */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold font-mono tracking-wider text-white">
                CIPHERGUARD LIVE DEMONSTRATION
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 font-bold">
                STAGE PRESENTATION MODE
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Guided 7-Part Live Walkthrough for Professors and College Audience
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsDemoMode(false)}
          className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-mono text-white flex items-center gap-1.5 transition-colors font-semibold"
        >
          <X className="w-4 h-4" />
          <span>Exit Presentation</span>
        </button>
      </div>

      {/* Presentation Progress Stepper */}
      <div className="py-4 flex items-center justify-between gap-2 overflow-x-auto shrink-0 border-b border-white/10 max-w-6xl mx-auto w-full">
        {[
          { id: 1, title: 'Part 1: The Problem' },
          { id: 2, title: 'Part 2: AES Encryption' },
          { id: 3, title: 'Part 3: RSA Key Protection' },
          { id: 4, title: 'Part 4: Secure Package' },
          { id: 5, title: 'Part 5: Decryption' },
          { id: 6, title: 'Part 6: Digital Signature' },
          { id: 7, title: 'Part 7: Tamper Defense' },
        ].map((s) => (
          <button
            key={s.id}
            onClick={() => setDemoStep(s.id)}
            className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              demoStep === s.id
                ? 'bg-blue-600 text-white shadow-md'
                : demoStep > s.id
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-white/10 text-slate-300 hover:text-white hover:bg-white/15'
            }`}
          >
            <span>{s.id}.</span>
            <span>{s.title.replace(`Part ${s.id}: `, '')}</span>
          </button>
        ))}
      </div>

      {/* Main Slide Presentation Viewport */}
      <div className="flex-1 flex flex-col justify-center max-w-5xl mx-auto w-full py-8">
        {/* SLIDE 1: THE PROBLEM */}
        {demoStep === 1 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-red-100 border border-red-300 text-red-800 font-mono text-xs font-bold uppercase">
              PART 1 OF 7: THE CYBERSECURITY CHALLENGE
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              Why Unencrypted File Transfer is Dangerous
            </h1>
            <p className="text-base md:text-lg text-slate-700 max-w-2xl mx-auto leading-relaxed font-sans">
              Every day, organizations transfer confidential files across public networks. Without cryptographic security, adversaries can intercept, alter, or forge documents with zero friction.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left max-w-3xl mx-auto pt-4">
              <div className="p-5 rounded-2xl bg-red-50 border border-red-200 space-y-1.5">
                <span className="text-red-800 font-mono text-xs font-bold">1. Eavesdropping</span>
                <p className="text-xs text-slate-700 font-sans">
                  Plaintext packets sniffed over routers and Wi-Fi expose confidential data.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                <span className="text-amber-800 font-mono text-xs font-bold">2. Man-in-the-Middle</span>
                <p className="text-xs text-slate-700 font-sans">
                  Attackers modify numbers, clauses, or payloads in transit undetected.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-purple-50 border border-purple-200 space-y-1.5">
                <span className="text-purple-800 font-mono text-xs font-bold">3. Identity Forgery</span>
                <p className="text-xs text-slate-700 font-sans">
                  Sender identity cannot be authenticated without non-repudiable signatures.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 2: AES ENCRYPTION */}
        {demoStep === 2 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-blue-100 border border-blue-300 text-blue-800 font-mono text-xs font-bold uppercase">
              PART 2 OF 7: PRACTICAL 3 · AES-256-GCM
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              Hardware-Accelerated AES File Encryption
            </h1>
            <p className="text-base text-slate-700 max-w-2xl mx-auto font-sans leading-relaxed">
              We generate a fresh random 256-bit symmetric key and a unique 96-bit IV. AES-GCM processes files at gigabit speeds with built-in authenticated integrity.
            </p>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 max-w-xl mx-auto space-y-4">
              <button
                onClick={runLiveAesEncrypt}
                disabled={isRunningAction}
                className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
              >
                <Lock className="w-4 h-4 text-blue-400" />
                <span>Execute Live AES-256-GCM Encryption</span>
              </button>

              {liveState.encryptedPackage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-mono text-xs text-left space-y-1">
                  <div className="flex items-center gap-1 font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 256-Bit AES Key & 96-Bit IV Generated!
                  </div>
                  <div className="text-[10px] text-slate-700 truncate">
                    Ciphertext: {liveState.encryptedPackage.payload.ciphertext.substring(0, 40)}...
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SLIDE 3: RSA KEY PROTECTION */}
        {demoStep === 3 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-purple-100 border border-purple-300 text-purple-800 font-mono text-xs font-bold uppercase">
              PART 3 OF 7: PRACTICAL 4 · RSA-OAEP KEY WRAPPING
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              Protecting the AES Key with RSA Public Key
            </h1>
            <p className="text-base text-slate-700 max-w-2xl mx-auto font-sans leading-relaxed">
              Why don't we encrypt the entire file with RSA? Because 2048-bit RSA can only hold 190 bytes. Instead, we wrap <em>only the 32-byte AES key</em> with the recipient's RSA public key!
            </p>

            <div className="p-6 rounded-2xl bg-slate-50 border border-purple-200 max-w-2xl mx-auto text-left font-mono text-xs space-y-3">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-600">Wrapping Cipher:</span>
                <span className="text-purple-800 font-bold">RSA-OAEP with SHA-256</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-600">Wrapped Key Size:</span>
                <span className="text-slate-900 font-bold">256 bytes (2048 bits)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Security Benefit:</span>
                <span className="text-blue-700 font-bold">Zero pre-shared secret required</span>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 4: SECURE ENCRYPTED PACKAGE */}
        {demoStep === 4 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 font-mono text-xs font-bold uppercase">
              PART 4 OF 7: SECURE ENVELOPE (.cgenc)
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              The Portable Encrypted Package
            </h1>
            <p className="text-base text-slate-700 max-w-2xl mx-auto font-sans leading-relaxed">
              All cryptographic components are bundled into an authenticated envelope containing metadata, IV, wrapped AES key, and ciphertext.
            </p>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 max-w-xl mx-auto text-left font-mono text-xs space-y-2 text-white shadow-inner">
              <div className="text-blue-400 font-bold">CIPHERGUARD_ENCRYPTED_PACKAGE Envelope Structure:</div>
              <pre className="text-[11px] text-blue-200 overflow-x-auto p-3 rounded bg-slate-950">
{`{
  "format": "CIPHERGUARD_ENCRYPTED_PACKAGE",
  "cryptography": {
    "symmetric": { "algorithm": "AES-GCM", "iv": "...", "tagLength": 128 },
    "asymmetric": { "algorithm": "RSA-OAEP", "wrappedAesKey": "..." }
  },
  "payload": { "ciphertext": "..." }
}`}
              </pre>
            </div>
          </div>
        )}

        {/* SLIDE 5: DECRYPTION */}
        {demoStep === 5 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 font-mono text-xs font-bold uppercase">
              PART 5 OF 7: DECRYPTION & INTEGRITY CHECK
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              RSA Unwrap + AES Authenticated Recovery
            </h1>
            <p className="text-base text-slate-700 max-w-2xl mx-auto font-sans leading-relaxed">
              The recipient uses their RSA private key to unwrap the AES key, then decrypts the file and verifies the 128-bit GHASH authentication tag.
            </p>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 max-w-xl mx-auto space-y-4">
              <button
                onClick={runLiveDecrypt}
                disabled={isRunningAction || !liveState.encryptedPackage}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>Execute Live RSA Unwrap & AES Decrypt</span>
              </button>

              {liveState.decryptedSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-mono text-xs text-left flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="font-bold">Bit-Exact Plaintext Restored! 128-bit Auth Tag Authenticated.</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SLIDE 6: DIGITAL SIGNATURE */}
        {demoStep === 6 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-purple-100 border border-purple-300 text-purple-800 font-mono text-xs font-bold uppercase">
              PART 6 OF 7: DIGITAL SIGNATURE (RSA-PSS)
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              Non-Repudiation & Authenticity
            </h1>
            <p className="text-base text-slate-700 max-w-2xl mx-auto font-sans leading-relaxed">
              Encryption guarantees confidentiality; digital signatures guarantee authenticity. RSA-PSS with SHA-256 and 32-byte salt proves the sender created the file.
            </p>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 max-w-xl mx-auto space-y-4">
              <button
                onClick={runLiveSign}
                disabled={isRunningAction}
                className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
              >
                <FileSignature className="w-4 h-4 text-purple-400" />
                <span>Execute Live RSA-PSS Signing & Verification</span>
              </button>

              {liveState.verifySuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-mono text-xs text-left flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="font-bold">Signature Mathematically Verified via crypto.subtle.verify!</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SLIDE 7: TAMPERING DEMO */}
        {demoStep === 7 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-200">
            <span className="px-3 py-1 rounded-full bg-red-100 border border-red-300 text-red-800 font-mono text-xs font-bold uppercase">
              PART 7 OF 7: ADVERSARIAL TAMPERING DEFENSE
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-sans tracking-tight">
              Instant Detection of Data Tampering
            </h1>
            <p className="text-base text-slate-700 max-w-2xl mx-auto font-sans leading-relaxed">
              What happens if a hacker alters even a single bit in the ciphertext during transmission? Watch AES-GCM's 128-bit authentication tag fail instantly.
            </p>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 max-w-xl mx-auto space-y-4">
              <button
                onClick={runLiveTamperDemo}
                disabled={isRunningAction}
                className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
              >
                <Bug className="w-4 h-4" />
                <span>Simulate 1-Bit Tamper & Trigger Decryption</span>
              </button>

              {liveState.tamperedVerifySuccess && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-950 font-mono text-xs text-left space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-red-800">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>AUTHENTICATION TAG MISMATCH (OPERATION ERROR)</span>
                  </div>
                  <p className="text-[11px] font-sans text-slate-700 leading-relaxed">
                    Browser Web Crypto Engine rejected the corrupt payload. Zero damaged data leaked. Tamper-resistance confirmed!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Presentation Control Dock */}
      <div className="flex items-center justify-between border-t border-white/10 pt-4 shrink-0 max-w-6xl mx-auto w-full">
        <button
          onClick={prevStep}
          disabled={demoStep === 1}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-mono text-white flex items-center gap-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed font-semibold"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Slide</span>
        </button>

        <span className="text-xs font-mono text-slate-300">
          Slide <strong className="text-white font-bold">{demoStep}</strong> of {totalSteps}
        </span>

        {demoStep < totalSteps ? (
          <button
            onClick={nextStep}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold font-mono text-xs uppercase flex items-center gap-2 shadow-md active:scale-95 transition-all"
          >
            <span>Next Slide</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => setIsDemoMode(false)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono text-xs uppercase flex items-center gap-2 shadow-md active:scale-95 transition-all"
          >
            <span>Finish Presentation</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
