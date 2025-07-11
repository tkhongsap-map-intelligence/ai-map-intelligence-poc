#!/usr/bin/env python3
"""
Run Python FastAPI backend for AI Map Intelligent
"""

import os
import sys
import uvicorn

# Add current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    # Run the main backend
    uvicorn.run(
        "python-backend.main:app",
        host="0.0.0.0",
        port=5000,
        reload=True,
        access_log=True
    )