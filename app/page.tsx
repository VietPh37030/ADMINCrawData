"use client";

import { useState } from 'react';
import Dashboard from './components/Dashboard';
import ApiDocs from './components/ApiDocs';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'docs'>('dashboard');

  return (
    <main className="min-h-screen">
      {/* Navigation Tabs */}
      <nav className="border-b border-white/20 px-4">
        <div className="max-w-7xl mx-auto flex gap-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-3 font-medium text-sm transition-all border-b-2 ${activeTab === 'dashboard'
                ? 'border-white text-white'
                : 'border-transparent text-white/50 hover:text-white/80'
              }`}
          >
            📊 Dashboard
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            className={`px-4 py-3 font-medium text-sm transition-all border-b-2 ${activeTab === 'docs'
                ? 'border-white text-white'
                : 'border-transparent text-white/50 hover:text-white/80'
              }`}
          >
            📚 Tài Liệu API
          </button>
        </div>
      </nav>

      {/* Content */}
      {activeTab === 'dashboard' ? <Dashboard /> : <ApiDocs />}
    </main>
  );
}
