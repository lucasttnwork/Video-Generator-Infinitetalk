import { useState, useEffect } from 'react'
import FileDropzone from '../ui/FileDropzone'
import { Sparkles, ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react'
import { startGeneration, cancelGeneration } from '../../api/client'
import useSSE from '../../hooks/useSSE'

/**
 * Generate tab component for I2V and V2V video generation.
 */
export default function GenerateTab() {
  // Input type: 'i2v' or 'v2v'
  const [inputType, setInputType] = useState('i2v')

  // Uploaded files
  const [imageFile, setImageFile] = useState(null)
  const [audioFiles, setAudioFiles] = useState([{ id: 1, file: null }])

  // Prompt
  const [prompt, setPrompt] = useState('')

  // Advanced parameters
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showLoRA, setShowLoRA] = useState(false)
  const [params, setParams] = useState({
    mode: 'streaming', // 'streaming' or 'clip'
    sampleSteps: 40,
    motionFrame: 9,
    textGuideScale: 5.0,
    audioGuideScale: 4.0,
    maxFrames: 1000,
    lowVram: true,
    seed: '',
    // LoRA settings
    loraEnabled: false,
    loraPath: '',
    loraScale: 1.0,
    // Acceleration options
    teaCache: false,
    fp8: false,
  })

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false)
  const [jobId, setJobId] = useState(null)
  const [outputUrl, setOutputUrl] = useState(null)
  const [generationError, setGenerationError] = useState(null)

  // SSE connection for progress updates
  const { data: progressData, status, error: sseError } = useSSE(
    `/generate/${jobId}/stream`,
    !!jobId
  )

  // Handle SSE updates
  useEffect(() => {
    if (status === 'completed' && progressData?.output_url) {
      setIsGenerating(false)
      // output_url is like "/outputs/filename.mp4", prepend /api
      setOutputUrl(`/api${progressData.output_url}`)
      setJobId(null)
    } else if (status === 'failed' || status === 'cancelled') {
      setIsGenerating(false)
      setGenerationError(progressData?.error || sseError || 'Generation failed')
      setJobId(null)
    }
  }, [status, progressData, sseError])

  // Handle image/video upload
  const handleImageUploaded = (file) => {
    setImageFile(file)
  }

  const handleImageRemoved = () => {
    setImageFile(null)
  }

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

  // Add/remove audio tracks for multi-person
  const addAudioTrack = () => {
    const newId = Math.max(...audioFiles.map((a) => a.id)) + 1
    setAudioFiles([...audioFiles, { id: newId, file: null }])
  }

  const removeAudioTrack = (index) => {
    if (audioFiles.length > 1) {
      const newAudioFiles = audioFiles.filter((_, i) => i !== index)
      setAudioFiles(newAudioFiles)
    }
  }

  // Update parameter
  const updateParam = (key, value) => {
    setParams((prev) => ({ ...prev, [key]: value }))
  }

  // Toggle LoRA and auto-adjust parameters
  const toggleLoRA = (enabled) => {
    if (enabled) {
      // When LoRA is enabled, auto-adjust parameters for 8-step generation
      setParams((prev) => ({
        ...prev,
        loraEnabled: true,
        sampleSteps: 8,
        textGuideScale: 1.0,
        audioGuideScale: 2.0,
      }))
    } else {
      // When LoRA is disabled, restore default parameters
      setParams((prev) => ({
        ...prev,
        loraEnabled: false,
        sampleSteps: 40,
        textGuideScale: 5.0,
        audioGuideScale: 4.0,
      }))
    }
  }

  // Get accept types for dropzone
  const getImageAccept = () => {
    if (inputType === 'i2v') {
      return { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }
    }
    return { 'video/*': ['.mp4', '.mov', '.avi', '.webm'] }
  }

  // Handle generate button click
  const handleGenerate = async () => {
    setGenerationError(null)
    setOutputUrl(null)
    setIsGenerating(true)

    try {
      // Get uploaded file paths from the server response
      const sourceFile = imageFile?.file_path || imageFile?.filename
      const audioFilePaths = audioFiles
        .filter(a => a.file)
        .map(a => a.file.file_path || a.file.filename)

      const response = await startGeneration({
        input_type: inputType,
        source_file: sourceFile,
        audio_files: audioFilePaths,
        prompt: prompt || 'A person talking',
        mode: params.mode,
        sample_steps: params.sampleSteps,
        motion_frame: params.motionFrame,
        text_guide_scale: params.textGuideScale,
        audio_guide_scale: params.audioGuideScale,
        max_frames: params.maxFrames,
        low_vram: params.lowVram,
        seed: params.seed ? parseInt(params.seed) : null,
        lora_enabled: params.loraEnabled,
        lora_path: params.loraPath || null,
        lora_scale: params.loraScale,
        tea_cache: params.teaCache,
        fp8: params.fp8,
      })

      if (response.data?.job_id) {
        setJobId(response.data.job_id)
      } else {
        throw new Error('No job ID received')
      }
    } catch (err) {
      setIsGenerating(false)
      setGenerationError(err.message || 'Failed to start generation')
    }
  }

  // Handle cancel button click
  const handleCancel = async () => {
    if (jobId) {
      try {
        await cancelGeneration(jobId)
      } catch (err) {
        console.error('Failed to cancel:', err)
      }
    }
    setIsGenerating(false)
    setJobId(null)
  }

  return (
    <div className="space-y-6">
      {/* Generation Error */}
      {generationError && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
          <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-red-400 font-medium">Generation Error</p>
            <p className="text-sm text-red-400/80 mt-1">{generationError}</p>
          </div>
          <button
            onClick={() => setGenerationError(null)}
            className="text-red-400 hover:text-red-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Output Video Preview */}
      {outputUrl && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-6">
          <h3 className="text-lg font-medium text-green-400 mb-4">Generation Complete!</h3>
          <video
            src={outputUrl}
            controls
            className="w-full max-w-2xl mx-auto rounded-lg"
          />
          <div className="mt-4 flex gap-2 justify-center">
            <a
              href={outputUrl}
              download
              className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
            >
              Download Video
            </a>
            <button
              onClick={() => setOutputUrl(null)}
              className="px-4 py-2 bg-white/10 text-text-secondary rounded-lg hover:bg-white/20 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {isGenerating && (
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium">Generating Video...</h3>
            <button
              onClick={handleCancel}
              className="px-3 py-1 text-sm text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2 mb-2">
            <div
              className="bg-gradient-to-r from-indigo-500 to-violet-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressData?.progress || 0}%` }}
            />
          </div>
          <div className="flex justify-between text-sm text-text-secondary">
            <span>{progressData?.stage || 'Initializing...'}</span>
            <span>{progressData?.progress || 0}%</span>
          </div>
          {progressData?.eta && (
            <p className="text-xs text-text-secondary mt-2">
              Estimated time remaining: {progressData.eta}
            </p>
          )}
        </div>
      )}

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Inputs */}
        <div className="space-y-6">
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
                      <span className="text-sm text-text-secondary">
                        Person {index + 1}
                      </span>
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
              className="w-full h-24 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text-primary placeholder-text-secondary resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
            />
          </div>
        </div>

        {/* Right Column: Parameters & Generate */}
        <div className="space-y-6">
          {/* Advanced Parameters */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center justify-between w-full"
            >
              <h3 className="text-lg font-medium">Advanced Parameters</h3>
              {showAdvanced ? (
                <ChevronUp className="w-5 h-5 text-text-secondary" />
              ) : (
                <ChevronDown className="w-5 h-5 text-text-secondary" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-6 space-y-6">
                {/* Mode Selector */}
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">
                    Generation Mode
                  </label>
                  <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
                    <button
                      onClick={() => updateParam('mode', 'streaming')}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        params.mode === 'streaming'
                          ? 'bg-white/10 text-white'
                          : 'text-text-secondary hover:text-white'
                      }`}
                    >
                      Streaming
                    </button>
                    <button
                      onClick={() => updateParam('mode', 'clip')}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        params.mode === 'clip'
                          ? 'bg-white/10 text-white'
                          : 'text-text-secondary hover:text-white'
                      }`}
                    >
                      Clip
                    </button>
                  </div>
                  <p className="text-xs text-text-secondary mt-1">
                    {params.mode === 'streaming' ? 'Best for long videos' : 'Best for short clips'}
                  </p>
                </div>

                {/* Sample Steps */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">
                      Sample Steps
                    </label>
                    <span className="text-sm text-text-primary">
                      {params.sampleSteps}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="50"
                    value={params.sampleSteps}
                    onChange={(e) =>
                      updateParam('sampleSteps', parseInt(e.target.value))
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>

                {/* Motion Frame */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">
                      Motion Frame
                    </label>
                    <span className="text-sm text-text-primary">
                      {params.motionFrame}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={params.motionFrame}
                    onChange={(e) =>
                      updateParam('motionFrame', parseInt(e.target.value))
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>

                {/* Text Guide Scale */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">
                      Text Guide Scale
                    </label>
                    <span className="text-sm text-text-primary">
                      {params.textGuideScale.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="10.0"
                    step="0.1"
                    value={params.textGuideScale}
                    onChange={(e) =>
                      updateParam('textGuideScale', parseFloat(e.target.value))
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>

                {/* Audio Guide Scale */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">
                      Audio Guide Scale
                    </label>
                    <span className="text-sm text-text-primary">
                      {params.audioGuideScale.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="10.0"
                    step="0.1"
                    value={params.audioGuideScale}
                    onChange={(e) =>
                      updateParam('audioGuideScale', parseFloat(e.target.value))
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>

                {/* Max Frames */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">
                      Max Frames
                    </label>
                    <span className="text-sm text-text-primary">
                      {params.maxFrames}
                    </span>
                  </div>
                  <input
                    type="number"
                    min="100"
                    max="5000"
                    value={params.maxFrames}
                    onChange={(e) =>
                      updateParam('maxFrames', parseInt(e.target.value) || 1000)
                    }
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-text-primary focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Seed */}
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-text-secondary">
                      Seed (optional)
                    </label>
                  </div>
                  <input
                    type="number"
                    placeholder="Random"
                    value={params.seed}
                    onChange={(e) => updateParam('seed', e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Low VRAM Mode */}
                <div className="flex items-center justify-between">
                  <label className="text-sm text-text-secondary">
                    Low VRAM Mode (Recommended)
                  </label>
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

          {/* LoRA Configuration */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <button
              onClick={() => setShowLoRA(!showLoRA)}
              className="flex items-center justify-between w-full"
            >
              <h3 className="text-lg font-medium">LoRA Configuration</h3>
              {showLoRA ? (
                <ChevronUp className="w-5 h-5 text-text-secondary" />
              ) : (
                <ChevronDown className="w-5 h-5 text-text-secondary" />
              )}
            </button>

            {showLoRA && (
              <div className="mt-6 space-y-4">
                {/* Enable LoRA */}
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm text-text-primary">
                      Enable LoRA
                    </label>
                    <p className="text-xs text-text-secondary mt-0.5">
                      Uses 8-step generation with FusionX LoRA
                    </p>
                  </div>
                  <button
                    onClick={() => toggleLoRA(!params.loraEnabled)}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      params.loraEnabled ? 'bg-indigo-500' : 'bg-white/10'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        params.loraEnabled ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {params.loraEnabled && (
                  <>
                    {/* LoRA Path */}
                    <div>
                      <label className="text-sm text-text-secondary mb-2 block">
                        LoRA Model Path
                      </label>
                      <input
                        type="text"
                        placeholder="./weights/lora/fusionx.safetensors"
                        value={params.loraPath}
                        onChange={(e) => updateParam('loraPath', e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>

                    {/* LoRA Scale */}
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-sm text-text-secondary">
                          LoRA Scale
                        </label>
                        <span className="text-sm text-text-primary">
                          {params.loraScale.toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="1.5"
                        step="0.1"
                        value={params.loraScale}
                        onChange={(e) =>
                          updateParam('loraScale', parseFloat(e.target.value))
                        }
                        className="w-full accent-indigo-500"
                      />
                    </div>

                    {/* Auto-adjusted notice */}
                    <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-lg p-3">
                      <p className="text-xs text-indigo-400">
                        <strong>Note:</strong> Sample steps set to 8, text guide scale to 1.0, audio guide scale to 2.0 for LoRA compatibility.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Acceleration Options */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-medium mb-4">Acceleration Options</h3>
            <div className="space-y-4">
              {/* TeaCache */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm text-text-primary">
                    TeaCache
                  </label>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Speed up generation with caching
                  </p>
                </div>
                <button
                  onClick={() => updateParam('teaCache', !params.teaCache)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    params.teaCache ? 'bg-indigo-500' : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      params.teaCache ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {/* FP8 Quantization */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm text-text-primary">
                    FP8 Quantization
                  </label>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Reduce memory usage with 8-bit precision
                  </p>
                </div>
                <button
                  onClick={() => updateParam('fp8', !params.fp8)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    params.fp8 ? 'bg-indigo-500' : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      params.fp8 ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Resolution Warning */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
            <p className="text-sm text-amber-400">
              <strong>Note:</strong> Generation runs at 480p for RTX 3080 stability.
              Use Post-Process tab to upscale to 720p/1080p after generation.
            </p>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={!imageFile || audioFiles.every((a) => !a.file) || isGenerating}
            className={`w-full py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
              !imageFile || audioFiles.every((a) => !a.file)
                ? 'bg-white/10 text-text-secondary cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white hover:from-indigo-600 hover:to-violet-600 hover:scale-[1.02]'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            {isGenerating ? 'Generating...' : 'Generate 480p Video'}
          </button>
        </div>
      </div>
    </div>
  )
}
