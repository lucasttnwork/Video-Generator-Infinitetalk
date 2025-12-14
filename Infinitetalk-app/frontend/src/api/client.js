import axios from 'axios'

const API_BASE_URL = '/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Health check
export const checkHealth = () => api.get('/health')

// Dependency check
export const checkDependencies = () => api.get('/deps/check')

// File upload
export const uploadFile = (file, onProgress) => {
  const formData = new FormData()
  formData.append('file', file)

  return api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        onProgress(percent)
      }
    },
  })
}

// Generation
export const startGeneration = (params) => api.post('/generate', params)
export const getGenerationStatus = (jobId) => api.get(`/generate/${jobId}/status`)
export const cancelGeneration = (jobId) => api.post(`/generate/${jobId}/cancel`)

// Post-processing
export const startInterpolation = (params) => api.post('/postprocess/interpolate', params)
export const startUpscale = (params) => api.post('/postprocess/upscale', params)
export const getPostprocessStatus = (jobId) => api.get(`/postprocess/${jobId}/status`)

// Pipeline
export const startPipeline = (params) => api.post('/pipeline/run', params)
export const getPipelineStatus = (jobId) => api.get(`/pipeline/${jobId}/status`)
export const cancelPipeline = (jobId) => api.post(`/pipeline/${jobId}/cancel`)

// Outputs
export const getOutputs = (params) => api.get('/outputs', { params })
export const getOutput = (id) => api.get(`/outputs/${id}`)
export const deleteOutput = (id) => api.delete(`/outputs/${id}`)
export const useOutputAsInput = (id) => api.post(`/outputs/${id}/use-as-input`)

// Jobs
export const getJobs = (params) => api.get('/jobs', { params })
export const getJob = (id) => api.get(`/jobs/${id}`)
export const getJobLogs = (id) => api.get(`/jobs/${id}/logs`)
export const retryJob = (id) => api.post(`/jobs/${id}/retry`)
export const deleteJob = (id) => api.delete(`/jobs/${id}`)

// Config
export const getConfig = () => api.get('/config')
export const updateConfig = (config) => api.put('/config', config)
export const cleanCache = () => api.post('/cache/clean')

// SSE Stream helper
export const createEventSource = (endpoint) => {
  return new EventSource(`${API_BASE_URL}${endpoint}`)
}

export default api
