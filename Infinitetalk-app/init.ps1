# =============================================================================
# InfiniteTalk 3080 Studio - Environment Setup Script (PowerShell)
# =============================================================================
# This script sets up the complete development environment for InfiniteTalk
# Studio, including Python dependencies, Node.js frontend, and model weights.
# =============================================================================

$ErrorActionPreference = "Stop"

# Configuration
$CONDA_ENV_NAME = "multitalk"
$PYTHON_VERSION = "3.10"
$PROJECT_ROOT = $PSScriptRoot

# Colors
function Write-Header { param($text) Write-Host "`n========================================" -ForegroundColor Cyan; Write-Host $text -ForegroundColor Cyan; Write-Host "========================================`n" -ForegroundColor Cyan }
function Write-Step { param($text) Write-Host "[STEP] " -ForegroundColor Blue -NoNewline; Write-Host $text }
function Write-Success { param($text) Write-Host "[SUCCESS] " -ForegroundColor Green -NoNewline; Write-Host $text }
function Write-Warn { param($text) Write-Host "[WARNING] " -ForegroundColor Yellow -NoNewline; Write-Host $text }
function Write-Err { param($text) Write-Host "[ERROR] " -ForegroundColor Red -NoNewline; Write-Host $text }

# =============================================================================
# Check Prerequisites
# =============================================================================
Write-Header "Checking Prerequisites"

# Check for conda
$condaPath = Get-Command conda -ErrorAction SilentlyContinue
if (-not $condaPath) {
    Write-Err "Conda is not installed. Please install Miniconda or Anaconda first."
    Write-Host "Download from: https://docs.conda.io/en/latest/miniconda.html"
    exit 1
}
Write-Success "Conda found"

# Check for Node.js
$NODE_AVAILABLE = $false
$nodePath = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodePath) {
    Write-Warn "Node.js is not installed. Frontend setup will be skipped."
    Write-Warn "Install Node.js 18+ from: https://nodejs.org/"
} else {
    $nodeVersion = node --version
    Write-Success "Node.js found: $nodeVersion"
    $NODE_AVAILABLE = $true
}

# Check for npm
$npmPath = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npmPath) {
    Write-Warn "npm is not installed. Frontend setup will be skipped."
    $NODE_AVAILABLE = $false
} else {
    $npmVersion = npm --version
    Write-Success "npm found: $npmVersion"
}

# Check for git
$gitPath = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitPath) {
    Write-Warn "Git is not installed. Some features may not work."
} else {
    Write-Success "Git found"
}

# Check for NVIDIA GPU
$nvidiaSmi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($nvidiaSmi) {
    Write-Success "NVIDIA GPU detected"
    nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
} else {
    Write-Warn "nvidia-smi not found. Ensure NVIDIA drivers are installed."
}

# =============================================================================
# Setup Conda Environment
# =============================================================================
Write-Header "Setting up Conda Environment"

# Initialize conda for PowerShell
$condaBase = (conda info --base).Trim()
$condaHook = Join-Path $condaBase "shell\condabin\conda-hook.ps1"
if (Test-Path $condaHook) {
    . $condaHook
}

# Check if environment exists
$envList = conda env list
if ($envList -match "^$CONDA_ENV_NAME\s") {
    Write-Warn "Conda environment '$CONDA_ENV_NAME' already exists."
    $recreate = Read-Host "Do you want to recreate it? (y/N)"
    if ($recreate -eq 'y' -or $recreate -eq 'Y') {
        Write-Step "Removing existing environment..."
        conda env remove -n $CONDA_ENV_NAME -y
        Write-Step "Creating new environment..."
        conda create -n $CONDA_ENV_NAME python=$PYTHON_VERSION -y
    }
} else {
    Write-Step "Creating conda environment: $CONDA_ENV_NAME (Python $PYTHON_VERSION)"
    conda create -n $CONDA_ENV_NAME python=$PYTHON_VERSION -y
}

# Activate environment
Write-Step "Activating conda environment..."
conda activate $CONDA_ENV_NAME

Write-Success "Conda environment '$CONDA_ENV_NAME' is active"

# =============================================================================
# Install Python Dependencies
# =============================================================================
Write-Header "Installing Python Dependencies"

# Install PyTorch with CUDA 12.1
Write-Step "Installing PyTorch 2.4.1 with CUDA 12.1..."
pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1 --index-url https://download.pytorch.org/whl/cu121

# Install xformers
Write-Step "Installing xformers 0.0.28..."
pip install -U xformers==0.0.28 --index-url https://download.pytorch.org/whl/cu121

# Install performance libraries
Write-Step "Installing performance libraries..."
pip install ninja psutil packaging wheel

# Install flash-attention
Write-Step "Installing flash-attention 2.7.4.post1..."
Write-Warn "This may take several minutes to compile..."
pip install flash_attn==2.7.4.post1

# Install misaki
Write-Step "Installing misaki..."
pip install "misaki[en]"

# Install FastAPI and backend dependencies
Write-Step "Installing FastAPI and backend dependencies..."
pip install fastapi uvicorn python-multipart aiofiles pydantic pyyaml
pip install sse-starlette
pip install aiosqlite sqlalchemy

# Install additional dependencies
Write-Step "Installing additional Python packages..."
pip install pillow opencv-python-headless
pip install numpy scipy
pip install huggingface-hub

# Install conda-forge packages
Write-Step "Installing librosa and ffmpeg via conda-forge..."
conda install -c conda-forge librosa ffmpeg -y

# Install requirements.txt if exists
$reqFile = Join-Path $PROJECT_ROOT "requirements.txt"
if (Test-Path $reqFile) {
    Write-Step "Installing from requirements.txt..."
    pip install -r $reqFile
}

# Install InfiniteTalk requirements if exists
$itReqFile = Join-Path $PROJECT_ROOT "vendor\InfiniteTalk\requirements.txt"
if (Test-Path $itReqFile) {
    Write-Step "Installing InfiniteTalk requirements..."
    pip install -r $itReqFile
}

Write-Success "Python dependencies installed"

# =============================================================================
# Setup Frontend
# =============================================================================
if ($NODE_AVAILABLE) {
    Write-Header "Setting up Frontend"

    $frontendDir = Join-Path $PROJECT_ROOT "frontend"
    if (Test-Path $frontendDir) {
        Write-Step "Installing frontend dependencies..."
        Push-Location $frontendDir
        npm install
        Pop-Location
        Write-Success "Frontend dependencies installed"
    } else {
        Write-Warn "Frontend directory not found. Skipping frontend setup."
    }
} else {
    Write-Warn "Skipping frontend setup (Node.js not available)"
}

# =============================================================================
# Create Directory Structure
# =============================================================================
Write-Header "Creating Directory Structure"

$dirs = @(
    "vendor",
    "vendor\InfiniteTalk",
    "tools",
    "tools\rife",
    "tools\realesrgan",
    "weights",
    "weights\Wan2.1-I2V-14B-480P",
    "weights\chinese-wav2vec2-base",
    "weights\InfiniteTalk",
    "weights\InfiniteTalk\single",
    "weights\InfiniteTalk\multi",
    "inputs",
    "outputs",
    "work",
    "logs"
)

foreach ($dir in $dirs) {
    $fullPath = Join-Path $PROJECT_ROOT $dir
    if (-not (Test-Path $fullPath)) {
        New-Item -ItemType Directory -Path $fullPath -Force | Out-Null
        Write-Step "Created: $dir\"
    }
}

Write-Success "Directory structure created"

# =============================================================================
# Download Model Weights (Optional)
# =============================================================================
Write-Header "Model Weights Download"

Write-Host "The following model weights are required:"
Write-Host ""
Write-Host "  1. Wan-AI/Wan2.1-I2V-14B-480P (~28GB)"
Write-Host "  2. TencentGameMate/chinese-wav2vec2-base (~380MB)"
Write-Host "  3. MeiGen-AI/InfiniteTalk (~1.5GB)"
Write-Host ""
Write-Host "These will be downloaded to: $PROJECT_ROOT\weights\"
Write-Host ""

$downloadWeights = Read-Host "Do you want to download the model weights now? (y/N)"

if ($downloadWeights -eq 'y' -or $downloadWeights -eq 'Y') {
    # Ensure huggingface-cli is available
    $hfCli = Get-Command huggingface-cli -ErrorAction SilentlyContinue
    if (-not $hfCli) {
        Write-Step "Installing huggingface-hub CLI..."
        pip install huggingface-hub
    }

    Write-Step "Downloading Wan2.1-I2V-14B-480P (this will take a while)..."
    $wan2Dir = Join-Path $PROJECT_ROOT "weights\Wan2.1-I2V-14B-480P"
    huggingface-cli download Wan-AI/Wan2.1-I2V-14B-480P --local-dir $wan2Dir --local-dir-use-symlinks False

    Write-Step "Downloading chinese-wav2vec2-base..."
    $wav2vecDir = Join-Path $PROJECT_ROOT "weights\chinese-wav2vec2-base"
    huggingface-cli download TencentGameMate/chinese-wav2vec2-base --local-dir $wav2vecDir --local-dir-use-symlinks False

    Write-Step "Downloading InfiniteTalk weights..."
    $itDir = Join-Path $PROJECT_ROOT "weights\InfiniteTalk"
    huggingface-cli download MeiGen-AI/InfiniteTalk --local-dir $itDir --local-dir-use-symlinks False

    Write-Success "Model weights downloaded"
} else {
    Write-Warn "Skipping model download. You can download them later with:"
    Write-Host ""
    Write-Host "  huggingface-cli download Wan-AI/Wan2.1-I2V-14B-480P --local-dir .\weights\Wan2.1-I2V-14B-480P"
    Write-Host "  huggingface-cli download TencentGameMate/chinese-wav2vec2-base --local-dir .\weights\chinese-wav2vec2-base"
    Write-Host "  huggingface-cli download MeiGen-AI/InfiniteTalk --local-dir .\weights\InfiniteTalk"
    Write-Host ""
}

# =============================================================================
# Clone InfiniteTalk Repository
# =============================================================================
Write-Header "InfiniteTalk Repository"

$itScript = Join-Path $PROJECT_ROOT "vendor\InfiniteTalk\generate_infinitetalk.py"
if (-not (Test-Path $itScript)) {
    $cloneRepo = Read-Host "Clone InfiniteTalk repository? (Y/n)"
    if ($cloneRepo -ne 'n' -and $cloneRepo -ne 'N') {
        Write-Step "Cloning MeiGen-AI/InfiniteTalk..."
        $itCloneDir = Join-Path $PROJECT_ROOT "vendor\InfiniteTalk"
        git clone https://github.com/MeiGen-AI/InfiniteTalk.git $itCloneDir
        Write-Success "InfiniteTalk repository cloned"
    }
} else {
    Write-Success "InfiniteTalk repository already exists"
}

# =============================================================================
# Post-Processing Tools Setup
# =============================================================================
Write-Header "Post-Processing Tools Setup"

Write-Host "For post-processing (frame interpolation and upscaling), you need:"
Write-Host ""
Write-Host "  1. RIFE (rife-ncnn-vulkan)"
Write-Host "     Download: https://github.com/nihui/rife-ncnn-vulkan/releases"
Write-Host "     Place in: $PROJECT_ROOT\tools\rife\"
Write-Host ""
Write-Host "  2. RealESRGAN (realesrgan-ncnn-vulkan)"
Write-Host "     Download: https://github.com/xinntao/Real-ESRGAN-ncnn-vulkan/releases"
Write-Host "     Place in: $PROJECT_ROOT\tools\realesrgan\"
Write-Host ""

$rifeExe = Join-Path $PROJECT_ROOT "tools\rife\rife-ncnn-vulkan.exe"
if (Test-Path $rifeExe) {
    Write-Success "RIFE found"
} else {
    Write-Warn "RIFE not found. Please download and install manually."
}

$esrganExe = Join-Path $PROJECT_ROOT "tools\realesrgan\realesrgan-ncnn-vulkan.exe"
if (Test-Path $esrganExe) {
    Write-Success "RealESRGAN found"
} else {
    Write-Warn "RealESRGAN not found. Please download and install manually."
}

# =============================================================================
# Verify FFmpeg
# =============================================================================
Write-Header "Verifying FFmpeg"

$ffmpegPath = Get-Command ffmpeg -ErrorAction SilentlyContinue
if ($ffmpegPath) {
    $ffmpegVersion = ffmpeg -version | Select-Object -First 1
    Write-Success "FFmpeg: $ffmpegVersion"
} else {
    Write-Err "FFmpeg not found in PATH"
    Write-Warn "Please ensure FFmpeg is installed via conda or system package manager"
}

$ffprobePath = Get-Command ffprobe -ErrorAction SilentlyContinue
if ($ffprobePath) {
    Write-Success "FFprobe found"
} else {
    Write-Err "FFprobe not found in PATH"
}

# =============================================================================
# Create Default Configuration
# =============================================================================
Write-Header "Creating Default Configuration"

$configFile = Join-Path $PROJECT_ROOT "config.yaml"

if (-not (Test-Path $configFile)) {
    $configContent = @'
# InfiniteTalk 3080 Studio Configuration
# =======================================

# Paths Configuration
paths:
  weights_dir: "./weights"
  infinitetalk_repo: "./vendor/InfiniteTalk"
  rife_binary: "./tools/rife/rife-ncnn-vulkan.exe"
  realesrgan_binary: "./tools/realesrgan/realesrgan-ncnn-vulkan.exe"
  outputs_dir: "./outputs"
  work_dir: "./work"
  inputs_dir: "./inputs"

# Model Paths
models:
  ckpt_dir: "./weights/Wan2.1-I2V-14B-480P"
  wav2vec_dir: "./weights/chinese-wav2vec2-base"
  infinitetalk_single: "./weights/InfiniteTalk/single/infinitetalk.safetensors"
  infinitetalk_multi: "./weights/InfiniteTalk/multi/infinitetalk.safetensors"

# Default Generation Parameters
generation:
  size: "infinitetalk-480"
  mode: "streaming"
  sample_steps: 40
  motion_frame: 9
  sample_text_guide_scale: 5.0
  sample_audio_guide_scale: 4.0
  max_frame_num: 1000
  low_vram: true  # --num_persistent_param_in_dit 0

# LoRA Configuration (Optional)
lora:
  enabled: false
  lora_dir: ""
  lora_scale: 1.0

# Acceleration Options
acceleration:
  use_teacache: false
  teacache_thresh: 0.3
  use_fp8: false

# Post-Processing Defaults
postprocess:
  interpolation:
    enabled: false
    multiplier: 2
  upscale:
    enabled: false
    target: "720p"
    tile_size: 128
    model: "realesrgan-x4plus"

# Server Configuration
server:
  host: "0.0.0.0"
  port: 8000
  cors_origins:
    - "http://localhost:5173"
    - "http://127.0.0.1:5173"

# Frontend Configuration
frontend:
  port: 5173
'@
    Set-Content -Path $configFile -Value $configContent
    Write-Success "Created config.yaml"
} else {
    Write-Warn "config.yaml already exists, skipping"
}

# =============================================================================
# Final Summary
# =============================================================================
Write-Header "Setup Complete!"

Write-Host "InfiniteTalk 3080 Studio environment is ready!" -ForegroundColor Green
Write-Host ""
Write-Host "To activate the environment:"
Write-Host "  conda activate $CONDA_ENV_NAME" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the backend server:"
Write-Host "  python main.py" -ForegroundColor Cyan
Write-Host "  Server will run at: http://localhost:8000"
Write-Host ""
Write-Host "To start the frontend (in a separate terminal):"
Write-Host "  cd frontend; npm run dev" -ForegroundColor Cyan
Write-Host "  Frontend will run at: http://localhost:5173"
Write-Host ""
Write-Host "Project directory: $PROJECT_ROOT"
Write-Host ""

Write-Host "Checklist:" -ForegroundColor Yellow
Write-Host "  [ ] Model weights downloaded to weights\"
Write-Host "  [ ] InfiniteTalk repo cloned to vendor\InfiniteTalk\"
Write-Host "  [ ] RIFE binary in tools\rife\"
Write-Host "  [ ] RealESRGAN binary in tools\realesrgan\"
Write-Host "  [ ] FFmpeg and FFprobe in PATH"
Write-Host "  [ ] Vulkan runtime installed (for RIFE/RealESRGAN)"
Write-Host ""
Write-Host "For troubleshooting, check the README.md file."
