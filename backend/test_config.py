#!/usr/bin/env python
"""
Script de test pour Windows
Vérifie que tout est bien configuré
"""
import sys
import os

def test_imports():
    """Tester les imports"""
    try:
        from flask import Flask
        from flask_cors import CORS
        from flask_sqlalchemy import SQLAlchemy
        from flask_jwt_extended import JWTManager
        print("✅ Bibliothèques installées")
        return True
    except ImportError as e:
        print(f"❌ Erreur: {e}")
        return False

def test_env():
    """Tester l'environnement"""
    try:
        from dotenv import load_dotenv
        load_dotenv()
        print("✅ .env chargé")
        return True
    except Exception as e:
        print(f"❌ Erreur: {e}")
        return False

def test_database():
    """Tester la connexion à MySQL"""
    try:
        import pymysql
        connection = pymysql.connect(
            host='localhost',
            user='tracker',
            password='1234',
            database='think_first_ai'
        )
        connection.close()
        print("✅ Connexion MySQL réussie")
        return True
    except Exception as e:
        print(f"❌ Erreur de connexion MySQL: {e}")
        print("   Vérifiez que MySQL est démarré")
        print("   Vérifiez le mot de passe root")
        return False

def main():
    print("=" * 50)
    print("🧪 Test de configuration - Think First AI Tracker")
    print("=" * 50)
    
    tests = [
        ("Imports Python", test_imports),
        ("Variables d'environnement", test_env),
        ("Base de données", test_database)
    ]
    
    success = True
    for name, test in tests:
        print(f"\n🔍 Test: {name}")
        if not test():
            success = False
    
    print("\n" + "=" * 50)
    if success:
        print("✅ Tous les tests ont réussi !")
        print("\n🚀 Pour lancer l'application:")
        print("   cd backend")
        print("   venv\\Scripts\\activate")
        print("   python run.py")
    else:
        print("❌ Certains tests ont échoué")
    
    return success

if __name__ == "__main__":
    sys.exit(0 if main() else 1)