import { useState } from 'react'
import { Sparkles, Play, Check, Circle, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import FileDropzone from '../ui/FileDropzone'

/**
 * Pipeline tab component for full end-to-end generation + post-processing.
 */
export default function PipelineTab() {
  // Input type: 'i2v' or 'v2v'
  const [inputType, setInputType] = useState('i2v')

  // Uploaded files
  const [imageFile, setImageFile] = useState(null)
  const [audioFiles, setAudioFiles] = useState([{ id: 1, file: null }])

  // Prompt
  const [prompt, setPrompt] = useState('')

  // Generation parameters (collapsed by default)
  const [showParams, setShowParams] = useState(false)
  const [params, setParams] = useState({
    sampleSteps: 40,
    motionFrame: 9,
    textGuideScale: 5.0,
    audioGuideScale: 4.0,
    maxFrames: 1000,
    lowVram: true,
    seed: '',
  })

  // Final output settings
  const [targetFps, setTargetFps] = useState('2x') // '2x', 'keep'
  const [targetResolution, setTargetResolution] = useState('720p') // '480p', '720p', '1080p'

  // Pipeline state
  const [isRunning, setIsRunning] = useState(false)
  const [currentStage, setCurrentStage] = useState(null) // 'generate', 'interpolate', 'upscale'
  const [completedStages, setCompletedStages] = useState([])
  const [progress, setProgress] = useState(0)
  const [intermediateFiles, setIntermediateFiles] = useState({})

  // Handle image/video upload
  const handleImageUploaded = (file) => setImageFile(file)
  const handleImageRemoved = () => setImageFile(null)

  // Handle audio upload
  const handleAudioUploaded = (index, file) => {
    const newAudioFiles = [...audioFiles]
    newAudioFiles[index] = { ...newAudioFiles[index], file }
    setAudioFiles(newAudioFiles)
  }

  const handleAudioRemoved = (index) => {
    const newAudioFiles = [...audioFiles]
    newAudioFiles[index] = { ...newAudioFiles[index], file: null }
    setAudioFiles(newAudioFiles)
  }

  // Add/remove audio tracks
  const addAudioTrack = () => {
    const newId = Math.max(...audioFiles.map((a) => a.id)) + 1
    setAudioFiles([...audioFiles, { id: newId, file: null }])
  }

  const removeAudioTrack = (index) => {
    if (audioFiles.length > 1) {
      setAudioFiles(audioFiles.filter((_, i) => i !== index))
    }
  }

  // Update parameter
  const updateParam = (key, value) => {
    setParams((prev) => ({ ...prev, [key]: value }))
  }

  // Get accept types for dropzone
  const getImageAccept = () => {
    if (inputType === 'i2v') {
      return { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }
    }
    return { 'video/*': ['.mp4', '.mov', '.avi', '.webm'] }
  }

  // Pipeline stages
  const stages = [
    { id: 'generate', label: 'Generate' },
    { id: 'interpolate', label: 'Interpolate' },
    { id: 'upscale', label: 'Upscale' },
  ]

  // Run full pipeline
  const handleRunPipeline = async () => {
    if (!imageFile || audioFiles.every((a) => !a.file)) return

    setIsRunning(true)
    setCompletedStages([])
    setProgress(0)
    setIntermediateFiles({})

    // Stage 1: Generate
    setCurrentStage('generate')
    for (let i = 0; i <= 40; i++) {
      setProgress(i)
      await new Promise((r) => setTimeout(r, 50))
    }
    setCompletedStages(['generate'])
    setIntermediateFiles((prev) => ({
      ...prev,
      generated: '/outputs/pipeline_480p.mp4',
    }))

    // Stage 2: Interpolate (if 2x)
    if (targetFps === '2x') {
      setCurrentStage('interpolate')
      for (let i = 40; i <= 70; i++) {
        setProgress(i)
        await new Promise((r) => setTimeout(r, 50))
      }
      setCompletedStages(['generate', 'interpolate'])
      setIntermediateFiles((prev) => ({
        ...prev,
        interpolated: '/outputs/pipeline_480p_48fps.mp4',
      }))
    }

    // Stage 3: Upscale (if not 480p)
    if (targetResolution !== '480p') {
      setCurrentStage('upscale')
      for (let i = targetFps === '2x' ? 70 : 40; i <= 100; i++) {
        setProgress(i)
        await new Promise((r) => setTimeout(r, 50))
      }
      setCompletedStages((prev) => [...prev, 'upscale'])
    }

    setProgress(100)
    setIsRunning(false)
    setCurrentStage(null)
  }

  // Cancel pipeline
  const handleCancel = () => {
    setIsRunning(false)
    setCurrentStage(null)
    setProgress(0)
  }

  return (
    <div className="space-y-6">
      {/* Stage Progress Indicator */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
        <div className="flex items-center justify-center gap-4">
          {stages.map((stage, index) => (
            <div key={stage.id} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    completedStages.includes(stage.id)
                      ? 'bg-green-500 text-white'
                      : currentStage === stage.id
                      ? 'bg-indigo-500 text-white animate-pulse'
                      : 'bg-white/10 text-text-secondary'
                  }`}
                >
                  {completedStages.includes(stage.id) ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </div>
                <span className={`text-xs mt-2 ${
                  completedStages.includes(stage.id) || currentStage === stage.id
                    ? 'text-text-primary'
                    : 'text-text-secondary'
                }`}>
                  {stage.label}
                </span>
              </div>
              {index < stages.length - 1 && (
                <div className={`w-16 h-0.5 mx-2 ${
                  completedStages.includes(stages[index + 1].id) || currentStage === stages[index + 1].id
                    ? 'bg-indigo-500'
                    : 'bg-white/10'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Inputs */}
        <div className="space-y-6">
          {/* Input Type Toggle */}
          <div className="flex gap-2 p-1 bg-white/5 rounded-xl w-fit">
            <button
              onClick={() => setInputType('i2v')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                inputType === 'i2v'
                  ? 'bg-white/10 text-white'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              Image to Video (I2V)
            </button>
            <button
              onClick={() => setInputType('v2v')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                inputType === 'v2v'
                  ? 'bg-white/10 text-white'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              Video to Video (V2V)
            </button>
          </div>

          {/* Image/Video Input */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-medium mb-4">
              {inputType === 'i2v' ? 'Source Image' : 'Source Video'}
            </h3>
            <FileDropzone
              accept={getImageAccept()}
              label={inputType === 'i2v' ? 'Drop image here' : 'Drop video here'}
              hint={inputType === 'i2v' ? 'PNG, JPG, WEBP supported' : 'MP4, MOV, AVI, WEBM supported'}
              fileType={inputType === 'i2v' ? 'image' : 'video'}
              onFileUploaded={handleImageUploaded}
              onFileRemoved={handleImageRemoved}
              uploadedFile={imageFile}
            />
          </div>

          {/* Audio Input(s) */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium">Audio Track(s)</h3>
              <button
                onClick={addAudioTrack}
                className="flex items-center gap-1 text-xs text-accent-primary hover:text-accent-secondary transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Person
              </button>
            </div>
            <div className="space-y-4">
              {audioFiles.map((audio, index) => (
                <div key={audio.id} className="relative">
                  {audioFiles.length > 1 && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-text-secondary">Person {index + 1}</span>
                      <button
                        onClick={() => removeAudioTrack(index)}
                        className="p-1 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <FileDropzone
                    accept={{ 'audio/*': ['.wav', '.mp3', '.m4a', '.flac'] }}
                    label="Drop audio here"
                    hint="WAV, MP3, M4A supported"
                    fileType="audio"
                    onFileUploaded={(file) => handleAudioUploaded(index, file)}
                    onFileRemoved={() => handleAudioRemoved(index)}
                    uploadedFile={audio.file}
                    className="h-32"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Prompt Input */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-medium mb-4">Scene Description</h3>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the scene... (e.g., 'A person talking in a professional setting')"
              className="w-full h-24 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text-primary placeholder-text-secondary resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>
        </div>

        {/* Right Column: Settings & Output */}
        <div className="space-y-6">
          {/* Generation Parameters (collapsible) */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <button
              onClick={() => setShowParams(!showParams)}
              className="flex items-center justify-between w-full"
            >
              <h3 className="text-lg font-medium">Generation Parameters</h3>
              {showParams ? (
                <ChevronUp className="w-5 h-5 text-text-secondary" />
              ) : (
                <ChevronDown className="w-5 h-5 text-text-secondary" />
              )}
            </button>

            {showParams && (
              <div className="mt-6 space-y-4">
                {/* Sample Steps */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">Sample Steps</label>
                    <span className="text-sm text-text-primary">{params.sampleSteps}</span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="50"
                    value={params.sampleSteps}
                    onChange={(e) => updateParam('sampleSteps', parseInt(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                {/* Low VRAM */}
                <div className="flex items-center justify-between">
                  <label className="text-sm text-text-secondary">Low VRAM Mode</label>
                  <button
                    onClick={() => updateParam('lowVram', !params.lowVram)}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      params.lowVram ? 'bg-indigo-500' : 'bg-white/10'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        params.lowVram ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Final Output Settings */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-medium mb-4">Final Output Settings</h3>
            <div className="space-y-4">
              {/* Target FPS */}
              <div>
                <label className="text-sm text-text-secondary mb-2 block">Target FPS</label>
                <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
                  <button
                    onClick={() => setTargetFps('keep')}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      targetFps === 'keep'
                        ? 'bg-white/10 text-white'
                        : 'text-text-secondary hover:text-white'
                    }`}
                  >
                    Keep (24fps)
                  </button>
                  <button
                    onClick={() => setTargetFps('2x')}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      targetFps === '2x'
                        ? 'bg-white/10 text-white'
                        : 'text-text-secondary hover:text-white'
                    }`}
                  >
                    2x (48fps)
                  </button>
                </div>
              </div>

              {/* Target Resolution */}
              <div>
                <label className="text-sm text-text-secondary mb-2 block">Target Resolution</label>
                <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
                  <button
                    onClick={() => setTargetResolution('480p')}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      targetResolution === '480p'
                        ? 'bg-white/10 text-white'
                        : 'text-text-secondary hover:text-white'
                    }`}
                  >
                    480p
                  </button>
                  <button
                    onClick={() => setTargetResolution('720p')}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      targetResolution === '720p'
                        ? 'bg-white/10 text-white'
                        : 'text-text-secondary hover:text-white'
                    }`}
                  >
                    720p
                  </button>
                  <button
                    onClick={() => setTargetResolution('1080p')}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      targetResolution === '1080p'
                        ? 'bg-white/10 text-white'
                        : 'text-text-secondary hover:text-white'
                    }`}
                  >
                    1080p
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {isRunning && (
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-secondary">
                  {currentStage ? `Stage: ${currentStage}` : 'Processing...'}
                </span>
                <span className="text-sm text-text-primary">{progress}%</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Intermediate Files */}
          {Object.keys(intermediateFiles).length > 0 && (
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-medium mb-4">Intermediate Files</h3>
              <div className="space-y-2">
                {intermediateFiles.generated && (
                  <a
                    href={intermediateFiles.generated}
                    className="block text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    480p Generated Video
                  </a>
                )}
                {intermediateFiles.interpolated && (
                  <a
                    href={intermediateFiles.interpolated}
                    className="block text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Interpolated Video (48fps)
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Run / Cancel Button */}
          {isRunning ? (
            <button
              onClick={handleCancel}
              className="w-full py-4 rounded-xl font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all flex items-center justify-center gap-2"
            >
              Cancel Pipeline
            </button>
          ) : (
            <button
              onClick={handleRunPipeline}
              disabled={!imageFile || audioFiles.every((a) => !a.file)}
              className={`w-full py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                !imageFile || audioFiles.every((a) => !a.file)
                  ? 'bg-white/10 text-text-secondary cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white hover:from-indigo-600 hover:to-violet-600 hover:scale-[1.02]'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              Run Full Pipeline
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
