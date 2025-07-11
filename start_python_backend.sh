#!/bin/bash

# Start Python backend for AI Map Intelligent
echo "Starting Python FastAPI backend..."

# Kill existing Python processes
pkill -f "python.*main.py"
pkill -f "uvicorn.*main"

# Start the Python backend
cd python-backend
python main.py &

echo "Python backend started on port 5000"
echo "Backend PID: $!"