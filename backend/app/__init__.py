# backend/app/__init__.py
import os
from flask import Flask, render_template
from app.config import Config
from app.models import create_tables
from app.seed import seed_initial_data
from app.routes import auth_bp, inventory_bp, billing_bp, settings_bp


def create_app():
    template_dir = os.path.join(Config.BASE_DIR, "frontend", "templates")
    static_dir = os.path.join(Config.BASE_DIR, "frontend", "static")

    app = Flask(__name__, template_folder=template_dir, static_folder=static_dir)
    app.secret_key = Config.SECRET_KEY

    create_tables()
    seed_initial_data()

    app.register_blueprint(auth_bp)
    app.register_blueprint(inventory_bp)
    app.register_blueprint(billing_bp)
    app.register_blueprint(settings_bp)

    @app.route("/")
    def index():
        return render_template("index.html")

    return app
