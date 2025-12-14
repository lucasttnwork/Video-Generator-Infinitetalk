import { useState, useEffect, useCallback } from 'react'

/**
 * Custom hook for Server-Sent Events (SSE) progress streaming.
 *
 * @param {string} endpoint - The SSE endpoint URL
 * @param {boolean} enabled - Whether to connect to the stream
 * @returns {Object} - { progress, status, error, data, close }
 */
export function useSSE(endpoint, enabled = false) {
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const [eventSource, setEventSource] = useState(null)

  const close = useCallback(() => {
    if (eventSource) {
      eventSource.close()
      setEventSource(null)
    }
  }, [eventSource])

  useEffect(() => {
    if (!enabled || !endpoint) {
      return
    }

    const es = new EventSource(`/api${endpoint}`)
    setEventSource(es)
    setStatus('connecting')
    setError(null)

    es.onopen = () => {
      setStatus('connected')
    }

    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data)

        if (parsed.progress !== undefined) {
          setProgress(parsed.progress)
        }

        if (parsed.status) {
          setStatus(parsed.status)
        }

        setData(parsed)

        // Auto-close on completion or error
        if (parsed.status === 'completed' || parsed.status === 'failed') {
          es.close()
          setEventSource(null)
        }
      } catch (e) {
        console.error('SSE parse error:', e)
      }
    }

    es.onerror = (event) => {
      console.error('SSE error:', event)
      setError('Connection lost')
      setStatus('error')
      es.close()
      setEventSource(null)
    }

    return () => {
      es.close()
    }
  }, [endpoint, enabled])

  return {
    progress,
    status,
    error,
    data,
    close,
    isConnected: status === 'connected',
    isComplete: status === 'completed',
    isFailed: status === 'failed',
  }
}

export default useSSE
