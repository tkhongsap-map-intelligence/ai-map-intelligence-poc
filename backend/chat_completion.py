import sys
from pathlib import Path

# Add project root to Python path
project_root = Path(__file__).parent.parent.parent.parent
sys.path.append(str(project_root))

from config import Config

# Initialize configuration
config = Config()

# Azure OpenAI Configuration
AZURE_API_VERSION = "2025-01-01-preview"
AZURE_OPENAI_MODEL_NAME = "gpt-4.1-mini"
AZURE_OPENAI_DEPLOYMENT = "gpt-4.1-mini"

# Config object for Chat Completion
CHAT_COMPLETION_CONFIG = {
    "api_key": config.AZURE_OPENAI_API_KEY,
    "endpoint": config.AZURE_OPENAI_ENDPOINT,
    "api_version": AZURE_API_VERSION,
    "model_name": AZURE_OPENAI_MODEL_NAME,
    "deployment": AZURE_OPENAI_DEPLOYMENT,
}

if __name__ == "__main__":
    print("=== Chat Completion Configuration ===")
    for key, value in CHAT_COMPLETION_CONFIG.items():
        # Mask sensitive values
        if key in ["api_key"]:
            print(f"{key}: {'*' * 8}")
        else:
            print(f"{key}: {value if value else 'Not configured'}")

    # Print Azure configuration status
    print(f"\nAzure OpenAI Configured: {config.is_azure_configured}")