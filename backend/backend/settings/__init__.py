import os
from pathlib import Path
from dotenv import load_dotenv

# settings/__init__.py -> backend/backend/settings/__init__.py
# ৩ ধাপ উপরে গেলে backend/, ৪ ধাপ উপরে গেলে প্রজেক্ট রুট (hotel_management/)
BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR.parent / '.env')

APP_ENV = os.environ.get('APP_ENV', 'development').lower()

if APP_ENV == 'production':
    from .prod import *  # noqa: F403, F401
else:
    from .dev import *  # noqa: F403, F401