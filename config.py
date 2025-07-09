import os
from typing import Optional
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
env_path = Path(__file__).parent / '.env'
load_dotenv(dotenv_path=env_path)

class Config:
    """Application configuration"""

    # === Project Paths ===
    BASE_DIR: Path = Path(__file__).parent

    # === Azure OpenAI Config ===
    AZURE_OPENAI_API_KEY: str = os.getenv("AZURE_OPENAI_API_KEY", "")
    AZURE_OPENAI_ENDPOINT: str = os.getenv("AZURE_OPENAI_ENDPOINT", "")

    @property
    def is_azure_configured(self) -> bool:
        return bool(self.AZURE_OPENAI_API_KEY and self.AZURE_OPENAI_ENDPOINT)

    # === Database Config ===
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./app.db")

    # === Weather APIs ===
    AQICN_KEY: str = os.getenv("AQICN_KEY", "")
    TMD_API_KEY: str = os.getenv("TMD_API_KEY", "")
    IQAIR_KEY: str = os.getenv("IQAIR_KEY", "")

    @property
    def available_weather_apis(self) -> list[str]:
        """Return list of configured weather API names"""
        apis = []
        if self.AQICN_KEY:
            apis.append("AQICN")
        if self.TMD_API_KEY:
            apis.append("TMD")
        if self.IQAIR_KEY:
            apis.append("IQAIR")
        return apis

    # === Map API ===
    LONGDO_API_KEY: str = os.getenv("LONGDO_API_KEY", "")

    @property
    def is_map_configured(self) -> bool:
        return bool(self.LONGDO_API_KEY)

    def validate(self) -> list[str]:
        """Validate configuration and return list of missing required settings"""
        missing = []

        # Check required Azure settings
        if not self.AZURE_OPENAI_API_KEY:
            missing.append("AZURE_OPENAI_API_KEY")
        if not self.AZURE_OPENAI_ENDPOINT:
            missing.append("AZURE_OPENAI_ENDPOINT")

        # Check required map settings    
        if not self.LONGDO_API_KEY:
            missing.append("LONGDO_API_KEY")

        return missing

    def __str__(self) -> str:
        """Return string representation of config (with sensitive values masked)"""
        return f"""
        === Application Configuration ===
        Database URL: {self.DATABASE_URL}
        Azure OpenAI Configured: {self.is_azure_configured}
        Available Weather APIs: {', '.join(self.available_weather_apis)}
        Map API Configured: {self.is_map_configured}
        """

if __name__ == "__main__":
    # Create test instance and print configuration
    config = Config()
    print(config)

    # Print validation results
    missing_settings = config.validate()
    if missing_settings:
        print(f"\nWarning: Missing required configuration: {', '.join(missing_settings)}")

