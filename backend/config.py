import os

class Settings:
    PROJECT_NAME: str = "Order Management AI Agent Platform"
    # Fallback to local SQLite database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./orders.db")
    
    # API key placeholders
    OPENROUTER_API_KEY: str = os.getenv("OPENROUTER_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    
    # Mock data settings
    SIMULATION_SPEED_SEC: float = 1.0  # Speed multiplier for simulated agent steps

settings = Settings()
