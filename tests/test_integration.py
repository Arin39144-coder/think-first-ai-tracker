"""
Test d'intégration complet de l'application
Teste l'ensemble du flux : authentification, sessions, statistiques
"""
import sys
import os
import json
import requests
from datetime import datetime, timedelta
import time

# Ajouter le chemin du projet
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Configuration
API_URL = 'http://localhost:5000/api'
TEST_USER = {
    'nom': 'Integration Test',
    'email': f'test_{int(time.time())}@example.com',
    'mot_de_passe': 'test123456'
}

class IntegrationTest:
    """Test d'intégration complet"""
    
    def __init__(self):
        self.token = None
        self.user_id = None
        self.session_id = None
        self.results = []
    
    def log(self, message, status='INFO'):
        """Afficher un message de log"""
        prefix = {
            'INFO': 'ℹ️',
            'SUCCESS': '✅',
            'ERROR': '❌',
            'WARNING': '⚠️'
        }.get(status, 'ℹ️')
        print(f"{prefix} {message}")
        self.results.append({'message': message, 'status': status})
    
    def test_health(self):
        """Test 1: Vérifier que l'API est accessible"""
        try:
            response = requests.get(f"{API_URL}/health", timeout=5)
            if response.status_code == 200:
                self.log("API accessible", 'SUCCESS')
                return True
            else:
                self.log(f"API indisponible: {response.status_code}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur de connexion à l'API: {e}", 'ERROR')
            return False
    
    def test_register(self):
        """Test 2: Inscription d'un utilisateur"""
        try:
            response = requests.post(f"{API_URL}/auth/register", json=TEST_USER)
            
            if response.status_code == 201:
                data = response.json()
                self.user_id = data.get('user', {}).get('id')
                self.log(f"Utilisateur créé: {TEST_USER['email']} (ID: {self.user_id})", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur d'inscription: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_login(self):
        """Test 3: Connexion de l'utilisateur"""
        try:
            response = requests.post(f"{API_URL}/auth/login", json={
                'email': TEST_USER['email'],
                'mot_de_passe': TEST_USER['mot_de_passe']
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access_token')
                self.log("Connexion réussie", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur de connexion: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_create_session(self):
        """Test 4: Création d'une session IA"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            data = {
                'plateforme': 'ChatGPT',
                'temps_reflexion': 5
            }
            
            response = requests.post(f"{API_URL}/sessions/", json=data, headers=headers)
            
            if response.status_code == 201:
                session_data = response.json()
                self.session_id = session_data.get('session', {}).get('id')
                self.log(f"Session créée: {self.session_id}", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur de création de session: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_submit_questionnaire(self):
        """Test 5: Soumission d'un questionnaire"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            data = {
                'probleme': 'Comment optimiser ce code ?',
                'tentative': 'J\'ai essayé de refactoriser manuellement',
                'temps_reflexion': 10,
                'solution_envisagee': 'Utiliser une approche plus modulaire',
                'a_trouve_solution': True
            }
            
            response = requests.post(
                f"{API_URL}/sessions/{self.session_id}/questionnaire",
                json=data,
                headers=headers
            )
            
            if response.status_code == 200:
                self.log("Questionnaire soumis avec succès", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur de soumission: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_end_session(self):
        """Test 6: Fin de session"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            response = requests.put(
                f"{API_URL}/sessions/{self.session_id}/end",
                headers=headers
            )
            
            if response.status_code == 200:
                self.log("Session terminée avec succès", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur de fin de session: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_get_stats(self):
        """Test 7: Récupération des statistiques"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            # Statistiques quotidiennes
            response = requests.get(f"{API_URL}/stats/daily", headers=headers)
            if response.status_code == 200:
                self.log("Statistiques quotidiennes récupérées", 'SUCCESS')
            else:
                self.log(f"Erreur stats quotidiennes: {response.text}", 'ERROR')
                return False
            
            # Statistiques hebdomadaires
            response = requests.get(f"{API_URL}/stats/weekly", headers=headers)
            if response.status_code == 200:
                self.log("Statistiques hebdomadaires récupérées", 'SUCCESS')
            else:
                self.log(f"Erreur stats hebdomadaires: {response.text}", 'ERROR')
                return False
            
            # Score de dépendance
            response = requests.get(f"{API_URL}/stats/score", headers=headers)
            if response.status_code == 200:
                score_data = response.json()
                self.log(f"Score de dépendance: {score_data.get('score', 0)}", 'SUCCESS')
            else:
                self.log(f"Erreur score: {response.text}", 'ERROR')
                return False
            
            return True
            
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_get_advice(self):
        """Test 8: Récupération des conseils"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            response = requests.get(f"{API_URL}/stats/advice", headers=headers)
            
            if response.status_code == 200:
                advice = response.json()
                self.log(f"Conseils récupérés: {len(advice)} conseils", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur conseils: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_get_challenge(self):
        """Test 9: Récupération du défi du jour"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            
            response = requests.get(f"{API_URL}/stats/challenge/daily", headers=headers)
            
            if response.status_code == 200:
                challenge = response.json()
                self.log(f"Défi du jour: {challenge.get('titre', 'N/A')}", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur défi: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def test_update_profile(self):
        """Test 10: Mise à jour du profil"""
        try:
            headers = {'Authorization': f'Bearer {self.token}'}
            data = {'nom': 'Integration Test Updated'}
            
            response = requests.put(f"{API_URL}/auth/me", json=data, headers=headers)
            
            if response.status_code == 200:
                self.log("Profil mis à jour avec succès", 'SUCCESS')
                return True
            else:
                self.log(f"Erreur mise à jour profil: {response.text}", 'ERROR')
                return False
        except Exception as e:
            self.log(f"Erreur: {e}", 'ERROR')
            return False
    
    def run_all_tests(self):
        """Exécuter tous les tests"""
        print("\n" + "=" * 60)
        print("🧪 TEST D'INTÉGRATION COMPLET - Think First AI Tracker")
        print("=" * 60 + "\n")
        
        # Liste des tests
        tests = [
            ('Vérification de l\'API', self.test_health),
            ('Inscription utilisateur', self.test_register),
            ('Connexion utilisateur', self.test_login),
            ('Création de session IA', self.test_create_session),
            ('Soumission questionnaire', self.test_submit_questionnaire),
            ('Fin de session', self.test_end_session),
            ('Récupération statistiques', self.test_get_stats),
            ('Récupération conseils', self.test_get_advice),
            ('Récupération défi du jour', self.test_get_challenge),
            ('Mise à jour profil', self.test_update_profile)
        ]
        
        success_count = 0
        
        for name, test_func in tests:
            print(f"\n🔍 Test: {name}")
            if test_func():
                success_count += 1
        
        print("\n" + "=" * 60)
        print(f"📊 RÉSULTATS: {success_count}/{len(tests)} tests réussis")
        print("=" * 60)
        
        if success_count == len(tests):
            print("🎉 TOUS LES TESTS ONT RÉUSSI !")
            print("🚀 L'application est prête à être utilisée.")
        else:
            print("⚠️ Certains tests ont échoué. Vérifiez les erreurs ci-dessus.")
        
        return success_count == len(tests)

if __name__ == '__main__':
    # Vérifier que le backend est en cours d'exécution
    try:
        requests.get(f"{API_URL}/health", timeout=2)
    except:
        print("❌ Le backend n'est pas accessible.")
        print("   Veuillez lancer le backend avec: cd backend && python run.py")
        sys.exit(1)
    
    # Exécuter les tests
    test = IntegrationTest()
    success = test.run_all_tests()
    
    sys.exit(0 if success else 1)