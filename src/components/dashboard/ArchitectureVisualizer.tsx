import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Lock, 
  Key, 
  ShieldCheck, 
  FileCheck, 
  ArrowRight, 
  Play, 
  RotateCcw,
  Sparkles,
  Info
} from 'lucide-react';

interface StageInfo {
  id: number;
  title: string;
  badge: string;
  badgeColor: string;
  icon: React.ElementType;
  description: string;
  cryptoDetail: string;
  payloadType: string;
}

const STAGES: StageInfo[] = [
  {
    id: 1,
    title: 'Plaintext Original File',
    badge: 'Source Data',
    badgeColor: 'text-slate-700 border-slate-300 bg-slate-100',
    icon: FileText,
    description: 'Any file format (PDF, DOCX, TXT, JPG, MP4, ZIP) of arbitrary size is loaded locally into browser memory.',
    cryptoDetail: 'MIME metadata & SHA-256 digest are computed for subsequent integrity verification.',
    payloadType: 'Plaintext Stream (Arbitrary Size)',
  },
  {
    id: 2,
    title: 'AES-256-GCM Encryption',
    badge: 'Symmetric Stream',
    badgeColor: 'text-blue-800 border-blue-200 bg-blue-50',
    icon: Lock,
    description: 'A 256-bit ephemeral secret key and unique 96-bit IV encrypt the file data using hardware acceleration.',
    cryptoDetail: 'Produces ciphertext + 128-bit GHASH authentication tag for tamper resistance.',
    payloadType: 'AES-GCM Ciphertext (Confidentiality + Tag)',
  },
  {
    id: 3,
    title: 'RSA-OAEP Key Protection',
    badge: 'Asymmetric Wrapping',
    badgeColor: 'text-purple-800 border-purple-200 bg-purple-50',
    icon: Key,
    description: "The 32-byte AES key is encrypted using the Recipient's 2048/3072-bit RSA Public Key.",
    cryptoDetail: 'Optimal Asymmetric Encryption Padding (OAEP) with SHA-256 prevents chosen-ciphertext attacks.',
    payloadType: 'Wrapped AES Key (256/384 bytes)',
  },
  {
    id: 4,
    title: 'Secure .cgenc Package',
    badge: 'Standard Envelope',
    badgeColor: 'text-emerald-800 border-emerald-200 bg-emerald-50',
    icon: ShieldCheck,
    description: 'Ciphertext, 96-bit IV, wrapped AES key, and file metadata are bundled into an authenticated package.',
    cryptoDetail: 'Can be transmitted over untrusted channels without exposing the encryption key or payload.',
    payloadType: 'Standard Encrypted Envelope (.cgenc)',
  },
  {
    id: 5,
    title: 'RSA Private Key Unwrap',
    badge: 'Recipient Decryption',
    badgeColor: 'text-purple-800 border-purple-200 bg-purple-50',
    icon: Key,
    description: "Only the legitimate recipient with the matching RSA Private Key can unwrap the 256-bit AES secret key.",
    cryptoDetail: 'Wrong private key causes immediate cryptographic unwrap failure (OperationError).',
    payloadType: 'Recovered 256-bit AES Key',
  },
  {
    id: 6,
    title: 'AES Decrypt & Tag Auth',
    badge: 'Integrity Check',
    badgeColor: 'text-blue-800 border-blue-200 bg-blue-50',
    icon: FileCheck,
    description: 'The recovered AES key decrypts the file and verifies the 128-bit authentication tag.',
    cryptoDetail: 'If even a single bit of ciphertext or IV was altered, decryption halts and rejects output.',
    payloadType: 'Original File Restored (Bit-Exact)',
  },
];

export const ArchitectureVisualizer: React.FC = () => {
  const [activeStage, setActiveStage] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev >= 6 ? 1 : prev + 1));
    }, 3000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const currentStage = STAGES[activeStage - 1];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative overflow-hidden">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold font-mono tracking-wider text-slate-900">
              HYBRID CRYPTOGRAPHIC PIPELINE FLOW
            </h3>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Real-time visual demonstration of data flow across symmetric & asymmetric boundaries
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 border transition-all ${
              isPlaying
                ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Play className={`w-3.5 h-3.5 ${isPlaying ? 'fill-blue-600 text-blue-600' : ''}`} />
            <span>{isPlaying ? 'Auto-Flowing' : 'Paused'}</span>
          </button>

          <button
            onClick={() => setActiveStage(1)}
            className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
            title="Reset Pipeline Flow"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive 6-Stage Flowchart Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {STAGES.map((stage) => {
          const Icon = stage.icon;
          const isCurrent = stage.id === activeStage;
          const isPassed = stage.id < activeStage;

          return (
            <button
              key={stage.id}
              onClick={() => {
                setActiveStage(stage.id);
                setIsPlaying(false);
              }}
              className={`p-3.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                isCurrent
                  ? 'bg-blue-50/70 border-blue-500 shadow-sm ring-2 ring-blue-500/20'
                  : isPassed
                  ? 'bg-slate-50/80 border-slate-200 text-slate-700 hover:border-slate-300'
                  : 'bg-white border-slate-200 text-slate-400 opacity-70 hover:opacity-100 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-[10px] font-bold ${
                      isCurrent
                        ? 'bg-slate-900 text-white'
                        : isPassed
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    0{stage.id}
                  </span>
                  <Icon
                    className={`w-4 h-4 ${
                      isCurrent ? 'text-blue-600' : isPassed ? 'text-slate-600' : 'text-slate-400'
                    }`}
                  />
                </div>
                <h4
                  className={`text-xs font-bold font-mono tracking-tight line-clamp-1 ${
                    isCurrent ? 'text-slate-900' : 'text-slate-700'
                  }`}
                >
                  {stage.title}
                </h4>
              </div>

              <div className="mt-3">
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded border inline-block ${stage.badgeColor}`}
                >
                  {stage.badge}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Stage Deep-Dive Card */}
      <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0 text-blue-600">
            <currentStage.icon className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-blue-700">
                STAGE 0{currentStage.id} OF 06:
              </span>
              <h4 className="text-sm font-bold text-slate-900 tracking-wide font-mono">
                {currentStage.title}
              </h4>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${currentStage.badgeColor}`}
              >
                {currentStage.badge}
              </span>
            </div>
            <p className="text-xs text-slate-700 max-w-2xl leading-relaxed">
              {currentStage.description}
            </p>
            <div className="flex items-center gap-2 text-[11px] text-purple-700 font-mono pt-1">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>{currentStage.cryptoDetail}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-200">
          <div className="text-right">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
              Active Payload
            </span>
            <span className="text-xs font-mono text-slate-900 font-bold">
              {currentStage.payloadType}
            </span>
          </div>
          <button
            onClick={() => setActiveStage((prev) => (prev >= 6 ? 1 : prev + 1))}
            className="p-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors shadow-xs"
            title="Next Step"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
