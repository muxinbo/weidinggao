from pathlib import Path
import os

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
BACKEND_DIR = BASE_DIR.parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = Path(os.getenv("DRAFT_DB_PATH", str(BACKEND_DIR / "draft.db")))

STATIC_DIR = BASE_DIR / "static"

load_dotenv(BACKEND_DIR / ".env")

GLM_API_KEY = os.getenv("GLM_API_KEY", "").strip()
GLM_BASE_URL = os.getenv("GLM_BASE_URL", "https://open.bigmodel.cn/api/paas/v4")
GLM_MODEL = os.getenv("GLM_MODEL", "glm-4-flash")
LLM_MODEL = GLM_MODEL
LLM_TIMEOUT = float(os.getenv("LLM_TIMEOUT", "40"))
LLM_ENABLED = bool(GLM_API_KEY)
