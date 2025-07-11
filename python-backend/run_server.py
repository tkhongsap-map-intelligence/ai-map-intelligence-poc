#!/usr/bin/env python3
"""
Direct run script for FastAPI backend
"""
import subprocess
import sys
import os

# Set environment variables
os.environ['PYTHONPATH'] = '/home/runner/workspace'

# Run uvicorn server directly
if __name__ == "__main__":
    subprocess.run([
        sys.executable, 
        "-m", 
        "uvicorn", 
        "main:app", 
        "--host", "0.0.0.0", 
        "--port", "8000", 
        "--reload"
    ])