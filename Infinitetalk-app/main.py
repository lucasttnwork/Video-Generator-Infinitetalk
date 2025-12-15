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


# File upload functionality
import shutil as shutil_upload
import uuid
from fastapi import File, UploadFile, HTTPException
from fastapi.responses import FileResponse

SUPPORTED_IMAGES = {".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED_VIDEOS = {".mp4", ".mov", ".avi", ".webm"}
SUPPORTED_AUDIO = {".wav", ".mp3", ".m4a", ".flac", ".ogg"}

def get_uploads_dir() -> Path:
    """Get or create uploads directory."""
    uploads_dir = Path(config["paths"]["inputs_dir"]) / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    return uploads_dir

def get_file_type(filename: str):
    """Determine file type from extension."""
    ext = Path(filename).suffix.lower()
    if ext in SUPPORTED_IMAGES:
        return "image"
    elif ext in SUPPORTED_VIDEOS:
        return "video"
    elif ext in SUPPORTED_AUDIO:
        return "audio"
    return None

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file (image, video, or audio)."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    file_type = get_file_type(file.filename)
    if not file_type:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Supported: images, videos, audio"
        )

    # Generate unique filename
    ext = Path(file.filename).suffix.lower()
    unique_id = str(uuid.uuid4())[:8]
    safe_filename = f"{unique_id}_{Path(file.filename).stem}{ext}"

    # Save file
    uploads_dir = get_uploads_dir()
    file_path = uploads_dir / safe_filename

    try:
        with open(file_path, "wb") as buffer:
            shutil_upload.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # Get file size
    file_size = file_path.stat().st_size

    return {
        "success": True,
        "filename": safe_filename,
        "original_filename": file.filename,
        "file_type": file_type,
        "file_path": str(file_path),
        "file_size": file_size,
        "url": f"/api/files/{safe_filename}"
    }

@app.get("/api/files/{filename}")
async def get_file(filename: str):
    """Serve an uploaded file."""
    uploads_dir = get_uploads_dir()
    file_path = uploads_dir / filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")

    # Determine media type
    ext = Path(filename).suffix.lower()
    media_type = "application/octet-stream"
    if ext in SUPPORTED_IMAGES:
        media_type = f"image/{ext[1:]}"
        if ext == ".jpg":
            media_type = "image/jpeg"
    elif ext in SUPPORTED_VIDEOS:
        media_type = f"video/{ext[1:]}"
    elif ext in SUPPORTED_AUDIO:
        if ext == ".wav":
            media_type = "audio/wav"
        elif ext == ".mp3":
            media_type = "audio/mpeg"
        elif ext == ".m4a":
            media_type = "audio/mp4"
        else:
            media_type = f"audio/{ext[1:]}"

    return FileResponse(file_path, media_type=media_type)

@app.get("/api/files")
async def list_files():
    """List all uploaded files."""
    uploads_dir = get_uploads_dir()

    files = []
    if uploads_dir.exists():
        for file_path in uploads_dir.iterdir():
            if file_path.is_file():
                file_type = get_file_type(file_path.name)
                files.append({
                    "filename": file_path.name,
                    "file_type": file_type,
                    "file_size": file_path.stat().st_size,
                    "url": f"/api/files/{file_path.name}"
                })

    return {"files": files}

@app.delete("/api/files/{filename}")
async def delete_file(filename: str):
    """Delete an uploaded file."""
    uploads_dir = get_uploads_dir()
    file_path = uploads_dir / filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")

    try:
        file_path.unlink()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete file: {str(e)}")

    return {"success": True, "message": f"File {filename} deleted"}


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=config["server"]["host"],
        port=config["server"]["port"],
        reload=True,
    )
