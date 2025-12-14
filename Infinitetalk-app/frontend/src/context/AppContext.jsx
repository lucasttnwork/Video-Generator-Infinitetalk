import { createContext, useContext, useState, useEffect } from 'react'
import { checkHealth, checkDependencies, getConfig } from '../api/client'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [systemStatus, setSystemStatus] = useState(null)
  const [dependencies, setDependencies] = useState(null)
  const [config, setConfig] = useState(null)
  const [currentJob, setCurrentJob] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Initialize app state
    const init = async () => {
      try {
        const [healthRes, depsRes, configRes] = await Promise.all([
          checkHealth(),
          checkDependencies(),
          getConfig().catch(() => ({ data: null })),
        ])

        setSystemStatus(healthRes.data)
        setDependencies(depsRes.data)
        setConfig(configRes.data)
      } catch (error) {
        console.error('Failed to initialize app:', error)
      } finally {
        setIsLoading(false)
      }
    }

    init()
  }, [])

  const refreshStatus = async () => {
    try {
      const [healthRes, depsRes] = await Promise.all([
        checkHealth(),
        checkDependencies(),
      ])
      setSystemStatus(healthRes.data)
      setDependencies(depsRes.data)
    } catch (error) {
      console.error('Failed to refresh status:', error)
    }
  }

  const value = {
    systemStatus,
    dependencies,
    config,
    setConfig,
    currentJob,
    setCurrentJob,
    isLoading,
    refreshStatus,
    isHealthy: systemStatus?.status === 'ok',
    hasMissingDeps: dependencies?.status === 'missing_deps',
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}

export default AppContext
