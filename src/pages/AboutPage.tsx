import React, { useState } from 'react';
import { 
  BookOpenCheck, 
  GraduationCap, 
  Save 
} from 'lucide-react';
import { useCrypto } from '../context/CryptoContext';

interface StudentProfile {
  studentName: string;
  rollNumber: string;
  className: string;
  department: string;
  collegeName: string;
  subjectName: string;
  facultyName: string;
}

const DEFAULT_PROFILE: StudentProfile = {
  studentName: '[Student Name / Team Members]',
  rollNumber: '[Roll Number / PRN]',
  className: 'B.Tech / B.E. Final Year',
  department: 'Department of Computer Science & Cybersecurity',
  collegeName: '[Your College / University Name]',
  subjectName: 'Information & Network Security / Cryptography Lab',
  facultyName: '[Professor / Faculty Guide Name]',
};

export const AboutPage: React.FC = () => {
  const { addToast } = useCrypto();

  const [profile, setProfile] = useState<StudentProfile>(() => {
    const saved = localStorage.getItem('cipherguard_student_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  });

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<StudentProfile>(profile);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile(formData);
    localStorage.setItem('cipherguard_student_profile', JSON.stringify(formData));
    setIsEditing(false);
    addToast('Academic presentation details updated successfully!', 'success');
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-700 uppercase tracking-wider mb-1 font-bold">
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Academic Project Syllabus & Lab Record</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            SECURE FILE ENCRYPTION USING AES & RSA
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Integrated Academic Cybersecurity Implementation combining Symmetric (AES) and Public Key (RSA) Cryptography
          </p>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-mono text-slate-800 font-semibold flex items-center gap-2 transition-colors shadow-xs"
        >
          <span>{isEditing ? 'Cancel Edit' : 'Edit College & Student Info'}</span>
        </button>
      </div>

      {/* Editable Student Credentials Card */}
      <div className="white-panel rounded-2xl border-2 border-blue-500/30 p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-mono text-slate-900">
                PROJECT METADATA & CANDIDATE DETAILS
              </h3>
              <p className="text-xs text-slate-600">
                Official laboratory demonstration credentials
              </p>
            </div>
          </div>
        </div>

        {!isEditing ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 font-mono text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Student / Author</span>
              <div className="text-slate-900 font-bold text-sm">{profile.studentName}</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Roll No / PRN</span>
              <div className="text-blue-700 font-bold text-sm">{profile.rollNumber}</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Class & Year</span>
              <div className="text-slate-900 font-bold">{profile.className}</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Department</span>
              <div className="text-slate-900 font-bold">{profile.department}</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">College / Institution</span>
              <div className="text-purple-700 font-bold">{profile.collegeName}</div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Faculty Guide</span>
              <div className="text-emerald-700 font-bold">{profile.facultyName}</div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
              <div>
                <label className="text-slate-700 font-bold block mb-1">Student / Author Name(s):</label>
                <input
                  type="text"
                  value={formData.studentName}
                  onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Roll Number / PRN:</label>
                <input
                  type="text"
                  value={formData.rollNumber}
                  onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Class / Year:</label>
                <input
                  type="text"
                  value={formData.className}
                  onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Department:</label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">College / Institution:</label>
                <input
                  type="text"
                  value={formData.collegeName}
                  onChange={(e) => setFormData({ ...formData, collegeName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 font-bold block mb-1">Faculty Guide:</label>
                <input
                  type="text"
                  value={formData.facultyName}
                  onChange={(e) => setFormData({ ...formData, facultyName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 outline-none focus:border-blue-600 font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold font-mono text-xs flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-4 h-4 text-blue-400" /> Save Details
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Practical Syllabus Mapping Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PRACTICAL 3 */}
        <div className="white-panel rounded-2xl border-l-4 border-l-blue-600 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200 font-bold uppercase">
              LAB PRACTICAL 03
            </span>
            <span className="text-xs font-mono text-slate-500 font-semibold">Symmetric Cryptography</span>
          </div>

          <h3 className="text-base font-bold font-mono text-slate-900">
            Implementation of Symmetric Key Cryptography (AES)
          </h3>

          <div className="space-y-2 text-xs text-slate-700 font-sans leading-relaxed">
            <p>
              <strong>Aim:</strong> To design and implement the Advanced Encryption Standard (AES) algorithm with authenticated Galois/Counter Mode (GCM) for high-throughput confidential file processing.
            </p>
            <p>
              <strong>Key Accomplishments:</strong>
            </p>
            <ul className="space-y-1 text-slate-700 text-xs font-mono">
              <li>• Real 256-bit AES-GCM key generation via Web Crypto SubtleCrypto.</li>
              <li>• 96-bit cryptographically secure Initialization Vector (IV) generation.</li>
              <li>• Generation and authentication of 128-bit GHASH authentication tags.</li>
            </ul>
          </div>
        </div>

        {/* PRACTICAL 4 */}
        <div className="white-panel rounded-2xl border-l-4 border-l-purple-600 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 font-bold uppercase">
              LAB PRACTICAL 04
            </span>
            <span className="text-xs font-mono text-slate-500 font-semibold">Asymmetric Cryptography</span>
          </div>

          <h3 className="text-base font-bold font-mono text-slate-900">
            Implementation of Public Key Cryptography (RSA)
          </h3>

          <div className="space-y-2 text-xs text-slate-700 font-sans leading-relaxed">
            <p>
              <strong>Aim:</strong> To implement the RSA asymmetric algorithm for key exchange (RSA-OAEP) and digital signatures (RSA-PSS) with SHA-256 hashing.
            </p>
            <p>
              <strong>Key Accomplishments:</strong>
            </p>
            <ul className="space-y-1 text-slate-700 text-xs font-mono">
              <li>• Prime modulus generation ($p, q$) with 2048/3072-bit keys and 65537 public exponent.</li>
              <li>• RSA-OAEP wrapping of symmetric AES keys, solving key distribution.</li>
              <li>• RSA-PSS digital signatures providing mathematical non-repudiation.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Project Objectives & Learning Outcomes */}
      <div className="white-panel rounded-2xl p-6 md:p-8 space-y-6">
        <h3 className="text-base font-bold font-mono text-slate-900">
          PROJECT OBJECTIVES & LEARNING OUTCOMES
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-700 font-sans leading-relaxed">
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 font-mono text-sm">Objectives:</h4>
            <ul className="space-y-1.5 list-disc list-inside text-slate-600">
              <li>Eliminate pre-shared secret vulnerabilities in symmetric encryption using RSA key encapsulation.</li>
              <li>Deliver a zero-knowledge local client architecture that guarantees files never leave the browser.</li>
              <li>Provide mathematical tamper detection through authenticated tags and digital signatures.</li>
              <li>Educate viewers on the mathematical tradeoffs between symmetric and asymmetric ciphers.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 font-mono text-sm">Learning Outcomes:</h4>
            <ul className="space-y-1.5 list-disc list-inside text-slate-600">
              <li>Mastery of Web Crypto API (SubtleCrypto) in modern web applications.</li>
              <li>Understanding why RSA cannot directly encrypt large data streams due to modulus limits.</li>
              <li>Practical experience handling SPKI, PKCS#8, PEM, and JWK cryptographic key representations.</li>
              <li>Hands-on defense against ciphertext tampering and signature forgery attacks.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
