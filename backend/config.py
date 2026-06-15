import os

# Manual helper to load .env file if present
def load_dotenv(env_path=".env"):
    # Check current directory (e.g. if run from backend/)
    if not os.path.exists(env_path):
        # Check parent directory (e.g. if run from project root)
        env_path = os.path.join("..", ".env")
    
    if os.path.exists(env_path):
        try:
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if "=" in line:
                        key, val = line.split("=", 1)
                        key = key.strip()
                        val = val.strip().strip("'").strip('"')
                        # Only set if not already present in environment
                        if key not in os.environ:
                            os.environ[key] = val
        except Exception as e:
            print(f"Warning: Failed to load .env file: {e}")

load_dotenv()

class Settings:
    PROJECT_NAME: str = "Project Defense AI"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./project_defense.db")
    
    # JWT security config
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-key-project-defense-ai-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # GitHub API Config
    GITHUB_TOKEN: str = os.getenv("GITHUB_TOKEN", "")

    # Gemini AI Config
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

settings = Settings()

