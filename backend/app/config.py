import os


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-change-me")
    # Runtime connection, as the non-superuser app role
    DATABASE_URL = os.environ.get("DATABASE_URL")
    # Owner connection, used by migrations and the lesson importer only
    MIGRATION_DATABASE_URL = os.environ.get("MIGRATION_DATABASE_URL")
    CONTENT_DIR = os.environ.get("CONTENT_DIR", "/content")
    # Writing check (the AI correction). Without a key the endpoint answers 503.
    ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY")
    WRITING_MODEL = os.environ.get("WRITING_MODEL", "claude-haiku-4-5")
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")
