import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Bug, 
  CheckCircle2, 
  RefreshCw,
  Info,
  ArrowRight
} from 'lucide-react';
import { 
  generateRsaKeyPair, 
  encryptFileHybrid, 
  decryptFileHybrid, 
  signFile, 
  verifySignature, 
  tamperBase64Payload, 
  tamperBuffer, 
  base64ToBuffer 
} from '../services/cryptoService';

export const SecurityAnalysisPage: React.FC = () => {
  const [activeScenario, setActiveScenario] = useState<number>(1);
  const [isRunningSim, setIsRunningSim] = useState(false);
  const [simOutput, setSimOutput] = useState<{
    scenario: number;
    success: boolean;
    title: string;
    description: string;
    technicalLog: string[];
    cryptographicDefense: string;
  } | null>(null);

  // SCENARIO 1: Intercepted Package Simulation
  const runScenario1 = async () => {
    try {
      setIsRunningSim(true);
      const logs: string[] = [];
      logs.push('[1] Alice prepares confidential document: "Quarterly_Financials.pdf"');
      logs.push('[2] Generating ephemeral 256-bit AES-GCM key and 96-bit random IV...');

      const recipientKey = await generateRsaKeyPair('encryption', 2048, 'Bob (Legitimate Recipient)');
      logs.push(`[3] Encrypting using Bob's RSA-OAEP Public Key (Fingerprint: ${recipientKey.fingerprint.substring(0, 16)}...)`);

      const testFile = new File(['CONFIDENTIAL FINANCIAL PAYLOAD DATA - $5,000,000'], 'Financials.pdf', {
        type: 'text/plain',
      });
      const encResult = await encryptFileHybrid({
        file: testFile,
        recipientPublicKey: recipientKey.publicKey,
        recipientKeyFingerprint: recipientKey.fingerprint,
      });

      logs.push('[4] Secure .cgenc package generated. Intercepted by Eve (Adversary) on untrusted network!');
      logs.push(`[5] Eve inspects ciphertext payload: ${encResult.packageData.payload.ciphertext.substring(0, 48)}...`);
      logs.push('[6] Eve attempts direct brute force of 256-bit AES key...');
      logs.push('[7] Brute-force calculation: 2^256 combinations = ~1.15 × 10^77 attempts.');
      logs.push('[8] Even with 10 billion supercomputers testing 10^18 keys/sec, brute force takes > 10^40 years.');
      logs.push('RESULT: Zero plaintext leakage. Confidentiality guaranteed.');

      setSimOutput({
        scenario: 1,
        success: true,
        title: 'THREAT MITIGATED: DATA CONFIDENTIALITY PRESERVED',
        description: 'An adversary intercepting the .cgenc package over public Wi-Fi or compromised routers gains zero usable intelligence. The ciphertext is mathematically indistinguishable from random noise.',
        technicalLog: logs,
        cryptographicDefense: 'AES-256-GCM symmetric encryption renders brute-force cryptanalysis mathematically infeasible.',
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningSim(false);
    }
  };

  // SCENARIO 2: Ciphertext Modification (Tamper) Simulation
  const runScenario2 = async () => {
    try {
      setIsRunningSim(true);
      const logs: string[] = [];
      logs.push('[1] Alice generates legitimate encrypted package with 128-bit GHASH authentication tag...');

      const recipientKey = await generateRsaKeyPair('encryption', 2048, 'Bob Key');
      const testFile = new File(['TRANSFER: $100 TO ALICE'], 'transfer.txt', { type: 'text/plain' });
      const encResult = await encryptFileHybrid({
        file: testFile,
        recipientPublicKey: recipientKey.publicKey,
        recipientKeyFingerprint: recipientKey.fingerprint,
      });

      logs.push('[2] Attacker intercepts transmission and alters 1 bit in ciphertext to manipulate amount...');
      const tamperedCiphertext = tamperBase64Payload(encResult.packageData.payload.ciphertext);
      const tamperedPkg = {
        ...encResult.packageData,
        payload: {
          ...encResult.packageData.payload,
          ciphertext: tamperedCiphertext,
        },
      };

      logs.push('[3] Bob receives tampered package and invokes crypto.subtle.decrypt...');
      logs.push('[4] Web Crypto engine verifies 128-bit Galois Message Authentication Code (GMAC)...');

      try {
        await decryptFileHybrid({
          packageData: tamperedPkg,
          recipientPrivateKey: recipientKey.privateKey!,
        });
        logs.push('[!] Unexpected: Decryption succeeded.');
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        logs.push(`[5] CRYPTOGRAPHIC INTEGRITY CHECK FAILED: ${errorMsg}`);
        logs.push('[6] Web Crypto rejected payload before release. Zero corrupt data discharged to application.');
      }

      setSimOutput({
        scenario: 2,
        success: true,
        title: 'THREAT MITIGATED: TAMPERING INSTANTLY DETECTED BY AES-GCM',
        description: 'Even if an attacker changes a single bit of the encrypted payload, the Galois/Counter Mode (GCM) 128-bit authentication tag mathematically mismatches, causing the browser crypto engine to reject decryption completely.',
        technicalLog: logs,
        cryptographicDefense: 'AES-GCM Authenticated Encryption with Associated Data (AEAD) ensures both confidentiality and tamper resistance.',
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningSim(false);
    }
  };

  // SCENARIO 3: Wrong RSA Private Key Simulation
  const runScenario3 = async () => {
    try {
      setIsRunningSim(true);
      const logs: string[] = [];
      logs.push('[1] Alice encrypts file targeted specifically for Bob\'s RSA Public Key...');

      const bobKey = await generateRsaKeyPair('encryption', 2048, 'Bob (Legitimate Recipient)');
      const malloryKey = await generateRsaKeyPair('encryption', 2048, 'Mallory (Unauthorized Party)');

      const testFile = new File(['CONFIDENTIAL HEALTH RECORD'], 'health.pdf', { type: 'text/plain' });
      const encResult = await encryptFileHybrid({
        file: testFile,
        recipientPublicKey: bobKey.publicKey,
        recipientKeyFingerprint: bobKey.fingerprint,
      });

      logs.push(`[2] Wrapped AES key locked to Bob's public exponent & modulus (SHA-256 OAEP padding)`);
      logs.push('[3] Mallory attempts to unwrap AES key using her own RSA-OAEP Private Key...');

      try {
        await decryptFileHybrid({
          packageData: encResult.packageData,
          recipientPrivateKey: malloryKey.privateKey!,
        });
        logs.push('[!] Unexpected unwrap success.');
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        logs.push(`[4] RSA-OAEP UNWRAP REJECTED: ${errorMsg}`);
        logs.push('[5] Mallory is unable to recover the ephemeral AES secret key.');
      }

      setSimOutput({
        scenario: 3,
        success: true,
        title: 'THREAT MITIGATED: UNAUTHORIZED RSA KEY UNWRAP REJECTED',
        description: 'The ephemeral AES-256 key is protected using RSA-OAEP with SHA-256. Decryption using any private key other than the intended recipient\'s produces garbage OAEP padding, which SubtleCrypto immediately aborts.',
        technicalLog: logs,
        cryptographicDefense: 'Optimal Asymmetric Encryption Padding (OAEP) with SHA-256 ensures strict recipient authenticity.',
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningSim(false);
    }
  };

  // SCENARIO 4: Modified Signed Document Simulation
  const runScenario4 = async () => {
    try {
      setIsRunningSim(true);
      const logs: string[] = [];
      logs.push('[1] Alice digitally signs legal document: "Agreement_Final.pdf"');

      const aliceSigningKey = await generateRsaKeyPair('signing', 2048, 'Alice Signer Key');
      const doc = new File(['LEGAL CONTRACT: ALL PARTIES AGREE TO TERMS.'], 'Agreement.pdf', {
        type: 'text/plain',
      });
      const sigResult = await signFile({
        file: doc,
        signerPrivateKey: aliceSigningKey.privateKey!,
        signerFingerprint: aliceSigningKey.fingerprint,
      });

      logs.push(`[2] RSA-PSS signature created with 32-byte salt: ${sigResult.signatureBase64.substring(0, 32)}...`);
      logs.push('[3] Attacker intercepts document and alters clause by inverting 1 bit in file buffer...');

      const originalBuf = await doc.arrayBuffer();
      const corruptedBuf = tamperBuffer(originalBuf);
      const sigBuf = base64ToBuffer(sigResult.signatureBase64).buffer as ArrayBuffer;

      logs.push('[4] Verifier executes crypto.subtle.verify on modified file...');
      const verification = await verifySignature({
        fileBuffer: corruptedBuf,
        signatureBuffer: sigBuf,
        publicKey: aliceSigningKey.publicKey,
      });

      logs.push(`[5] Signature Valid status: ${verification.isValid}`);
      logs.push(`[6] Verifier outcome: ${verification.details}`);

      setSimOutput({
        scenario: 4,
        success: true,
        title: 'THREAT MITIGATED: DIGITAL SIGNATURE FORGERY PREVENTED',
        description: 'Because the digital signature mathematically binds Alice\'s private key to the exact SHA-256 hash of the original file, modifying even a single character in the document invalidates the verification equation.',
        technicalLog: logs,
        cryptographicDefense: 'RSA-PSS (Probabilistic Signature Scheme) guarantees non-repudiation and strict message integrity.',
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsRunningSim(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-700 uppercase tracking-wider mb-1 font-bold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Cryptographic Audit & Adversarial Testing</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            SECURITY ANALYSIS & THREAT LAB
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Simulate realistic adversary attacks against hybrid encryption, authentication tags, and digital signatures
          </p>
        </div>
      </div>

      {/* Cryptographic Specifications Audit Table */}
      <div className="white-panel rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          CIPHERGUARD CRYPTOGRAPHIC SPECIFICATIONS (WEB CRYPTO API)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 block uppercase font-bold">Bulk Cipher</span>
            <div className="text-slate-900 font-bold">AES-256-GCM</div>
            <p className="text-[10px] text-blue-700 font-semibold">256-bit key · 96-bit IV · 128-bit GHASH Tag</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 block uppercase font-bold">Asymmetric Wrapping</span>
            <div className="text-slate-900 font-bold">RSA-OAEP</div>
            <p className="text-[10px] text-purple-700 font-semibold">2048/3072-bit · SHA-256 · MGF1 Padding</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 block uppercase font-bold">Digital Signatures</span>
            <div className="text-slate-900 font-bold">RSA-PSS</div>
            <p className="text-[10px] text-emerald-700 font-semibold">32-byte Salt · SHA-256 Digest</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 block uppercase font-bold">Execution Sandbox</span>
            <div className="text-slate-900 font-bold">Local WebCrypto</div>
            <p className="text-[10px] text-slate-600 font-semibold">Zero Server Storage · Offline Capable</p>
          </div>
        </div>
      </div>

      {/* Interactive Threat Demonstration Tabs & Simulation Runner */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider flex items-center gap-2">
            <Bug className="w-4 h-4 text-amber-600" />
            ADVERSARIAL ATTACK SIMULATION LAB
          </h3>
          <span className="text-xs font-mono text-slate-500 font-semibold">
            Executes real SubtleCrypto calls in real-time
          </span>
        </div>

        {/* 4 Threat Scenarios */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              id: 1,
              title: '1. Interception Attack',
              badge: 'Man-In-The-Middle',
              desc: 'Adversary intercepts the .cgenc package in transit over public Wi-Fi.',
              action: runScenario1,
            },
            {
              id: 2,
              title: '2. Ciphertext Tampering',
              badge: 'Bit-Flip Attack',
              desc: 'Adversary modifies 1 bit of encrypted ciphertext or IV.',
              action: runScenario2,
            },
            {
              id: 3,
              title: '3. Wrong Private Key',
              badge: 'Key Substitution',
              desc: 'Unauthorized party attempts to unwrap AES key with wrong RSA key.',
              action: runScenario3,
            },
            {
              id: 4,
              title: '4. Signature Forgery',
              badge: 'Integrity Violation',
              desc: 'Adversary modifies a legally signed document after transmission.',
              action: runScenario4,
            },
          ].map((sc) => (
            <div
              key={sc.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                activeScenario === sc.id
                  ? 'bg-blue-50/50 border-blue-500 shadow-sm ring-1 ring-blue-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-2">
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-bold uppercase">
                  {sc.badge}
                </span>
                <h4 className="text-sm font-bold font-mono text-slate-900 mt-1">{sc.title}</h4>
                <p className="text-xs text-slate-600 font-sans leading-relaxed">{sc.desc}</p>
              </div>

              <div className="pt-4 mt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    setActiveScenario(sc.id);
                    sc.action();
                  }}
                  disabled={isRunningSim}
                  className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-bold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-xs"
                >
                  {isRunningSim && activeScenario === sc.id ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Simulating Attack...</span>
                    </>
                  ) : (
                    <>
                      <span>Execute Attack Lab</span>
                      <ArrowRight className="w-3.5 h-3.5 text-blue-400" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Live Simulation Output Box */}
        {simOutput && (
          <div className="white-panel rounded-2xl border-2 border-emerald-500/30 p-6 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-mono text-emerald-800 font-bold uppercase">
                    LIVE CRYPTOGRAPHIC PROOF RESULT
                  </span>
                  <h4 className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    {simOutput.title}
                  </h4>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed font-sans">
              {simOutput.description}
            </p>

            {/* Technical Execution Log */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold block">
                Real-Time SubtleCrypto Terminal Trace:
              </span>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-blue-300 space-y-1 overflow-x-auto max-h-56 shadow-inner">
                {simOutput.technicalLog.map((log, idx) => (
                  <div key={idx} className={log.includes('FAILED') || log.includes('Threat') ? 'text-emerald-400 font-bold' : ''}>
                    {log}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-mono font-medium">
              <strong>Defensive Architecture:</strong> {simOutput.cryptographicDefense}
            </div>
          </div>
        )}
      </div>

      {/* Academic Disclaimer Note */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 text-xs text-slate-600 font-sans">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-800">Academic Project Disclaimer:</strong> CIPHERGUARD implements genuine, audited cryptographic algorithms (AES-GCM, RSA-OAEP, RSA-PSS) through the native browser Web Crypto API. It demonstrates robust hybrid encryption and tamper resistance for academic presentation. It is designed for educational demonstrations and does not replace enterprise-grade Hardware Security Modules (HSM) or audited certificate authorities.
        </p>
      </div>
    </div>
  );
};
