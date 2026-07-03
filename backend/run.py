import os
import sys
from flask.cli import with_appcontext
from flask import send_from_directory

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from app.models import Utilisateur, SessionIA, Questionnaire, Score, Defi, ProgressionDefi, Notification

# Créer l'application
app = create_app()

# ← Route dashboard ici, AVANT if __name__
@app.route('/dashboard/')
@app.route('/dashboard/<path:filename>')
def dashboard(filename='index.html'):
    dashboard_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dashboard')
    return send_from_directory(dashboard_path, filename)

@app.cli.command("init-db")
@with_appcontext
def init_db():
    """Initialiser la base de données avec les tables et données de test"""
    db.create_all()
    print("Tables créées avec succès")
    
    if Defi.query.count() == 0:
        defis = [
            Defi(
                titre='Réflexion avant IA',
                description='Avant d\'utiliser une IA, réfléchissez à votre problème pendant 5 minutes',
                type='quotidien',
                points=10,
                categorie='réflexion'
            ),
            Defi(
                titre='Sans IA aujourd\'hui',
                description='Résoudre un problème sans utiliser l\'IA',
                type='quotidien',
                points=20,
                categorie='autonomie'
            ),
            Defi(
                titre='Vérification critique',
                description='Utiliser l\'IA pour vérifier votre réponse, pas pour la générer',
                type='quotidien',
                points=15,
                categorie='analyse'
            ),
            Defi(
                titre='Résumé manuel',
                description='Écrire un résumé de 500 mots sans IA',
                type='hebdomadaire',
                points=30,
                categorie='rédaction'
            ),
            Defi(
                titre='Algorithme sans IA',
                description='Programmer un algorithme complexe sans assistance',
                type='hebdomadaire',
                points=25,
                categorie='programmation'
            )
        ]
        db.session.add_all(defis)
        db.session.commit()
        print("Défis de test créés")
    
    print("Base de données initialisée avec succès !")

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('DEBUG', 'True') == 'True'
    
    print(f"Lancement de l'application sur http://localhost:{port}")
    print(f"Mode DEBUG: {debug}")
    print("Commandes disponibles:")
    print("   flask init-db  - Initialiser la base de données")
    
    app.run(
        host='0.0.0.0',
        port=port,
        debug=debug
    )