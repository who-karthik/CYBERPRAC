import React, { useState } from 'react';
import { 
  KeyRound, 
  Plus, 
  Download, 
  Copy, 
  Trash2, 
  Eye, 
  EyeOff, 
  ShieldAlert, 
  Check, 
  FileKey, 
  Clock, 
  Fingerprint, 
  Upload, 
  RefreshCw,
  Info
} from 'lucide-react';
import { useCrypto } from '../context/CryptoContext';
import type { 
  StoredKey, 
  KeyPurpose 
} from '../types/crypto';
import { 
  importPublicKey, 
  importPrivateKey, 
  formatHexFingerprint 
} from '../services/cryptoService';
import { downloadBlob, formatDate } from '../utils/formatters';

export const KeyManagementPage: React.FC = () => {
  const { 
    keys, 
    createKeyPair, 
    deleteKey, 
    addKey, 
    addToast 
  } = useCrypto();

  // Generator form state
  const [keyName, setKeyName] = useState('');
  const [purpose, setPurpose] = useState<KeyPurpose>('encryption');
  const [keySize, setKeySize] = useState<2048 | 3072>(2048);
  const [isGenerating, setIsGenerating] = useState(false);

  // Import state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importPurpose, setImportPurpose] = useState<KeyPurpose>('encryption');
  const [importKeyType, setImportKeyType] = useState<'public' | 'private'>('public');
  const [importText, setImportText] = useState('');
  const [importName, setImportName] = useState('');

  // Selected Key Inspection state
  const [inspectKey, setInspectKey] = useState<StoredKey | null>(null);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsGenerating(true);
      const name = keyName.trim() || `${purpose === 'encryption' ? 'RSA-OAEP' : 'RSA-PSS'} (${keySize}-bit) Key`;
      await createKeyPair(purpose, keySize, name);
      setKeyName('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addToast(`Key generation failed: ${msg}`, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    addToast('Copied to clipboard', 'info');
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleDownloadKey = (key: StoredKey, type: 'public' | 'private', format: 'pem' | 'jwk') => {
    const isPublic = type === 'public';
    const filename = `${key.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${type}.${format === 'pem' ? 'pem' : 'json'}`;

    if (format === 'pem') {
      const content = isPublic ? key.publicKeyPem : key.privateKeyPem;
      if (!content) return;
      downloadBlob(content, filename, 'text/plain');
    } else {
      const content = isPublic ? key.publicKeyJwk : key.privateKeyJwk;
      if (!content) return;
      downloadBlob(JSON.stringify(content, null, 2), filename, 'application/json');
    }

    addToast(`Downloaded ${filename}`, 'info');
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importText.trim()) {
      addToast('Please paste a key string or upload a key file', 'warning');
      return;
    }

    try {
      if (importKeyType === 'public') {
        const { key, jwk, pem, fingerprint } = await importPublicKey(importText, importPurpose);
        const newStoredKey: StoredKey = {
          id: `key_${Date.now()}_imp`,
          name: importName.trim() || `Imported ${importPurpose === 'encryption' ? 'RSA-OAEP' : 'RSA-PSS'} Public Key`,
          purpose: importPurpose,
          algorithm: importPurpose === 'encryption' ? 'RSA-OAEP' : 'RSA-PSS',
          keySize: 2048,
          hash: 'SHA-256',
          createdAt: Date.now(),
          fingerprint,
          publicKey: key,
          publicKeyJwk: jwk,
          publicKeyPem: pem,
        };
        addKey(newStoredKey);
      } else {
        const { key, jwk, pem } = await importPrivateKey(importText, importPurpose);
        const newStoredKey: StoredKey = {
          id: `key_${Date.now()}_imp_priv`,
          name: importName.trim() || `Imported Private Key`,
          purpose: importPurpose,
          algorithm: importPurpose === 'encryption' ? 'RSA-OAEP' : 'RSA-PSS',
          keySize: 2048,
          hash: 'SHA-256',
          createdAt: Date.now(),
          fingerprint: 'Imported-Private-Key',
          publicKey: key,
          privateKey: key,
          privateKeyJwk: jwk,
          privateKeyPem: pem,
        };
        addKey(newStoredKey);
      }

      setIsImportModalOpen(false);
      setImportText('');
      setImportName('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addToast(`Import rejected: ${msg}`, 'error');
    }
  };

  const handleImportFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        setImportText((event.target?.result as string) || '');
        if (!importName) {
          setImportName(file.name.replace(/\.[^/.]+$/, ''));
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-700 uppercase tracking-wider mb-1 font-bold">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Public Key Infrastructure · Practical 4</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            RSA KEY MANAGEMENT VAULT
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Generate, import, export, and manage cryptographic RSA key pairs for encryption and digital signatures
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-mono text-slate-800 font-semibold flex items-center gap-2 transition-colors shadow-xs"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            <span>Import Key</span>
          </button>
        </div>
      </div>

      {/* Grid: Key Generator Form + Key Purpose Explainer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Key Generator */}
        <div className="white-panel rounded-2xl p-6 space-y-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
              GENERATE NEW RSA KEY PAIR
            </h3>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-mono text-slate-700 font-bold block mb-1.5">
                  Key Label / Identifier:
                </label>
                <input
                  type="text"
                  placeholder="e.g. Production Recipient Key"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 outline-none transition-colors shadow-xs font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-700 font-bold block mb-1.5">
                  Cryptographic Purpose:
                </label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value as KeyPurpose)}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 outline-none transition-colors shadow-xs font-medium"
                >
                  <option value="encryption">RSA-OAEP (File Encryption Key Protection)</option>
                  <option value="signing">RSA-PSS (Digital Signatures & Authentication)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-mono text-slate-700 font-bold block mb-1.5">
                  Modulus Size:
                </label>
                <select
                  value={keySize}
                  onChange={(e) => setKeySize(Number(e.target.value) as 2048 | 3072)}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 outline-none transition-colors shadow-xs font-medium"
                >
                  <option value={2048}>2048-bit (Standard Security)</option>
                  <option value={3072}>3072-bit (FIPS Military-Grade)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-700 font-bold block mb-1.5">
                  Hashing & Padding:
                </label>
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-700 font-medium">
                  SHA-256 with 65537 public exponent
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider font-mono flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>Computing Prime Modulus ({keySize}-bit)...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-blue-400" />
                    <span>Generate RSA Key Pair (Web Crypto API)</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Educational Note: Encryption vs Signing Separation */}
        <div className="white-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-purple-700 font-bold">
            <Info className="w-4 h-4" />
            <h4 className="text-xs font-bold font-mono tracking-wider text-slate-900">
              KEY PURPOSE SEPARATION
            </h4>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed font-sans">
            In modern cryptographic engineering, <strong>encryption keys must NEVER be reused for digital signatures</strong>:
          </p>

          <div className="space-y-2 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900">
              <span className="font-bold block text-blue-950">RSA-OAEP:</span>
              Encrypts secret AES keys using Optimal Asymmetric Encryption Padding.
            </div>

            <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-900">
              <span className="font-bold block text-purple-950">RSA-PSS:</span>
              Produces non-deterministic probabilistic signatures with random salt.
            </div>
          </div>
          <p className="text-[11px] text-slate-600">
            Reusing the same key pair for both functions exposes the system to Bleichenbacher and chosen-ciphertext signature oracle attacks.
          </p>
        </div>
      </div>

      {/* Stored Keys Roster Table */}
      <div className="white-panel rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileKey className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold font-mono text-slate-900 tracking-wider">
              ACTIVE KEYS IN LOCAL VAULT ({keys.length})
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-600 font-semibold">
            Stored in Local Browser Memory
          </span>
        </div>

        {keys.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-mono text-xs">
            No keys in vault. Use the generator above to create an RSA key pair.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {keys.map((key) => {
              const isEnc = key.purpose === 'encryption';
              const hasPrivate = !!key.privateKey;

              return (
                <div
                  key={key.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h4 className="text-sm font-bold text-slate-900 font-mono">{key.name}</h4>
                      <span
                        className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${
                          isEnc
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-purple-50 text-purple-800 border-purple-200'
                        }`}
                      >
                        {key.algorithm} ({key.keySize}-bit)
                      </span>

                      {hasPrivate ? (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                          Full Key Pair
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                          Public Key Only
                        </span>
                      )}

                      {key.isDefault && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">
                          Default Lab Key
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Fingerprint className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-800 font-medium">
                          {formatHexFingerprint(key.fingerprint, 8)}
                        </span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {formatDate(key.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setInspectKey(key);
                        setShowPrivateKey(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-mono text-slate-800 font-medium transition-colors shadow-xs"
                    >
                      Inspect / Export
                    </button>

                    <button
                      onClick={() => handleCopy(key.publicKeyPem || '', `pub_${key.id}`)}
                      className="p-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 transition-colors shadow-xs"
                      title="Copy Public Key PEM"
                    >
                      {copiedField === `pub_${key.id}` ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      onClick={() => deleteKey(key.id)}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors"
                      title="Delete Key from Vault"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* KEY INSPECTION / EXPORT MODAL */}
      {inspectKey && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold font-mono text-slate-900">
                  {inspectKey.name}
                </h3>
                <span className="text-xs font-mono text-blue-700 font-semibold">
                  {inspectKey.algorithm} ({inspectKey.keySize}-bit) · {inspectKey.purpose}
                </span>
              </div>
              <button
                onClick={() => setInspectKey(null)}
                className="text-slate-500 hover:text-slate-900 font-mono text-xs px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200"
              >
                Close ✕
              </button>
            </div>

            {/* Public Key Display */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-bold text-slate-800">
                  PUBLIC KEY (SPKI PEM):
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(inspectKey.publicKeyPem || '', 'modal_pub')}
                    className="text-xs font-mono text-blue-700 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Copy className="w-3 h-3" /> Copy PEM
                  </button>
                  <button
                    onClick={() => handleDownloadKey(inspectKey, 'public', 'pem')}
                    className="text-xs font-mono text-slate-700 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Download className="w-3 h-3" /> Download .pem
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                value={inspectKey.publicKeyPem || ''}
                rows={4}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 font-mono text-[11px] text-slate-900 select-all outline-none resize-none"
              />
            </div>

            {/* Private Key Display & Safety Warning */}
            {inspectKey.privateKeyPem && (
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold font-mono block text-red-950">
                      CRITICAL PRIVATE KEY SAFETY WARNING:
                    </span>
                    Never share or expose your private key. Anyone in possession of this key can unwrap and decrypt confidential files encrypted for this identity.
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-slate-800 flex items-center gap-2">
                    <span>PRIVATE KEY (PKCS#8 PEM):</span>
                    <button
                      onClick={() => setShowPrivateKey(!showPrivateKey)}
                      className="text-slate-500 hover:text-slate-900"
                      title={showPrivateKey ? 'Hide' : 'Reveal'}
                    >
                      {showPrivateKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </label>

                  {showPrivateKey && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(inspectKey.privateKeyPem || '', 'modal_priv')}
                        className="text-xs font-mono text-red-700 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                      <button
                        onClick={() => handleDownloadKey(inspectKey, 'private', 'pem')}
                        className="text-xs font-mono text-slate-700 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <Download className="w-3 h-3" /> Download .pem
                      </button>
                    </div>
                  )}
                </div>

                {showPrivateKey ? (
                  <textarea
                    readOnly
                    value={inspectKey.privateKeyPem || ''}
                    rows={4}
                    className="w-full bg-slate-50 border border-red-300 rounded-xl p-3 font-mono text-[11px] text-red-900 select-all outline-none resize-none font-medium"
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center font-mono text-xs text-slate-500">
                    •••••••••••••••• (Hidden for security. Click eye icon to reveal)
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IMPORT KEY MODAL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold font-mono text-slate-900">
                IMPORT EXISTING RSA KEY
              </h3>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-500 hover:text-slate-900 font-mono text-xs px-2 py-1 rounded bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono text-slate-700 font-bold block mb-1">
                  Key Name / Label:
                </label>
                <input
                  type="text"
                  placeholder="e.g. Partner Lab Public Key"
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-mono text-slate-700 font-bold block mb-1">
                    Key Type:
                  </label>
                  <select
                    value={importKeyType}
                    onChange={(e) => setImportKeyType(e.target.value as 'public' | 'private')}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none font-medium"
                  >
                    <option value="public">Public Key (SPKI / JWK)</option>
                    <option value="private">Private Key (PKCS#8 / JWK)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-700 font-bold block mb-1">
                    Purpose:
                  </label>
                  <select
                    value={importPurpose}
                    onChange={(e) => setImportPurpose(e.target.value as KeyPurpose)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none font-medium"
                  >
                    <option value="encryption">RSA-OAEP (Encryption)</option>
                    <option value="signing">RSA-PSS (Signing)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-mono text-slate-700 font-bold">
                    Paste PEM or JWK JSON:
                  </label>
                  <label className="text-xs font-mono text-blue-700 hover:underline cursor-pointer font-bold">
                    Upload .pem / .json
                    <input
                      type="file"
                      accept=".pem,.json,.txt"
                      className="hidden"
                      onChange={handleImportFileUpload}
                    />
                  </label>
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={6}
                  placeholder="-----BEGIN PUBLIC KEY-----&#10;...&#10;-----END PUBLIC KEY-----"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 font-mono text-xs text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-mono text-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold font-mono text-xs uppercase shadow-xs"
                >
                  Import Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
