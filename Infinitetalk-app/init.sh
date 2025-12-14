#!/bin/bash

# =============================================================================
# InfiniteTalk 3080 Studio - Environment Setup Script
# =============================================================================
# This script sets up the complete development environment for InfiniteTalk
# Studio, including Python dependencies, Node.js frontend, and model weights.
# =============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Print with color
print_header() {
    echo -e "\n${CYAN}========================================${NC}"
    echo -e "${CYAN}$1${NC}"
    echo -e "${CYAN}========================================${NC}\n"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# =============================================================================
# Configuration
# =============================================================================
CONDA_ENV_NAME="multitalk"
PYTHON_VERSION="3.10"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR"

# =============================================================================
# Check Prerequisites
# =============================================================================
print_header "Checking Prerequisites"

# Check for conda
if ! command -v conda &> /dev/null; then
    print_error "Conda is not installed. Please install Miniconda or Anaconda first."
    echo "Download from: https://docs.conda.io/en/latest/miniconda.html"
    exit 1
fi
print_success "Conda found"

# Check for Node.js
if ! command -v node &> /dev/null; then
    print_warning "Node.js is not installed. Frontend setup will be skipped."
    print_warning "Install Node.js 18+ from: https://nodejs.org/"
    NODE_AVAILABLE=false
else
    NODE_VERSION=$(node --version)
    print_success "Node.js found: $NODE_VERSION"
    NODE_AVAILABLE=true
fi

# Check for npm
if ! command -v npm &> /dev/null; then
    print_warning "npm is not installed. Frontend setup will be skipped."
    NODE_AVAILABLE=false
else
    NPM_VERSION=$(npm --version)
    print_success "npm found: $NPM_VERSION"
fi

# Check for git
if ! command -v git &> /dev/null; then
    print_warning "Git is not installed. Some features may not work."
else
    print_success "Git found"
fi

# Check for NVIDIA GPU
if command -v nvidia-smi &> /dev/null; then
    print_success "NVIDIA GPU detected"
    nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
else
    print_warning "nvidia-smi not found. Ensure NVIDIA drivers are installed."
fi

# =============================================================================
# Setup Conda Environment
# =============================================================================
print_header "Setting up Conda Environment"

# Check if environment exists
if conda env list | grep -q "^$CONDA_ENV_NAME "; then
    print_warning "Conda environment '$CONDA_ENV_NAME' already exists."
    read -p "Do you want to recreate it? (y/N): " RECREATE
    if [[ "$RECREATE" =~ ^[Yy]$ ]]; then
        print_step "Removing existing environment..."
        conda env remove -n $CONDA_ENV_NAME -y
        print_step "Creating new environment..."
        conda create -n $CONDA_ENV_NAME python=$PYTHON_VERSION -y
    fi
else
    print_step "Creating conda environment: $CONDA_ENV_NAME (Python $PYTHON_VERSION)"
    conda create -n $CONDA_ENV_NAME python=$PYTHON_VERSION -y
fi

# Activate environment
print_step "Activating conda environment..."
source "$(conda info --base)/etc/profile.d/conda.sh"
conda activate $CONDA_ENV_NAME

print_success "Conda environment '$CONDA_ENV_NAME' is active"

# =============================================================================
# Install Python Dependencies
# =============================================================================
print_header "Installing Python Dependencies"

# Install PyTorch with CUDA 12.1
print_step "Installing PyTorch 2.4.1 with CUDA 12.1..."
pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1 \
    --index-url https://download.pytorch.org/whl/cu121

# Install xformers
print_step "Installing xformers 0.0.28..."
pip install -U xformers==0.0.28 --index-url https://download.pytorch.org/whl/cu121

# Install performance libraries
print_step "Installing performance libraries..."
pip install ninja psutil packaging wheel

# Install flash-attention (may take a while to compile)
print_step "Installing flash-attention 2.7.4.post1..."
print_warning "This may take several minutes to compile..."
pip install flash_attn==2.7.4.post1

# Install misaki for text-to-speech
print_step "Installing misaki..."
pip install misaki[en]

# Install FastAPI and backend dependencies
print_step "Installing FastAPI and backend dependencies..."
pip install fastapi uvicorn python-multipart aiofiles pydantic pyyaml
pip install sse-starlette  # For Server-Sent Events
pip install aiosqlite sqlalchemy  # For database

# Install additional dependencies
print_step "Installing additional Python packages..."
pip install pillow opencv-python-headless
pip install numpy scipy
pip install huggingface-hub  # For downloading models

# Install conda-forge packages
print_step "Installing librosa and ffmpeg via conda-forge..."
conda install -c conda-forge librosa ffmpeg -y

# Install requirements.txt if exists
if [ -f "$PROJECT_ROOT/requirements.txt" ]; then
    print_step "Installing from requirements.txt..."
    pip install -r "$PROJECT_ROOT/requirements.txt"
fi

# Install requirements from vendor/InfiniteTalk if exists
if [ -f "$PROJECT_ROOT/vendor/InfiniteTalk/requirements.txt" ]; then
    print_step "Installing InfiniteTalk requirements..."
    pip install -r "$PROJECT_ROOT/vendor/InfiniteTalk/requirements.txt"
fi

print_success "Python dependencies installed"

# =============================================================================
# Setup Frontend (if Node.js available)
# =============================================================================
if [ "$NODE_AVAILABLE" = true ]; then
    print_header "Setting up Frontend"

    FRONTEND_DIR="$PROJECT_ROOT/frontend"

    if [ -d "$FRONTEND_DIR" ]; then
        print_step "Installing frontend dependencies..."
        cd "$FRONTEND_DIR"
        npm install
        cd "$PROJECT_ROOT"
        print_success "Frontend dependencies installed"
    else
        print_warning "Frontend directory not found. Skipping frontend setup."
        print_warning "Expected location: $FRONTEND_DIR"
    fi
else
    print_warning "Skipping frontend setup (Node.js not available)"
fi

# =============================================================================
# Create Directory Structure
# =============================================================================
print_header "Creating Directory Structure"

# Create required directories
DIRS=(
    "vendor"
    "vendor/InfiniteTalk"
    "tools"
    "tools/rife"
    "tools/realesrgan"
    "weights"
    "weights/Wan2.1-I2V-14B-480P"
    "weights/chinese-wav2vec2-base"
    "weights/InfiniteTalk"
    "weights/InfiniteTalk/single"
    "weights/InfiniteTalk/multi"
    "inputs"
    "outputs"
    "work"
    "logs"
)

for dir in "${DIRS[@]}"; do
    if [ ! -d "$PROJECT_ROOT/$dir" ]; then
        mkdir -p "$PROJECT_ROOT/$dir"
        print_step "Created: $dir/"
    fi
done

print_success "Directory structure created"

# =============================================================================
# Download Model Weights (Optional)
# =============================================================================
print_header "Model Weights Download"

echo "The following model weights are required:"
echo ""
echo "  1. Wan-AI/Wan2.1-I2V-14B-480P (~28GB)"
echo "  2. TencentGameMate/chinese-wav2vec2-base (~380MB)"
echo "  3. MeiGen-AI/InfiniteTalk (~1.5GB)"
echo ""
echo "These will be downloaded to: $PROJECT_ROOT/weights/"
echo ""

read -p "Do you want to download the model weights now? (y/N): " DOWNLOAD_WEIGHTS

if [[ "$DOWNLOAD_WEIGHTS" =~ ^[Yy]$ ]]; then
    # Check if huggingface-cli is available
    if ! command -v huggingface-cli &> /dev/null; then
        print_step "Installing huggingface-hub CLI..."
        pip install huggingface-hub
    fi

    print_step "Downloading Wan2.1-I2V-14B-480P (this will take a while)..."
    huggingface-cli download Wan-AI/Wan2.1-I2V-14B-480P \
        --local-dir "$PROJECT_ROOT/weights/Wan2.1-I2V-14B-480P" \
        --local-dir-use-symlinks False

    print_step "Downloading chinese-wav2vec2-base..."
    huggingface-cli download TencentGameMate/chinese-wav2vec2-base \
        --local-dir "$PROJECT_ROOT/weights/chinese-wav2vec2-base" \
        --local-dir-use-symlinks False

    print_step "Downloading InfiniteTalk weights..."
    huggingface-cli download MeiGen-AI/InfiniteTalk \
        --local-dir "$PROJECT_ROOT/weights/InfiniteTalk" \
        --local-dir-use-symlinks False

    print_success "Model weights downloaded"
else
    print_warning "Skipping model download. You can download them later with:"
    echo ""
    echo "  huggingface-cli download Wan-AI/Wan2.1-I2V-14B-480P --local-dir ./weights/Wan2.1-I2V-14B-480P"
    echo "  huggingface-cli download TencentGameMate/chinese-wav2vec2-base --local-dir ./weights/chinese-wav2vec2-base"
    echo "  huggingface-cli download MeiGen-AI/InfiniteTalk --local-dir ./weights/InfiniteTalk"
    echo ""
fi

# =============================================================================
# Clone InfiniteTalk Repository (if not exists)
# =============================================================================
print_header "InfiniteTalk Repository"

if [ ! -f "$PROJECT_ROOT/vendor/InfiniteTalk/generate_infinitetalk.py" ]; then
    read -p "Clone InfiniteTalk repository? (Y/n): " CLONE_REPO
    if [[ ! "$CLONE_REPO" =~ ^[Nn]$ ]]; then
        print_step "Cloning MeiGen-AI/InfiniteTalk..."
        git clone https://github.com/MeiGen-AI/InfiniteTalk.git "$PROJECT_ROOT/vendor/InfiniteTalk"
        print_success "InfiniteTalk repository cloned"
    fi
else
    print_success "InfiniteTalk repository already exists"
fi

# =============================================================================
# Setup RIFE and RealESRGAN Tools
# =============================================================================
print_header "Post-Processing Tools Setup"

echo "For post-processing (frame interpolation and upscaling), you need:"
echo ""
echo "  1. RIFE (rife-ncnn-vulkan)"
echo "     Download: https://github.com/nihui/rife-ncnn-vulkan/releases"
echo "     Place in: $PROJECT_ROOT/tools/rife/"
echo ""
echo "  2. RealESRGAN (realesrgan-ncnn-vulkan)"
echo "     Download: https://github.com/xinntao/Real-ESRGAN-ncnn-vulkan/releases"
echo "     Place in: $PROJECT_ROOT/tools/realesrgan/"
echo ""

if [ -f "$PROJECT_ROOT/tools/rife/rife-ncnn-vulkan" ] || [ -f "$PROJECT_ROOT/tools/rife/rife-ncnn-vulkan.exe" ]; then
    print_success "RIFE found"
else
    print_warning "RIFE not found. Please download and install manually."
fi

if [ -f "$PROJECT_ROOT/tools/realesrgan/realesrgan-ncnn-vulkan" ] || [ -f "$PROJECT_ROOT/tools/realesrgan/realesrgan-ncnn-vulkan.exe" ]; then
    print_success "RealESRGAN found"
else
    print_warning "RealESRGAN not found. Please download and install manually."
fi

# =============================================================================
# Verify FFmpeg Installation
# =============================================================================
print_header "Verifying FFmpeg"

if command -v ffmpeg &> /dev/null; then
    FFMPEG_VERSION=$(ffmpeg -version | head -n 1)
    print_success "FFmpeg: $FFMPEG_VERSION"
else
    print_error "FFmpeg not found in PATH"
    print_warning "Please ensure FFmpeg is installed via conda or system package manager"
fi

if command -v ffprobe &> /dev/null; then
    print_success "FFprobe found"
else
    print_error "FFprobe not found in PATH"
fi

# =============================================================================
# Create Default Configuration
# =============================================================================
print_header "Creating Default Configuration"

CONFIG_FILE="$PROJECT_ROOT/config.yaml"

if [ ! -f "$CONFIG_FILE" ]; then
    cat > "$CONFIG_FILE" << 'EOF'
# InfiniteTalk 3080 Studio Configuration
# =======================================

# Paths Configuration
paths:
  weights_dir: "./weights"
  infinitetalk_repo: "./vendor/InfiniteTalk"
  rife_binary: "./tools/rife/rife-ncnn-vulkan"
  realesrgan_binary: "./tools/realesrgan/realesrgan-ncnn-vulkan"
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
  # When LoRA is enabled, these are auto-adjusted:
  # sample_steps: 8
  # sample_text_guide_scale: 1.0
  # sample_audio_guide_scale: 2.0

# Acceleration Options
acceleration:
  use_teacache: false
  teacache_thresh: 0.3
  use_fp8: false

# Post-Processing Defaults
postprocess:
  interpolation:
    enabled: false
    multiplier: 2  # 2x FPS
  upscale:
    enabled: false
    target: "720p"  # 720p or 1080p
    tile_size: 128  # Reduce to 64 if OOM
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
EOF
    print_success "Created config.yaml"
else
    print_warning "config.yaml already exists, skipping"
fi

# =============================================================================
# Final Summary
# =============================================================================
print_header "Setup Complete!"

echo -e "${GREEN}InfiniteTalk 3080 Studio environment is ready!${NC}"
echo ""
echo "To activate the environment:"
echo -e "  ${CYAN}conda activate $CONDA_ENV_NAME${NC}"
echo ""
echo "To start the backend server:"
echo -e "  ${CYAN}python main.py${NC}"
echo "  Server will run at: http://localhost:8000"
echo ""
echo "To start the frontend (in a separate terminal):"
echo -e "  ${CYAN}cd frontend && npm run dev${NC}"
echo "  Frontend will run at: http://localhost:5173"
echo ""
echo "Project directory: $PROJECT_ROOT"
echo ""

# Print checklist
echo -e "${YELLOW}Checklist:${NC}"
echo -e "  [ ] Model weights downloaded to weights/"
echo -e "  [ ] InfiniteTalk repo cloned to vendor/InfiniteTalk/"
echo -e "  [ ] RIFE binary in tools/rife/"
echo -e "  [ ] RealESRGAN binary in tools/realesrgan/"
echo -e "  [ ] FFmpeg and FFprobe in PATH"
echo -e "  [ ] Vulkan runtime installed (for RIFE/RealESRGAN)"
echo ""
echo "For troubleshooting, check the README.md file."
echo ""
