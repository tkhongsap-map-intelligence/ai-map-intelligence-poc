#!/usr/bin/env python3
"""
Run the Azure OpenAI Responses API backend
"""

import os
import sys
import uvicorn

# Add current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    # Run the responses backend
    uvicorn.run(
        "python-backend.chat_responses:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        access_log=True
    )