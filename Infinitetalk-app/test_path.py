#!/usr/bin/env python
"""Test config path resolution."""
from pathlib import Path

# Simulating what files.py does
files_py_path = Path("C:/Users/Lucas/OneDrive/Documentos/PROJETOS - CODE/Claude-Code-Projects/Video-Generator-InfiniteTalk/Infinitetalk-app/backend/routers/files.py")
config_path = files_py_path.parent.parent.parent / "config.yaml"
print(f"files.py path: {files_py_path}")
print(f"Config path: {config_path}")
print(f"Exists: {config_path.exists()}")
