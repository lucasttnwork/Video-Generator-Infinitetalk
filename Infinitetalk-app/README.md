# InfiniteTalk 3080 Studio

AI Video Generation & Post-Processing Suite optimized for RTX 3080 (10GB VRAM).

## Overview

A local studio web application for running the InfiniteTalk video generation pipeline. The system generates talking-head videos at 480p using Wan2.1-I2V-14B, then optionally enhances them via frame interpolation (RIFE) and upscaling (Real-ESRGAN) to achieve 720p/1080p quality output.

## Features

- **I2V/V2V Generation**: Image-to-Video and Video-to-Video generation with audio lip-sync
- **Multi-Person Mode**: Support for multiple speakers with separate audio tracks
- **Post-Processing**: Frame interpolation (2x FPS) and upscaling (720p/1080p)
- **One-Click Pipeline**: Full generation + post-processing in a single workflow
- **Premium UI**: Dark-themed glassmorphism design with intuitive controls

## Prerequisites

- Python 3.10 (conda `multitalk` environment)
- Node.js 18+
- NVIDIA GPU with CUDA support (RTX 3080 recommended)
- FFmpeg and FFprobe in PATH
- Vulkan runtime (for RIFE and RealESRGAN)

## Quick Start

### 1. Environment Setup

```bash
# Create conda environment
conda create -n multitalk python=3.10
conda activate multitalk

# Install PyTorch with CUDA
pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1 --index-url https://download.pytorch.org/whl/cu121
pip install -U xformers==0.0.28 --index-url https://download.pytorch.org/whl/cu121
pip install flash_attn==2.7.4.post1

# Install backend dependencies
pip install -r requirements.txt

# Install additional tools
conda install -c conda-forge librosa ffmpeg
```

### 2. Download Model Weights

```bash
huggingface-cli download Wan-AI/Wan2.1-I2V-14B-480P --local-dir ./weights/Wan2.1-I2V-14B-480P
huggingface-cli download TencentGameMate/chinese-wav2vec2-base --local-dir ./weights/chinese-wav2vec2-base
huggingface-cli download MeiGen-AI/InfiniteTalk --local-dir ./weights/InfiniteTalk
```

### 3. Setup Tools

Download and place in `tools/` directory:
- RIFE: `tools/rife/rife-ncnn-vulkan.exe`
- Real-ESRGAN: `tools/realesrgan/realesrgan-ncnn-vulkan.exe`

### 4. Clone InfiniteTalk Repository

```bash
git clone https://github.com/MeiGen-AI/InfiniteTalk vendor/InfiniteTalk
```

### 5. Run the Application

**Backend:**
```bash
conda activate multitalk
python main.py
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Access the application at `http://localhost:5173`

## Project Structure

```
infinitetalk-app/
├── main.py              # FastAPI entry point
├── config.yaml          # Configuration file
├── requirements.txt     # Python dependencies
├── frontend/            # React + Vite frontend
├── backend/             # FastAPI backend modules
│   ├── src/            # Core services
│   └── routers/        # API endpoints
├── vendor/              # InfiniteTalk repository
├── tools/               # RIFE and RealESRGAN binaries
├── weights/             # Model weights (not tracked)
├── inputs/              # Input files
├── outputs/             # Generated outputs
├── work/                # Temporary processing files
└── scripts/             # Setup and utility scripts
```

## Configuration

Edit `config.yaml` to customize:
- Model weight paths
- Tool binary locations
- Default generation parameters
- Post-processing settings
- Server configuration

## API Documentation

Once the backend is running, visit `http://localhost:8000/docs` for the interactive API documentation.

## Troubleshooting

### Out of Memory (OOM)
- Ensure `low_vram: true` in config.yaml
- Reduce tile_size to 64 for upscaling
- Use 480p generation (720p is unstable on 10GB VRAM)

### Missing Dependencies
Run the dependency check:
```bash
curl http://localhost:8000/api/deps/check
```

## License

This project is for personal/educational use. See the InfiniteTalk repository for model licensing.
