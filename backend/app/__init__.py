# backend/app/__init__.py
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
import os


# Instance unique de db
db = SQLAlchemy()

def create_app(config_name='default'):
    app = Flask(__name__)
    
    # Charger la configuration
    from config import config
    app.config.from_object(config[config_name])
    
    # Initialiser les extensions
    db.init_app(app)
    CORS(app, origins=app.config['CORS_ORIGINS'])
    jwt = JWTManager(app)
    Migrate(app, db)  # ← nécessaire pour flask db migrate

    # Importer les modèles pour que Flask-Migrate les détecte
    with app.app_context():
        from app import models  # noqa: F401

    # Enregistrer les blueprints
    from .routes.auth import auth_bp
    from .routes.sessions import sessions_bp
    from .routes.stats import stats_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(sessions_bp, url_prefix='/api/sessions')
    app.register_blueprint(stats_bp, url_prefix='/api/stats')
    
    # Route de test
    @app.route('/api/health')
    def health_check():
        return {
            'status': 'healthy',
            'message': 'Think First AI Tracker API is running!',
            'version': '1.0.0',
            'services': ['auth', 'sessions', 'stats']
        }
    
    return app