#!/usr/bin/env python
"""Test import of files router."""
try:
    from backend.routers import files
    print("Import OK")
    print(f"Router: {files.router}")
except Exception as e:
    print(f"Import failed: {e}")
    import traceback
    traceback.print_exc()
