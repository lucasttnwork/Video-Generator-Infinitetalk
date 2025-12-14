#!/usr/bin/env python3
"""
Weight downloader for InfiniteTalk 3080 Studio.
Downloads model weights from HuggingFace.
"""

import subprocess
import sys
from pathlib import Path


def run_command(cmd: list[str]) -> bool:
    """Run a command and return success status."""
    print(f"\nRunning: {' '.join(cmd)}")
    result = subprocess.run(cmd)
    return result.returncode == 0


def download_weights():
    """Download all required model weights."""
    print("InfiniteTalk 3080 Studio - Weight Downloader")
    print("=" * 50)
    print("\nThis will download ~30GB of model weights.")
    print("Make sure you have enough disk space and a stable connection.")

    response = input("\nContinue? [y/N]: ")
    if response.lower() != "y":
        print("Aborted.")
        return 1

    weights_dir = Path(__file__).parent.parent / "weights"
    weights_dir.mkdir(exist_ok=True)

    downloads = [
        {
            "name": "Wan2.1-I2V-14B-480P",
            "repo": "Wan-AI/Wan2.1-I2V-14B-480P",
            "local_dir": weights_dir / "Wan2.1-I2V-14B-480P",
        },
        {
            "name": "chinese-wav2vec2-base",
            "repo": "TencentGameMate/chinese-wav2vec2-base",
            "local_dir": weights_dir / "chinese-wav2vec2-base",
        },
        {
            "name": "InfiniteTalk",
            "repo": "MeiGen-AI/InfiniteTalk",
            "local_dir": weights_dir / "InfiniteTalk",
        },
    ]

    success_count = 0

    for dl in downloads:
        print(f"\n[{dl['name']}]")
        if dl["local_dir"].exists():
            print(f"  Already exists at {dl['local_dir']}")
            success_count += 1
            continue

        cmd = [
            "huggingface-cli",
            "download",
            dl["repo"],
            "--local-dir",
            str(dl["local_dir"]),
        ]

        if run_command(cmd):
            print(f"  Downloaded successfully!")
            success_count += 1
        else:
            print(f"  Download failed!")

    print("\n" + "=" * 50)
    print(f"Downloaded {success_count}/{len(downloads)} models.")

    if success_count == len(downloads):
        print("All weights downloaded successfully!")
        return 0
    else:
        print("Some downloads failed. Please retry.")
        return 1


if __name__ == "__main__":
    sys.exit(download_weights())
