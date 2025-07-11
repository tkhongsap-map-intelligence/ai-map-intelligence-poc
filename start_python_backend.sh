#!/bin/bash

# Start Python FastAPI backend
cd python-backend
export PYTHONPATH="${PYTHONPATH}:/home/runner/workspace"
python main.py