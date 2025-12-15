#!/usr/bin/env python
"""Update App.jsx with GenerateTab."""

app_content = '''import { useState, useEffect } from 'react'

// Tab components
import GenerateTab from './components/generate/GenerateTab'
// import PostProcessTab from './components/postprocess/PostProcessTab'
// import PipelineTab from './components/pipeline/PipelineTab'
// import HistoryTab from './components/history/HistoryTab'

function App() {
  const [activeTab, setActiveTab] = useState('generate')
  const [systemStatus, setSystemStatus] = useState(null)

  useEffect(() => {
    // Check system health on load
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setSystemStatus(data))
      .catch((err) => console.error('Health check failed:', err))
  }, [])

  // Render tab content based on active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'generate':
        return <GenerateTab />
      case 'postprocess':
        return (
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
            <h2 className="text-xl font-semibold mb-4">Post-Process</h2>
            <p className="text-text-secondary">
              This tab will contain the post-process functionality.
            </p>
          </div>
        )
      case 'pipeline':
        return (
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
            <h2 className="text-xl font-semibold mb-4">Pipeline</h2>
            <p className="text-text-secondary">
              This tab will contain the pipeline functionality.
            </p>
          </div>
        )
      case 'history':
        return (
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
            <h2 className="text-xl font-semibold mb-4">History</h2>
            <p className="text-text-secondary">
              This tab will contain the history functionality.
            </p>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col">
      {/* Header */}
      <header className="border-b border-border-glass bg-bg-secondary/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-gradient flex items-center justify-center">
                <span className="text-white font-bold text-lg">IT</span>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-text-primary">InfiniteTalk Studio</h1>
                <p className="text-xs text-text-secondary">AI Video Generation Suite</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {systemStatus && (
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${systemStatus.status === 'ok' ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="text-sm text-text-secondary">{systemStatus.gpu}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="border-b border-border-glass bg-bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 p-1">
            {['generate', 'postprocess', 'pipeline', 'history'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                  activeTab === tab
                    ? 'bg-white/10 text-white'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
              >
                {tab === 'postprocess' ? 'Post-Process' : tab}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {renderTabContent()}
      </main>

      {/* Footer */}
      <footer className="border-t border-border-glass bg-bg-secondary/50 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs text-text-secondary text-center">
            InfiniteTalk 3080 Studio v0.1.0 - Optimized for RTX 3080 (10GB VRAM)
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
'''

with open('frontend/src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(app_content)

print("App.jsx updated successfully")
