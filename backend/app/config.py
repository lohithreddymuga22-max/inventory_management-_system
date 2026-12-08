import os


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "hanuman-enterprises-secret-key-2026")
    BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    _db_dir = "/tmp" if os.environ.get("VERCEL") else BASE_DIR
    DB_PATH = os.path.join(_db_dir, "hanuman_erp.db")
