import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Image, Film, Music } from 'lucide-react'

/**
 * File dropzone component for uploading images, videos, and audio files.
 */
export default function FileDropzone({
  accept,
  label = 'Drop files here',
  hint = 'or click to select',
  fileType = 'image', // 'image', 'video', or 'audio'
  onFileUploaded,
  onFileRemoved,
  uploadedFile = null,
  disabled = false,
  className = '',
}) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState(null)

  // Get the icon based on file type
  const getIcon = () => {
    switch (fileType) {
      case 'video':
        return <Film className="w-10 h-10 text-text-secondary" />
      case 'audio':
        return <Music className="w-10 h-10 text-text-secondary" />
      default:
        return <Image className="w-10 h-10 text-text-secondary" />
    }
  }

  const onDrop = useCallback(
    async (acceptedFiles) => {
      if (acceptedFiles.length === 0) return

      const file = acceptedFiles[0]
      setIsUploading(true)
      setError(null)
      setUploadProgress(0)

      try {
        const formData = new FormData()
        formData.append('file', file)

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.detail || 'Upload failed')
        }

        const data = await response.json()
        setUploadProgress(100)

        if (onFileUploaded) {
          onFileUploaded({
            ...data,
            localFile: file,
            previewUrl: URL.createObjectURL(file),
          })
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setIsUploading(false)
      }
    },
    [onFileUploaded]
  )

  const handleRemove = (e) => {
    e.stopPropagation()
    if (onFileRemoved) {
      onFileRemoved()
    }
    setError(null)
    setUploadProgress(0)
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple: false,
    disabled: disabled || isUploading,
  })

  // Render preview based on file type
  const renderPreview = () => {
    if (!uploadedFile) return null

    if (fileType === 'image') {
      return (
        <img
          src={uploadedFile.previewUrl}
          alt="Preview"
          className="w-full h-full object-contain rounded-xl"
        />
      )
    }

    if (fileType === 'video') {
      return (
        <video
          src={uploadedFile.previewUrl}
          className="w-full h-full object-contain rounded-xl"
          controls
        />
      )
    }

    if (fileType === 'audio') {
      return (
        <div className="flex flex-col items-center justify-center gap-3">
          <Music className="w-12 h-12 text-accent-primary" />
          <span className="text-sm text-text-primary truncate max-w-full px-4">
            {uploadedFile.original_filename}
          </span>
          <audio src={uploadedFile.previewUrl} controls className="w-full max-w-xs" />
        </div>
      )
    }
  }

  return (
    <div
      {...getRootProps()}
      className={`
        relative border-2 border-dashed rounded-2xl p-6 transition-all duration-300
        ${isDragActive ? 'border-accent-primary bg-accent-primary/10' : 'border-white/20 hover:border-white/40'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${error ? 'border-red-500/50' : ''}
        ${className}
      `}
    >
      <input {...getInputProps()} />

      {/* Uploading state */}
      {isUploading && (
        <div className="flex flex-col items-center justify-center h-40 gap-4">
          <div className="w-full max-w-xs bg-white/10 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full h-2 transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <span className="text-sm text-text-secondary">Uploading...</span>
        </div>
      )}

      {/* Preview state */}
      {!isUploading && uploadedFile && (
        <div className="relative h-40">
          {renderPreview()}
          <button
            onClick={handleRemove}
            className="absolute top-2 right-2 p-1.5 bg-red-500/20 hover:bg-red-500/40 rounded-lg transition-colors"
          >
            <X className="w-4 h-4 text-red-400" />
          </button>
        </div>
      )}

      {/* Default state */}
      {!isUploading && !uploadedFile && (
        <div className="flex flex-col items-center justify-center h-40 gap-3">
          {isDragActive ? (
            <>
              <Upload className="w-10 h-10 text-accent-primary" />
              <span className="text-sm text-accent-primary">Drop to upload</span>
            </>
          ) : (
            <>
              {getIcon()}
              <div className="text-center">
                <span className="text-sm text-text-primary">{label}</span>
                <p className="text-xs text-text-secondary mt-1">{hint}</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Error state */}
      {error && (
        <p className="absolute bottom-2 left-0 right-0 text-center text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
