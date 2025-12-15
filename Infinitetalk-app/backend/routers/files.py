"""
File upload and management router for InfiniteTalk Studio.
"""

import os
import shutil
import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import FileResponse

# Import config from main
import yaml
CONFIG_PATH = Path(__file__).parent.parent.parent / "config.yaml"
with open(CONFIG_PATH, "r") as f:
    config = yaml.safe_load(f)

router = APIRouter()

# Supported file types
SUPPORTED_IMAGES = {".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED_VIDEOS = {".mp4", ".mov", ".avi", ".webm"}
SUPPORTED_AUDIO = {".wav", ".mp3", ".m4a", ".flac", ".ogg"}


def get_uploads_dir() -> Path:
    """Get or create uploads directory."""
    uploads_dir = Path(config["paths"]["inputs_dir"]) / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    return uploads_dir


def get_file_type(filename: str) -> Optional[str]:
    """Determine file type from extension."""
    ext = Path(filename).suffix.lower()
    if ext in SUPPORTED_IMAGES:
        return "image"
    elif ext in SUPPORTED_VIDEOS:
        return "video"
    elif ext in SUPPORTED_AUDIO:
        return "audio"
    return None


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Upload a file (image, video, or audio).
    Returns the file path and metadata.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    file_type = get_file_type(file.filename)
    if not file_type:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Supported: {SUPPORTED_IMAGES | SUPPORTED_VIDEOS | SUPPORTED_AUDIO}"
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
            shutil.copyfileobj(file.file, buffer)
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


@router.get("/{filename}")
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


@router.delete("/{filename}")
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


@router.get("/")
async def list_files():
    """List all uploaded files."""
    uploads_dir = get_uploads_dir()

    files = []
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
