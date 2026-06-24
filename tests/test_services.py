# tests/test_services.py
"""
Script de test pour les services
"""
import sys
import os

# Ajouter le dossier backend au path
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'backend'))

from app import create_app, db                          # ← pas backend.app
from app.models import Utilisateur, SessionIA, Questionnaire
from app.services import DependencyScoreCalculator, AdviceGenerator, StatsService
from datetime import datetime, timedelta
import random

def create_test_data():
    """Créer des données de test"""
    app = create_app()
    with app.app_context():
        user = Utilisateur.query.filter_by(email='test_services@example.com').first()
        if not user:
            user = Utilisateur(
                nom='Test Services',
                email='test_services@example.com',
                mot_de_passe='hashed_password'
            )
            db.session.add(user)
            db.session.commit()
        
        # Créer des sessions de test (30 jours)
        for i in range(30):
            date = datetime.utcnow() - timedelta(days=i)
            nb_sessions = random.randint(1, 5)
            
            for j in range(nb_sessions):
                heure = random.randint(8, 22)
                minute = random.randint(0, 59)
                debut = date.replace(hour=heure, minute=minute, second=0)
                duree = random.randint(5, 60)
                fin = debut + timedelta(minutes=duree)
                
                session = SessionIA(
                    utilisateur_id=user.id,
                    plateforme=random.choice(['ChatGPT', 'Google Gemini', 'Claude AI']),
                    debut=debut,
                    fin=fin,
                    duree=duree,
                    a_termine=True
                )
                db.session.add(session)
                
                # Ajouter un questionnaire pour 70% des sessions
                if random.random() < 0.7:
                    questionnaire = Questionnaire(
                        utilisateur_id=user.id,
                        session=session,
                        probleme='Problème de test',
                        tentative='Tentative de test',
                        temps_reflexion=random.randint(2, 10),
                        a_trouve_solution=random.choice([True, False])
                    )
                    db.session.add(questionnaire)
        
        db.session.commit()
        print(f"Donnees de test creees pour l'utilisateur {user.id}")
        return user.id

def test_dependency_score(user_id):
    """Test du calcul du score de dépendance"""
    app = create_app()
    with app.app_context():
        print("\n" + "=" * 50)
        print("Test du score de dependance")
        print("=" * 50)
        
        score = DependencyScoreCalculator.calculate_score(user_id, 'quotidien')
        print(f"\nScore quotidien:")
        print(f"   Score: {score['score']}")
        print(f"   Niveau: {score['niveau']}")
        
        score = DependencyScoreCalculator.calculate_score(user_id, 'hebdomadaire')
        print(f"\nScore hebdomadaire:")
        print(f"   Score: {score['score']}")
        print(f"   Niveau: {score['niveau']}")
        
        DependencyScoreCalculator.save_score(user_id, 'quotidien')
        print(f"\nScore sauvegarde avec succes")

def test_advice(user_id):
    """Test des conseils"""
    app = create_app()
    with app.app_context():
        print("\n" + "=" * 50)
        print("Test des conseils")
        print("=" * 50)
        
        advice = AdviceGenerator.generate_advice(user_id)
        print("\nConseils personnalises:")
        for i, a in enumerate(advice, 1):
            print(f"\n{i}. {a['titre']}")
            print(f"   {a['message']}")
            print(f"   Type: {a['type']}")
        
        challenge = AdviceGenerator.get_daily_challenge(user_id)
        print(f"\nDefi quotidien:")
        print(f"   {challenge['titre']}")
        print(f"   {challenge['description']}")
        print(f"   Points: {challenge['points']}")

def test_stats(user_id):
    """Test des statistiques"""
    app = create_app()
    with app.app_context():
        print("\n" + "=" * 50)
        print("Test des statistiques")
        print("=" * 50)
        
        daily = StatsService.get_daily_stats(user_id)
        print(f"\nStatistiques quotidiennes:")
        print(f"   Sessions: {daily['nb_sessions']}")
        print(f"   Duree totale: {daily['duree_totale']} min")
        print(f"   Duree moyenne: {daily['duree_moyenne']:.1f} min")
        
        weekly = StatsService.get_weekly_stats(user_id)
        print(f"\nStatistiques hebdomadaires:")
        print(f"   Total sessions: {weekly['total_sessions']}")
        print(f"   Duree totale: {weekly['duree_totale']} min")
        print(f"   Tendance: {weekly['tendance']}")
        
        global_stats = StatsService.get_global_stats(user_id)
        print(f"\nStatistiques globales:")
        print(f"   Total sessions: {global_stats['total_sessions']}")
        print(f"   Duree totale: {global_stats['duree_totale']} min")
        print(f"   Niveau actuel: {global_stats['niveau']}")
        print(f"   Points: {global_stats['points_totaux']}")

def main():
    print("=" * 50)
    print("Test des services Think First AI Tracker")
    print("=" * 50)
    
    try:
        user_id = create_test_data()
        test_dependency_score(user_id)
        test_advice(user_id)
        test_stats(user_id)
        
        print("\n" + "=" * 50)
        print("Tous les tests des services ont reussi !")
        print("=" * 50)
        
    except Exception as e:
        print(f"\nErreur: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()