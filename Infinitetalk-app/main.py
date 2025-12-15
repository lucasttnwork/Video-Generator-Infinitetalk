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

@app.post("/api/test/upload-existing")
async def test_upload_existing(source_path: str = None, file_type: str = "image"):
    """
    Test endpoint: Copy an existing file from inputs/ to uploads/ for testing.
    This allows E2E tests to work without actual file uploads.
    """
    base_dir = Path(__file__).parent
    inputs_dir = base_dir / "inputs"
    uploads_dir = get_uploads_dir()

    # Default test files
    if source_path is None:
        if file_type == "image":
            source_path = "test_portrait.png"
        elif file_type == "audio":
            source_path = "test_audio.wav"
        elif file_type == "video":
            source_path = "test_video.mp4"

    # Find source file
    source_file = inputs_dir / source_path
    if not source_file.exists():
        raise HTTPException(status_code=404, detail=f"Source file not found: {source_path}")

    # Generate unique filename
    ext = source_file.suffix.lower()
    unique_id = str(uuid.uuid4())[:8]
    safe_filename = f"{unique_id}_{source_file.stem}{ext}"

    # Copy file
    dest_path = uploads_dir / safe_filename
    shutil.copy(source_file, dest_path)

    # Determine file type
    detected_type = get_file_type(source_file.name)

    return {
        "success": True,
        "filename": safe_filename,
        "original_filename": source_file.name,
        "file_type": detected_type,
        "file_path": str(dest_path),
        "file_size": dest_path.stat().st_size,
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


# Outputs API
import subprocess
import json as json_lib
from datetime import datetime

def get_outputs_dir():
    return Path(config["paths"]["outputs_dir"])

def get_video_info(video_path):
    try:
        result = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json",
             "-show_format", "-show_streams", str(video_path)],
            capture_output=True, text=True, timeout=10
        )
        if result.returncode == 0:
            data = json_lib.loads(result.stdout)
            video_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
            format_info = data.get("format", {})
            width = video_stream.get("width", 0)
            height = video_stream.get("height", 0)
            fps_str = video_stream.get("r_frame_rate", "24/1")
            fps_parts = fps_str.split("/")
            fps = int(fps_parts[0]) // int(fps_parts[1]) if len(fps_parts) == 2 and int(fps_parts[1]) > 0 else 24
            duration = float(format_info.get("duration", 0))
            resolution = "1080p" if height >= 1080 else "720p" if height >= 720 else "480p"
            return {"width": width, "height": height, "fps": fps, "duration": duration, "resolution": resolution}
    except Exception:
        pass
    return {"width": 0, "height": 0, "fps": 24, "duration": 0, "resolution": "unknown"}

@app.get("/api/outputs")
async def list_outputs():
    outputs_dir = get_outputs_dir()
    outputs = []
    if outputs_dir.exists():
        for file_path in sorted(outputs_dir.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
            if file_path.is_file() and file_path.suffix.lower() in SUPPORTED_VIDEOS:
                stat = file_path.stat()
                video_info = get_video_info(file_path)
                duration_secs = int(video_info["duration"])
                outputs.append({
                    "id": file_path.stem, "name": file_path.name,
                    "path": f"/outputs/{file_path.name}",
                    "resolution": video_info["resolution"], "fps": video_info["fps"],
                    "duration": f"{duration_secs // 60:02d}:{duration_secs % 60:02d}",
                    "size": f"{stat.st_size / (1024*1024):.1f} MB",
                    "created_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                    "type": "generate"
                })
    return {"outputs": outputs}

@app.get("/api/outputs/{output_id}")
async def get_output(output_id: str):
    outputs_dir = get_outputs_dir()
    for file_path in outputs_dir.iterdir():
        if file_path.stem == output_id and file_path.suffix.lower() in SUPPORTED_VIDEOS:
            stat = file_path.stat()
            video_info = get_video_info(file_path)
            duration_secs = int(video_info["duration"])
            return {
                "id": output_id, "name": file_path.name,
                "path": f"/outputs/{file_path.name}",
                "resolution": video_info["resolution"],
                "width": video_info["width"], "height": video_info["height"],
                "fps": video_info["fps"],
                "duration": f"{duration_secs // 60:02d}:{duration_secs % 60:02d}",
                "size": f"{stat.st_size / (1024*1024):.1f} MB",
                "created_at": datetime.fromtimestamp(stat.st_mtime).isoformat()
            }
    raise HTTPException(status_code=404, detail="Output not found")

@app.delete("/api/outputs/{output_id}")
async def delete_output(output_id: str):
    outputs_dir = get_outputs_dir()
    for file_path in outputs_dir.iterdir():
        if file_path.stem == output_id and file_path.suffix.lower() in SUPPORTED_VIDEOS:
            file_path.unlink()
            return {"success": True}
    raise HTTPException(status_code=404, detail="Output not found")

@app.post("/api/cache/clean")
async def clean_cache():
    work_dir = Path(config["paths"]["work_dir"])
    deleted_count = 0
    if work_dir.exists():
        for file_path in work_dir.rglob("*"):
            if file_path.is_file():
                try:
                    file_path.unlink()
                    deleted_count += 1
                except: pass
    return {"success": True, "deleted_files": deleted_count}


# =============================================================================
# Generation API
# =============================================================================

import asyncio
import time
from typing import Optional, Dict, Any, List
from pydantic import BaseModel
from fastapi.responses import StreamingResponse

# Store active jobs
active_jobs: Dict[str, Dict[str, Any]] = {}

class GenerationRequest(BaseModel):
    """Request model for video generation."""
    input_type: str = "i2v"  # "i2v" or "v2v"
    source_file: str  # Path to uploaded image/video
    audio_files: List[str]  # List of paths to audio files (person1, person2, etc.)
    prompt: str = "A person talking"

    # Generation parameters
    mode: str = "streaming"  # "streaming" or "clip"
    sample_steps: int = 40
    motion_frame: int = 9
    text_guide_scale: float = 5.0
    audio_guide_scale: float = 4.0
    max_frames: int = 1000
    low_vram: bool = True
    seed: Optional[int] = None

    # LoRA settings
    lora_enabled: bool = False
    lora_path: Optional[str] = None
    lora_scale: float = 1.0

    # Acceleration options
    tea_cache: bool = False
    fp8: bool = False


def create_input_json(job_id: str, request: GenerationRequest) -> Path:
    """Create input JSON file for InfiniteTalk."""
    work_dir = Path(config["paths"]["work_dir"]) / job_id
    work_dir.mkdir(parents=True, exist_ok=True)

    # Build cond_audio dict
    cond_audio = {}
    for i, audio_path in enumerate(request.audio_files):
        cond_audio[f"person{i+1}"] = str(Path(audio_path).absolute())

    input_data = {
        "prompt": request.prompt,
        "cond_video": str(Path(request.source_file).absolute()),
        "cond_audio": cond_audio
    }

    input_json_path = work_dir / "input.json"
    with open(input_json_path, "w") as f:
        json_lib.dump(input_data, f, indent=2)

    return input_json_path


async def run_generation_mock(job_id: str, request: GenerationRequest):
    """Mock generation that simulates progress for testing."""
    job = active_jobs[job_id]
    job["status"] = "running"
    job["started_at"] = datetime.now().isoformat()

    try:
        # Simulate generation progress over 10 seconds
        total_steps = request.sample_steps
        for step in range(total_steps + 1):
            if job.get("cancelled"):
                job["status"] = "cancelled"
                job["error"] = "Job cancelled by user"
                return

            progress = int((step / total_steps) * 100)
            job["progress"] = progress
            job["current_step"] = step
            job["message"] = f"Generating... Step {step}/{total_steps}"

            # Simulate step time
            await asyncio.sleep(0.25)

        # Create mock output video by copying a frame from a sample
        # In real implementation, this would be the InfiniteTalk output
        outputs_dir = Path(config["paths"]["outputs_dir"])
        output_filename = f"generated_{job_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp4"
        output_path = outputs_dir / output_filename

        # For mock, we'll create a placeholder - in reality InfiniteTalk creates this
        # Check if we can create a real test video with ffmpeg
        try:
            source_path = Path(request.source_file)
            if source_path.exists() and source_path.suffix.lower() in SUPPORTED_IMAGES:
                # Create a test video from the image
                subprocess.run([
                    "ffmpeg", "-y",
                    "-loop", "1", "-i", str(source_path),
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                    "-t", "3",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-vf", "scale=854:480",
                    "-shortest",
                    str(output_path)
                ], check=True, capture_output=True)
            else:
                # Create a black test video
                subprocess.run([
                    "ffmpeg", "-y",
                    "-f", "lavfi", "-i", "color=c=black:s=854x480:d=3",
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono",
                    "-t", "3",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-shortest",
                    str(output_path)
                ], check=True, capture_output=True)
        except Exception as e:
            # If ffmpeg fails, create an empty file as placeholder
            output_path.touch()

        job["status"] = "completed"
        job["progress"] = 100
        job["output_path"] = str(output_path)
        job["output_url"] = f"/outputs/{output_filename}"
        job["completed_at"] = datetime.now().isoformat()
        job["message"] = "Generation complete!"

    except Exception as e:
        job["status"] = "failed"
        job["error"] = str(e)
        job["message"] = f"Generation failed: {str(e)}"


async def run_generation_real(job_id: str, request: GenerationRequest):
    """Real generation using InfiniteTalk subprocess."""
    job = active_jobs[job_id]
    job["status"] = "running"
    job["started_at"] = datetime.now().isoformat()

    try:
        # Create input JSON
        input_json_path = create_input_json(job_id, request)

        # Build command
        vendor_dir = Path(config["paths"]["vendor_dir"])
        script_path = vendor_dir / "generate_infinitetalk.py"

        if not script_path.exists():
            # Fall back to mock if script doesn't exist
            await run_generation_mock(job_id, request)
            return

        # Determine output path
        outputs_dir = Path(config["paths"]["outputs_dir"])
        output_filename = f"generated_{job_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp4"
        output_path = outputs_dir / output_filename

        cmd = [
            sys.executable, str(script_path),
            "--ckpt_dir", config["paths"]["ckpt_dir"],
            "--wav2vec_dir", config["paths"]["wav2vec_dir"],
            "--infinitetalk_dir", config["paths"]["infinitetalk_dir"],
            "--input_json", str(input_json_path),
            "--output_path", str(output_path),
            "--size", config["generation"]["size"],
            "--mode", request.mode,
            "--sample_steps", str(request.sample_steps),
            "--motion_frame", str(request.motion_frame),
            "--sample_text_guide_scale", str(request.text_guide_scale),
            "--sample_audio_guide_scale", str(request.audio_guide_scale),
            "--max_frame_num", str(request.max_frames),
        ]

        if request.low_vram:
            cmd.extend(["--num_persistent_param_in_dit", "0"])

        if request.seed is not None:
            cmd.extend(["--seed", str(request.seed)])

        if request.lora_enabled and request.lora_path:
            cmd.extend(["--lora_dir", request.lora_path])
            cmd.extend(["--lora_scale", str(request.lora_scale)])

        if request.tea_cache:
            cmd.append("--use_teacache")

        if request.fp8:
            cmd.extend(["--quant", "fp8"])

        # Run subprocess
        process = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )

        job["process"] = process

        # Read output and update progress
        while True:
            if job.get("cancelled"):
                process.terminate()
                job["status"] = "cancelled"
                job["error"] = "Job cancelled by user"
                return

            line = await process.stdout.readline()
            if not line:
                break

            line_text = line.decode().strip()
            job["log_lines"].append(line_text)

            # Parse progress from output (InfiniteTalk outputs progress)
            if "step" in line_text.lower() or "%" in line_text:
                job["message"] = line_text

        await process.wait()

        if process.returncode == 0 and output_path.exists():
            job["status"] = "completed"
            job["progress"] = 100
            job["output_path"] = str(output_path)
            job["output_url"] = f"/outputs/{output_filename}"
            job["completed_at"] = datetime.now().isoformat()
            job["message"] = "Generation complete!"
        else:
            stderr = await process.stderr.read()
            job["status"] = "failed"
            job["error"] = stderr.decode() if stderr else "Generation failed"
            job["message"] = "Generation failed"

    except Exception as e:
        job["status"] = "failed"
        job["error"] = str(e)
        job["message"] = f"Generation failed: {str(e)}"


@app.post("/api/generate")
async def start_generation(request: GenerationRequest):
    """Start a new video generation job."""
    # Validate source file exists
    source_path = Path(request.source_file)
    if not source_path.exists():
        # Check in uploads directory
        uploads_dir = get_uploads_dir()
        source_path = uploads_dir / request.source_file
        if not source_path.exists():
            raise HTTPException(status_code=400, detail=f"Source file not found: {request.source_file}")
        request.source_file = str(source_path)

    # Validate audio files exist
    validated_audio = []
    for audio_path in request.audio_files:
        audio_p = Path(audio_path)
        if not audio_p.exists():
            uploads_dir = get_uploads_dir()
            audio_p = uploads_dir / audio_path
            if not audio_p.exists():
                raise HTTPException(status_code=400, detail=f"Audio file not found: {audio_path}")
        validated_audio.append(str(audio_p))
    request.audio_files = validated_audio

    # Create job
    job_id = str(uuid.uuid4())[:8]
    job = {
        "id": job_id,
        "status": "pending",
        "progress": 0,
        "current_step": 0,
        "message": "Starting generation...",
        "created_at": datetime.now().isoformat(),
        "started_at": None,
        "completed_at": None,
        "output_path": None,
        "output_url": None,
        "error": None,
        "log_lines": [],
        "request": request.model_dump(),
    }
    active_jobs[job_id] = job

    # Check if InfiniteTalk is available
    vendor_dir = Path(config["paths"]["vendor_dir"])
    script_exists = (vendor_dir / "generate_infinitetalk.py").exists()

    # Start generation in background
    if script_exists:
        asyncio.create_task(run_generation_real(job_id, request))
    else:
        # Use mock generation for testing
        asyncio.create_task(run_generation_mock(job_id, request))

    return {
        "success": True,
        "job_id": job_id,
        "message": "Generation started",
        "mock_mode": not script_exists
    }


@app.get("/api/generate/{job_id}/status")
async def get_generation_status(job_id: str):
    """Get the status of a generation job."""
    if job_id not in active_jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    job = active_jobs[job_id]
    return {
        "id": job["id"],
        "status": job["status"],
        "progress": job["progress"],
        "current_step": job["current_step"],
        "message": job["message"],
        "created_at": job["created_at"],
        "started_at": job["started_at"],
        "completed_at": job["completed_at"],
        "output_url": job["output_url"],
        "error": job["error"],
    }


@app.get("/api/generate/{job_id}/stream")
async def stream_generation_progress(job_id: str):
    """Stream generation progress via Server-Sent Events."""
    if job_id not in active_jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    async def event_generator():
        while True:
            if job_id not in active_jobs:
                break

            job = active_jobs[job_id]

            data = {
                "status": job["status"],
                "progress": job["progress"],
                "current_step": job["current_step"],
                "message": job["message"],
                "output_url": job["output_url"],
                "error": job["error"],
            }

            yield f"data: {json_lib.dumps(data)}\n\n"

            if job["status"] in ["completed", "failed", "cancelled"]:
                break

            await asyncio.sleep(0.5)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    )


@app.post("/api/generate/{job_id}/cancel")
async def cancel_generation(job_id: str):
    """Cancel a running generation job."""
    if job_id not in active_jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    job = active_jobs[job_id]

    if job["status"] not in ["pending", "running"]:
        raise HTTPException(status_code=400, detail="Job is not running")

    job["cancelled"] = True

    # If there's a subprocess, terminate it
    if "process" in job and job["process"]:
        try:
            job["process"].terminate()
        except:
            pass

    return {"success": True, "message": "Cancellation requested"}


@app.get("/api/jobs")
async def list_jobs():
    """List all jobs (active and completed)."""
    jobs = []
    for job_id, job in active_jobs.items():
        jobs.append({
            "id": job["id"],
            "status": job["status"],
            "progress": job["progress"],
            "message": job["message"],
            "created_at": job["created_at"],
            "completed_at": job["completed_at"],
            "output_url": job["output_url"],
        })
    return {"jobs": sorted(jobs, key=lambda x: x["created_at"], reverse=True)}


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=config["server"]["host"],
        port=config["server"]["port"],
        reload=True,
    )
