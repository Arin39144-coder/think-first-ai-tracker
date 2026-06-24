import os
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

class Config:
    # Configuration générale
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-change-in-production'
    
    # Configuration de la base de données (Windows)
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'mysql+pymysql://root:root@localhost:3306/think_first_ai'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # JWT Configuration
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'jwt-secret-key-change-in-production'
    JWT_ACCESS_TOKEN_EXPIRES = 3600  # 1 heure
    
    # CORS Configuration
    CORS_ORIGINS = ['http://localhost:8000', 'http://localhost:5000', 'http://127.0.0.1:5000']
    
    # Configuration de l'application
    DEBUG = os.environ.get('DEBUG', 'True') == 'True'
    PORT = int(os.environ.get('PORT', 5000))
    
    # Configuration de l'extension Chrome
    EXTENSION_ID = os.environ.get('EXTENSION_ID', 'your-extension-id')
    
    # Limites
    MAX_THINK_TIME = 30  # minutes
    MIN_THINK_TIME = 5   # minutes

class DevelopmentConfig(Config):
    DEBUG = True
    SQLALCHEMY_ECHO = True

class ProductionConfig(Config):
    DEBUG = False
    SQLALCHEMY_ECHO = False
    SECRET_KEY = os.environ.get('SECRET_KEY')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')
    if not SECRET_KEY or not JWT_SECRET_KEY:
        raise ValueError("Les clés SECRET_KEY et JWT_SECRET_KEY doivent être définies en production")

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}