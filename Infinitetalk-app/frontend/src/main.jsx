import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'rgba(18, 18, 26, 0.95)',
            color: '#f0f0f5',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(24px)',
          },
          success: {
            iconTheme: {
              primary: '#22c55e',
              secondary: '#f0f0f5',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#f0f0f5',
            },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
)
