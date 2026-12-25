from flask import Flask
from flask_cors import CORS

from .cli import import_lessons_command
from .config import Config
from .db import init_db
from .health import bp as health_bp
from .lessons import bp as lessons_bp
from .writing import bp as writing_bp


def create_app(config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if config:
        app.config.update(config)

    CORS(app, origins=app.config["CORS_ORIGINS"])
    init_db(app)
    app.register_blueprint(health_bp)
    app.register_blueprint(lessons_bp)
    app.register_blueprint(writing_bp)
    app.cli.add_command(import_lessons_command)
    return app
