import React from 'react';
import { 
  LayoutDashboard, 
  Lock, 
  Unlock, 
  KeyRound, 
  FileSignature, 
  GraduationCap, 
  ShieldAlert, 
  BookOpenCheck,
  Zap,
  Code2
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onNavigate }) => {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Overview Dashboard',
      description: 'System metrics & architecture',
      icon: LayoutDashboard,
      badge: 'Hub',
    },
    {
      id: 'encrypt',
      label: 'File Encryption',
      description: 'AES-256 + RSA-OAEP Wrap',
      icon: Lock,
      badge: 'Core',
    },
    {
      id: 'decrypt',
      label: 'File Decryption',
      description: 'RSA Unwrap + AES Decrypt',
      icon: Unlock,
      badge: 'Auth',
    },
    {
      id: 'keys',
      label: 'Key Management',
      description: 'RSA-OAEP & RSA-PSS Vault',
      icon: KeyRound,
      badge: 'PKI',
    },
    {
      id: 'signature',
      label: 'Digital Signature',
      description: 'RSA-PSS Signing & Verify',
      icon: FileSignature,
      badge: 'Integrity',
    },
    {
      id: 'learn',
      label: 'Learning Center',
      description: 'Interactive Crypto Visualizer',
      icon: GraduationCap,
      badge: 'Edu',
    },
    {
      id: 'security',
      label: 'Security Analysis',
      description: 'Threat Lab & Tamper Sandbox',
      icon: ShieldAlert,
      badge: 'Audit',
    },
    {
      id: 'about',
      label: 'About Practical Project',
      description: 'Practicals 3 & 4 Academic Docs',
      icon: BookOpenCheck,
      badge: 'Academic',
    },
  ];

  return (
    <aside className="w-72 border-r border-slate-200 bg-white flex flex-col h-[calc(100vh-4rem)] sticky top-16 select-none shrink-0">
      {/* Navigation Links */}
      <div className="flex-1 py-5 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] uppercase font-mono font-bold tracking-wider text-slate-600">
          Cryptographic Operations
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all duration-150 flex items-center gap-3 relative group ${
                isActive
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div
                className={`p-2 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200 group-hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold tracking-tight truncate ${isActive ? 'text-white' : 'text-slate-800'}`}>
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className={`text-[11px] truncate mt-0.5 ${isActive ? 'text-slate-300' : 'text-slate-600'}`}>
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Footer Info Box */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70">
        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-slate-800 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-blue-600" />
              Hybrid Engine Status
            </span>
            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-bold">
              OPTIMAL
            </span>
          </div>

          <div className="space-y-1 text-[11px] font-mono text-slate-600">
            <div className="flex justify-between">
              <span>Symmetric:</span>
              <span className="text-slate-900 font-semibold">AES-256-GCM (96b IV)</span>
            </div>
            <div className="flex justify-between">
              <span>Asymmetric:</span>
              <span className="text-slate-900 font-semibold">RSA-OAEP-SHA256</span>
            </div>
            <div className="flex justify-between">
              <span>Signatures:</span>
              <span className="text-slate-900 font-semibold">RSA-PSS-SHA256</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600 font-mono">
            <span className="flex items-center gap-1">
              <Code2 className="w-3.5 h-3.5 text-blue-600" /> Web Crypto API
            </span>
            <span className="text-emerald-700 font-semibold">Zero Leakage</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
