import React, { useState, useCallback } from 'react';
import Editor from './components/Editor';
import { Toast } from './components/Toast';

const App: React.FC = () => {
  const [draft, setDraft] = useState<string>('');
  const [toast, setToast] = useState<{ message: string, id: number } | null>(null);
  const [isRefining, setIsRefining] = useState<boolean>(false);

  const showToast = useCallback((message: string) => {
    setToast({ message, id: Date.now() });
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col">
       {toast && <Toast key={toast.id} message={toast.message} onClose={() => setToast(null)} />}
      <header className="bg-gray-900/80 backdrop-blur-sm sticky top-0 z-20 border-b border-gray-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-purple-400">
                  <path d="M12 4V20M8 8L4 12L8 16M16 8L20 12L16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-2xl font-bold text-white tracking-wider">Echo</h1>
                 <span className="text-xs font-mono text-purple-400/80 tracking-widest hidden sm:block">WRITING PARTNER</span>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-grow container mx-auto p-4 sm:p-6 lg:p-8 flex flex-col">
        <Editor 
            draft={draft}
            setDraft={setDraft}
            isRefining={isRefining}
            setIsRefining={setIsRefining}
            showToast={showToast}
        />
      </main>
    </div>
  );
};

export default App;
