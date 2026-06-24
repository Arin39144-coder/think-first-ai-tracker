"""
Script de test pour la base de données
Teste la création des tables et des relations
"""
import sys
import os

# Ajouter le chemin du projet
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app import create_app, db
from backend.app.models import Utilisateur, SessionIA, Questionnaire, Defi
from datetime import datetime, timedelta

def test_create_user():
    """Test de création d'utilisateur"""
    app = create_app()
    with app.app_context():
        # Créer un utilisateur de test
        user = Utilisateur(
            nom='Test User',
            email='test@example.com',
            mot_de_passe='hashed_password'
        )
        db.session.add(user)
        db.session.commit()
        
        print(f"✅ Utilisateur créé: {user.nom} (ID: {user.id})")
        return user.id

def test_create_session(user_id):
    """Test de création de session"""
    app = create_app()
    with app.app_context():
        session = SessionIA(
            utilisateur_id=user_id,
            plateforme='ChatGPT',
            debut=datetime.now(),
            temps_reflexion_choisi=5
        )
        db.session.add(session)
        db.session.commit()
        
        print(f"✅ Session créée: {session.plateforme} (ID: {session.id})")
        return session.id

def test_create_questionnaire(user_id, session_id):
    """Test de création de questionnaire"""
    app = create_app()
    with app.app_context():
        questionnaire = Questionnaire(
            utilisateur_id=user_id,
            session_id=session_id,
            probleme='Comment résoudre ce problème ?',
            tentative='J\'ai essayé de chercher sur Google',
            temps_reflexion=10,
            solution_envisagee='Utiliser une boucle for'
        )
        db.session.add(questionnaire)
        db.session.commit()
        
        print(f"✅ Questionnaire créé pour la session {session_id}")

def test_get_defis():
    """Test de récupération des défis"""
    app = create_app()
    with app.app_context():
        defis = Defi.query.all()
        print(f"✅ {len(defis)} défis disponibles:")
        for defi in defis:
            print(f"   - {defi.titre} ({defi.points} pts)")

def test_sessions_by_user(user_id):
    """Test de récupération des sessions d'un utilisateur"""
    app = create_app()
    with app.app_context():
        sessions = SessionIA.query.filter_by(utilisateur_id=user_id).all()
        print(f"✅ {len(sessions)} sessions trouvées pour l'utilisateur")
        
        for session in sessions:
            print(f"   - {session.plateforme}: {session.debut}")

def main():
    print("=" * 50)
    print("🧪 Test de la base de données")
    print("=" * 50)
    
    try:
        # Créer un utilisateur
        user_id = test_create_user()
        
        # Créer une session
        session_id = test_create_session(user_id)
        
        # Créer un questionnaire
        test_create_questionnaire(user_id, session_id)
        
        # Afficher les défis
        test_get_defis()
        
        # Afficher les sessions
        test_sessions_by_user(user_id)
        
        print("\n" + "=" * 50)
        print("✅ Tous les tests de base de données ont réussi !")
        print("=" * 50)
        
    except Exception as e:
        print(f"\n❌ Erreur: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()