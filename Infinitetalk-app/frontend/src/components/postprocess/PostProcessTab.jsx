import { useState } from 'react'
import { Film, Wand2, Upload, Play, ChevronDown } from 'lucide-react'
import FileDropzone from '../ui/FileDropzone'

/**
 * Post-Process tab component for video interpolation and upscaling.
 */
export default function PostProcessTab() {
  // Video source
  const [videoFile, setVideoFile] = useState(null)
  const [videoInfo, setVideoInfo] = useState(null)
  const [recentOutputs, setRecentOutputs] = useState([])
  const [selectedOutput, setSelectedOutput] = useState(null)
  const [showOutputDropdown, setShowOutputDropdown] = useState(false)

  // Interpolation settings
  const [interpolationEnabled, setInterpolationEnabled] = useState(false)
  const [interpolationMode, setInterpolationMode] = useState('2x') // '2x' or 'keep'

  // Upscale settings
  const [upscaleEnabled, setUpscaleEnabled] = useState(false)
  const [targetResolution, setTargetResolution] = useState('720p')
  const [tileSize, setTileSize] = useState(128)

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentStage, setCurrentStage] = useState('')

  // Handle video upload
  const handleVideoUploaded = (file) => {
    setVideoFile(file)
    // Simulate video info detection via FFprobe
    setVideoInfo({
      fps: 24,
      resolution: '480p',
      width: 854,
      height: 480,
      duration: '00:30',
    })
  }

  const handleVideoRemoved = () => {
    setVideoFile(null)
    setVideoInfo(null)
  }

  // Select from recent outputs
  const handleSelectOutput = (output) => {
    setSelectedOutput(output)
    setShowOutputDropdown(false)
    // Set video info from selected output
    setVideoInfo({
      fps: output.fps,
      resolution: output.resolution,
      width: output.width,
      height: output.height,
      duration: output.duration,
    })
  }

  // Calculate target FPS
  const getTargetFps = () => {
    if (!videoInfo) return '-'
    if (!interpolationEnabled) return videoInfo.fps
    if (interpolationMode === '2x') return videoInfo.fps * 2
    return videoInfo.fps
  }

  // Run post-processing
  const handleRunPostProcess = async () => {
    if (!videoFile && !selectedOutput) return
    setIsProcessing(true)
    setProgress(0)

    // Simulate processing stages
    if (interpolationEnabled) {
      setCurrentStage('Interpolating')
      // Simulate progress
      for (let i = 0; i <= 50; i++) {
        setProgress(i)
        await new Promise((r) => setTimeout(r, 50))
      }
    }

    if (upscaleEnabled) {
      setCurrentStage('Upscaling')
      for (let i = 50; i <= 90; i++) {
        setProgress(i)
        await new Promise((r) => setTimeout(r, 50))
      }
    }

    setCurrentStage('Encoding')
    for (let i = 90; i <= 100; i++) {
      setProgress(i)
      await new Promise((r) => setTimeout(r, 50))
    }

    setIsProcessing(false)
    setCurrentStage('')
    setProgress(100)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Source Video */}
        <div className="space-y-6">
          {/* Video Source Selection */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-medium mb-4">Source Video</h3>

            {/* Recent Outputs Selector */}
            <div className="mb-4">
              <label className="text-sm text-text-secondary mb-2 block">
                Select from recent outputs
              </label>
              <div className="relative">
                <button
                  onClick={() => setShowOutputDropdown(!showOutputDropdown)}
                  className="w-full flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-left hover:bg-white/10 transition-colors"
                >
                  <span className="text-text-primary">
                    {selectedOutput ? selectedOutput.name : 'Select a video...'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-text-secondary" />
                </button>
                {showOutputDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-bg-secondary border border-white/10 rounded-xl overflow-hidden z-10 shadow-xl">
                    {recentOutputs.length > 0 ? (
                      recentOutputs.map((output) => (
                        <button
                          key={output.id}
                          onClick={() => handleSelectOutput(output)}
                          className="w-full px-4 py-3 text-left hover:bg-white/10 transition-colors border-b border-white/5 last:border-0"
                        >
                          <span className="text-text-primary">{output.name}</span>
                          <span className="text-xs text-text-secondary ml-2">
                            {output.resolution} @ {output.fps}fps
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-text-secondary text-sm">
                        No recent outputs. Generate a video first.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 my-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-xs text-text-secondary">OR</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {/* Upload Video */}
            <FileDropzone
              accept={{ 'video/*': ['.mp4', '.mov', '.avi', '.webm'] }}
              label="Drop video here"
              hint="MP4, MOV, AVI, WEBM supported"
              fileType="video"
              onFileUploaded={handleVideoUploaded}
              onFileRemoved={handleVideoRemoved}
              uploadedFile={videoFile}
            />
          </div>

          {/* Detected Video Info */}
          {videoInfo && (
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-medium mb-4">Detected Video Info</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-xs text-text-secondary mb-1">FPS</p>
                  <p className="text-lg font-medium text-text-primary">
                    {videoInfo.fps}
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-xs text-text-secondary mb-1">Resolution</p>
                  <p className="text-lg font-medium text-text-primary">
                    {videoInfo.resolution}
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-xs text-text-secondary mb-1">Duration</p>
                  <p className="text-lg font-medium text-text-primary">
                    {videoInfo.duration}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Processing Options */}
        <div className="space-y-6">
          {/* Interpolation Section */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Film className="w-5 h-5 text-accent-primary" />
                <h3 className="text-lg font-medium">Frame Interpolation (RIFE)</h3>
              </div>
              <button
                onClick={() => setInterpolationEnabled(!interpolationEnabled)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  interpolationEnabled ? 'bg-indigo-500' : 'bg-white/10'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    interpolationEnabled ? 'translate-x-6' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {interpolationEnabled && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">
                    Interpolation Mode
                  </label>
                  <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
                    <button
                      onClick={() => setInterpolationMode('2x')}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        interpolationMode === '2x'
                          ? 'bg-white/10 text-white'
                          : 'text-text-secondary hover:text-white'
                      }`}
                    >
                      2x FPS
                    </button>
                    <button
                      onClick={() => setInterpolationMode('keep')}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        interpolationMode === 'keep'
                          ? 'bg-white/10 text-white'
                          : 'text-text-secondary hover:text-white'
                      }`}
                    >
                      Keep FPS
                    </button>
                  </div>
                </div>

                {/* Target FPS Preview */}
                <div className="bg-white/5 rounded-xl p-3">
                  <p className="text-xs text-text-secondary mb-1">Target FPS</p>
                  <p className="text-lg font-medium text-cyan-400">{getTargetFps()}fps</p>
                </div>
              </div>
            )}
          </div>

          {/* Upscale Section */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Wand2 className="w-5 h-5 text-accent-primary" />
                <h3 className="text-lg font-medium">Upscale (Real-ESRGAN)</h3>
              </div>
              <button
                onClick={() => setUpscaleEnabled(!upscaleEnabled)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  upscaleEnabled ? 'bg-indigo-500' : 'bg-white/10'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    upscaleEnabled ? 'translate-x-6' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {upscaleEnabled && (
              <div className="space-y-4">
                {/* Target Resolution */}
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">
                    Target Resolution
                  </label>
                  <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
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

                {/* Tile Size */}
                <div>
                  <label className="text-sm text-text-secondary mb-2 block">
                    Tile Size (reduce if OOM)
                  </label>
                  <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
                    <button
                      onClick={() => setTileSize(64)}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        tileSize === 64
                          ? 'bg-white/10 text-white'
                          : 'text-text-secondary hover:text-white'
                      }`}
                    >
                      64
                    </button>
                    <button
                      onClick={() => setTileSize(128)}
                      className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        tileSize === 128
                          ? 'bg-white/10 text-white'
                          : 'text-text-secondary hover:text-white'
                      }`}
                    >
                      128
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Progress */}
          {isProcessing && (
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-text-secondary">{currentStage}</span>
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

          {/* Run Button */}
          <button
            onClick={handleRunPostProcess}
            disabled={(!videoFile && !selectedOutput) || isProcessing || (!interpolationEnabled && !upscaleEnabled)}
            className={`w-full py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
              (!videoFile && !selectedOutput) || (!interpolationEnabled && !upscaleEnabled)
                ? 'bg-white/10 text-text-secondary cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white hover:from-indigo-600 hover:to-cyan-600 hover:scale-[1.02]'
            }`}
          >
            <Play className="w-5 h-5" />
            {isProcessing ? 'Processing...' : 'Run Post-Process'}
          </button>
        </div>
      </div>
    </div>
  )
}
