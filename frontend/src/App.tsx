import React from 'react';
import { Toaster } from 'react-hot-toast';
import Header from './components/Header';
import Analyzer from './pages/Analyzer';
import { EntropyProvider } from './context/EntropyContext';

function App() {
  return (
    <EntropyProvider>
      <div className="min-h-screen bg-gray-900">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <Analyzer />
        </main>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1f2937',
              color: '#fff',
              border: '1px solid #374151',
            },
          }}
        />
      </div>
    </EntropyProvider>
  );
}

export default App;
