import os


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "hanuman-enterprises-secret-key-2026")
    BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    DB_PATH = os.path.join(BASE_DIR, "hanuman_erp.db")
