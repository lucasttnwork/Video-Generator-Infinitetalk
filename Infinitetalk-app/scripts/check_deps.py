#!/usr/bin/env python3
"""
Dependency checker for InfiniteTalk 3080 Studio.
Validates that all required tools and weights are available.
"""

import shutil
import sys
from pathlib import Path

import yaml

# Load configuration
CONFIG_PATH = Path(__file__).parent.parent / "config.yaml"


def check_dependencies():
    """Check all required dependencies and report status."""
    print("InfiniteTalk 3080 Studio - Dependency Check")
    print("=" * 50)

    with open(CONFIG_PATH, "r") as f:
        config = yaml.safe_load(f)

    results = {}
    all_ok = True

    # Check system tools
    print("\n[System Tools]")
    for tool in ["ffmpeg", "ffprobe"]:
        path = shutil.which(tool)
        ok = path is not None
        results[tool] = ok
        status = f"OK ({path})" if ok else "MISSING"
        print(f"  {tool}: {status}")
        if not ok:
            all_ok = False

    # Check binary tools
    print("\n[Binary Tools]")
    binaries = {
        "RIFE": config["paths"]["rife_binary"],
        "RealESRGAN": config["paths"]["realesrgan_binary"],
    }
    for name, path in binaries.items():
        ok = Path(path).exists()
        results[name.lower()] = ok
        status = "OK" if ok else f"MISSING ({path})"
        print(f"  {name}: {status}")
        if not ok:
            all_ok = False

    # Check model weights
    print("\n[Model Weights]")
    weights = {
        "Wan2.1-I2V-14B-480P": config["paths"]["ckpt_dir"],
        "chinese-wav2vec2-base": config["paths"]["wav2vec_dir"],
        "InfiniteTalk": config["paths"]["infinitetalk_dir"],
    }
    for name, path in weights.items():
        ok = Path(path).exists()
        results[f"weights_{name}"] = ok
        status = "OK" if ok else f"MISSING ({path})"
        print(f"  {name}: {status}")
        if not ok:
            all_ok = False

    # Check vendor
    print("\n[Vendor]")
    vendor_path = config["paths"]["vendor_dir"]
    ok = Path(vendor_path).exists()
    results["vendor_infinitetalk"] = ok
    status = "OK" if ok else f"MISSING ({vendor_path})"
    print(f"  InfiniteTalk repo: {status}")
    if not ok:
        all_ok = False

    # Summary
    print("\n" + "=" * 50)
    if all_ok:
        print("All dependencies OK!")
        return 0
    else:
        print("Some dependencies are missing. Please install them before running.")
        return 1


if __name__ == "__main__":
    sys.exit(check_dependencies())
