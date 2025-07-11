#!/usr/bin/env python3
"""
Run Python FastAPI backend for AI Map Intelligent
"""
import uvicorn
import os
from pathlib import Path

# Add current directory to path
import sys
sys.path.append(str(Path(__file__).parent))

# Import the FastAPI app
from python_backend.main import app

if __name__ == "__main__":
    # Run the FastAPI server
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )