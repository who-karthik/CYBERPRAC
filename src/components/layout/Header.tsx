import React from 'react';
import { 
  ShieldCheck, 
  Cpu, 
  Play, 
  Sparkles,
  Lock,
  KeyRound,
  ExternalLink
} from 'lucide-react';
import { useCrypto } from '../../context/CryptoContext';

interface HeaderProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ onNavigate }) => {
  const { keys, setIsDemoMode, setDemoStep } = useCrypto();

  const handleStartDemo = () => {
    setDemoStep(1);
    setIsDemoMode(true);
  };

  return (
    <header className="h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      {/* Left: Branding & Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-slate-900 text-base font-mono">
                CIPHER<span className="text-blue-600">GUARD</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                v2.4 HYBRID
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium">Hybrid Cryptographic Platform</p>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-2.5 pl-4 border-l border-slate-200">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            <Cpu className="w-3.5 h-3.5 text-emerald-600" />
            <span>100% Client-Side WebCrypto (Zero Server Storage)</span>
          </div>

          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-mono font-medium">
            <Lock className="w-3.5 h-3.5 text-blue-600" />
            <span>AES-256-GCM + RSA-OAEP</span>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Key Vault status badge */}
        <button
          onClick={() => onNavigate('keys')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-xs text-slate-700 transition-colors font-mono font-medium"
          title="Manage RSA Key Vault"
        >
          <KeyRound className="w-3.5 h-3.5 text-blue-600" />
          <span>Vault: <strong className="text-slate-900">{keys.length} Keys</strong></span>
        </button>

        {/* Practical Reference pill */}
        <button
          onClick={() => onNavigate('about')}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-700 hover:bg-indigo-100/80 transition-colors font-mono font-medium"
        >
          <span>Practicals 3 & 4</span>
          <ExternalLink className="w-3 h-3" />
        </button>

        {/* Live Demo Mode Highlight Button (Deep Navy with high contrast) */}
        <button
          onClick={handleStartDemo}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-bold transition-all shadow-sm active:scale-95"
        >
          <Play className="w-3.5 h-3.5 fill-blue-400 text-blue-400" />
          <span className="tracking-wide uppercase text-[11px]">Start Live Demo</span>
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        </button>
      </div>
    </header>
  );
};
