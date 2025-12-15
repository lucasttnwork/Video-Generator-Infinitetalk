"""
InfiniteTalk 3080 Studio - FastAPI Entry Point

A local studio web application for running the InfiniteTalk video generation
pipeline on an RTX 3080 (10GB VRAM).
"""

import os
import sys
from pathlib import Path

import uvicorn
import yaml
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Load configuration
CONFIG_PATH = Path(__file__).parent / "config.yaml"
with open(CONFIG_PATH, "r") as f:
    config = yaml.safe_load(f)

# Create FastAPI app
app = FastAPI(
    title="InfiniteTalk 3080 Studio",
    description="AI Video Generation & Post-Processing Suite",
    version="0.1.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=config["server"]["cors_origins"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure runtime directories exist
for dir_key in ["outputs_dir", "work_dir", "inputs_dir"]:
    dir_path = Path(config["paths"][dir_key])
    dir_path.mkdir(parents=True, exist_ok=True)

# Mount static files for outputs
outputs_path = Path(config["paths"]["outputs_dir"])
if outputs_path.exists():
    app.mount("/outputs", StaticFiles(directory=str(outputs_path)), name="outputs")


@app.get("/api/health")
async def health_check():
    """System health check endpoint."""
    return {
        "status": "ok",
        "version": "0.1.0",
        "gpu": "RTX 3080 (10GB)",
    }


@app.get("/api/deps/check")
async def check_dependencies():
    """Check if all required dependencies are available."""
    import shutil
    import subprocess

    # Check Vulkan runtime availability
    vulkan_available = False
    try:
        # Try to run vulkaninfo command
        result = subprocess.run(
            ["vulkaninfo", "--summary"],
            capture_output=True,
            timeout=5
        )
        vulkan_available = result.returncode == 0
    except (subprocess.TimeoutExpired, FileNotFoundError):
        # vulkaninfo not found or timed out
        vulkan_available = False

    deps = {
        "ffmpeg": shutil.which("ffmpeg") is not None,
        "ffprobe": shutil.which("ffprobe") is not None,
        "rife": Path(config["paths"]["rife_binary"]).exists(),
        "realesrgan": Path(config["paths"]["realesrgan_binary"]).exists(),
        "vulkan": vulkan_available,
        "weights_wan": Path(config["paths"]["ckpt_dir"]).exists(),
        "weights_wav2vec": Path(config["paths"]["wav2vec_dir"]).exists(),
        "weights_infinitetalk": Path(config["paths"]["infinitetalk_dir"]).exists(),
        "vendor_infinitetalk": Path(config["paths"]["vendor_dir"]).exists(),
    }

    all_ok = all(deps.values())

    return {
        "status": "ok" if all_ok else "missing_deps",
        "dependencies": deps,
    }


# Import and include routers (to be implemented)
# from backend.routers import generate, postprocess, pipeline, outputs, jobs, files, config as config_router
# app.include_router(generate.router, prefix="/api/generate", tags=["generate"])
# app.include_router(postprocess.router, prefix="/api/postprocess", tags=["postprocess"])
# app.include_router(pipeline.router, prefix="/api/pipeline", tags=["pipeline"])
# app.include_router(outputs.router, prefix="/api/outputs", tags=["outputs"])
# app.include_router(jobs.router, prefix="/api/jobs", tags=["jobs"])
# app.include_router(files.router, prefix="/api/files", tags=["files"])
# app.include_router(config_router.router, prefix="/api/config", tags=["config"])


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=config["server"]["host"],
        port=config["server"]["port"],
        reload=True,
    )
