import React, { useState } from 'react';
import { CryptoProvider } from './context/CryptoContext';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ToastContainer } from './components/common/ToastContainer';
import { DemoModal } from './components/presentation/DemoModal';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { EncryptionPage } from './pages/EncryptionPage';
import { DecryptionPage } from './pages/DecryptionPage';
import { KeyManagementPage } from './pages/KeyManagementPage';
import { DigitalSignaturePage } from './pages/DigitalSignaturePage';
import { LearningCenterPage } from './pages/LearningCenterPage';
import { SecurityAnalysisPage } from './pages/SecurityAnalysisPage';
import { AboutPage } from './pages/AboutPage';

export const AppContent: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans selection:bg-blue-600/20 selection:text-blue-900">
      {/* Top Header */}
      <Header currentTab={currentTab} onNavigate={setCurrentTab} />

      {/* Main Container with Sidebar + Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar currentTab={currentTab} onNavigate={setCurrentTab} />

        {/* Dynamic Page Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-[#F8FAFC]">
          {currentTab === 'dashboard' && <DashboardPage onNavigate={setCurrentTab} />}
          {currentTab === 'encrypt' && <EncryptionPage onNavigate={setCurrentTab} />}
          {currentTab === 'decrypt' && <DecryptionPage onNavigate={setCurrentTab} />}
          {currentTab === 'keys' && <KeyManagementPage />}
          {currentTab === 'signature' && <DigitalSignaturePage />}
          {currentTab === 'learn' && <LearningCenterPage />}
          {currentTab === 'security' && <SecurityAnalysisPage />}
          {currentTab === 'about' && <AboutPage />}
        </main>
      </div>

      {/* Global Toast Notifications */}
      <ToastContainer />

      {/* Live Presentation Demo Modal */}
      <DemoModal />
    </div>
  );
};

export function App() {
  return (
    <CryptoProvider>
      <AppContent />
    </CryptoProvider>
  );
}

export default App;
