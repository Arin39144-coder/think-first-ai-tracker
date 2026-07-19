# backend/app/services/dependency_score.py
"""
Service de calcul du score de dépendance à l'IA
"""
from datetime import datetime, timedelta
import math
import json
from app import db  # ← depuis app, pas app.models
from app.models import SessionIA, Questionnaire, Score, Utilisateur

class DependencyScoreCalculator:
    """Calculateur du score de dépendance"""
    
    LEVELS = {
        'Faible': (0, 30),
        'Modéré': (31, 60),
        'Élevé': (61, 80),
        'Critique': (81, 100)
    }
    
    WEIGHTS = {
        'frequence': 0.40,
        'duree': 0.30,
        'reflexion': 0.20,
        'regularite': 0.10
    }
    
    @classmethod
    def calculate_score(cls, utilisateur_id, periode='quotidien'):
        sessions = cls._get_sessions(utilisateur_id, periode)
        questionnaires = cls._get_questionnaires(utilisateur_id, periode)
        utilisateur = Utilisateur.query.get(utilisateur_id)
        
        if not sessions:
            return cls._default_score()
        
        score_frequence = cls._calculate_frequence(sessions, periode)
        score_duree = cls._calculate_duree(sessions)
        score_reflexion = cls._calculate_reflexion(sessions, questionnaires)
        score_regularite = cls._calculate_regularite(sessions)
        
        # Correction : les scores sont déjà sur 0-100, on fait juste une moyenne pondérée
        score_total = (
            score_frequence * cls.WEIGHTS['frequence'] +
            score_duree * cls.WEIGHTS['duree'] +
            score_reflexion * cls.WEIGHTS['reflexion'] +
            score_regularite * cls.WEIGHTS['regularite']
        )
        # Pas besoin de re-multiplier par 100/somme puisque la somme des poids = 1
        
        score_total = round(score_total, 2)
        niveau = cls._get_level(score_total)
        
        details = {
            'frequence': {
                'score': round(score_frequence, 2),
                'valeur': len(sessions),
                'description': f"{len(sessions)} sessions sur la période"
            },
            'duree': {
                'score': round(score_duree, 2),
                'valeur': cls._average_duration(sessions),
                'description': f"Moyenne de {cls._average_duration(sessions):.1f} min par session"
            },
            'reflexion': {
                'score': round(score_reflexion, 2),
                'valeur': len(questionnaires) / len(sessions) if sessions else 0,
                'description': f"{len(questionnaires)} questionnaires sur {len(sessions)} sessions"
            },
            'regularite': {
                'score': round(score_regularite, 2),
                'valeur': cls._calculate_regularity_score(sessions),
                'description': f"Régularité: {cls._calculate_regularity_score(sessions):.1f}%"
            }
        }
        
        return {
            'score': score_total,
            'niveau': niveau,
            'details': details,
            'periode': periode,
            'date_calcul': datetime.utcnow().date().isoformat()
        }
    
    @classmethod
    def _get_sessions(cls, utilisateur_id, periode):
        now = datetime.utcnow()
        if periode == 'quotidien':
            debut = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif periode == 'hebdomadaire':
            debut = now - timedelta(days=7)
        elif periode == 'mensuel':
            debut = now - timedelta(days=30)
        else:
            debut = now - timedelta(days=1)
        
        return SessionIA.query.filter(
            SessionIA.utilisateur_id == utilisateur_id,
            SessionIA.debut >= debut,
            SessionIA.a_termine == True
        ).all()
    
    @classmethod
    def _get_questionnaires(cls, utilisateur_id, periode):
        now = datetime.utcnow()
        if periode == 'quotidien':
            debut = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif periode == 'hebdomadaire':
            debut = now - timedelta(days=7)
        elif periode == 'mensuel':
            debut = now - timedelta(days=30)
        else:
            debut = now - timedelta(days=1)
        
        return Questionnaire.query.filter(
            Questionnaire.utilisateur_id == utilisateur_id,
            Questionnaire.date_reponse >= debut
        ).all()
    
    @classmethod
    def _calculate_frequence(cls, sessions, periode):
        nb_sessions = len(sessions)
        if periode == 'quotidien':
            max_attendu = 10
        elif periode == 'hebdomadaire':
            max_attendu = 50
        else:
            max_attendu = 200
        return min(100, (nb_sessions / max_attendu) * 100)
    
    @classmethod
    def _calculate_duree(cls, sessions):
        if not sessions:
            return 0
        durees = [s.duree for s in sessions if s.duree > 0]
        if not durees:
            return 0
        duree_moyenne = sum(durees) / len(durees)
        if duree_moyenne <= 5:
            return 10
        elif duree_moyenne <= 15:
            return 30
        elif duree_moyenne <= 30:
            return 50
        elif duree_moyenne <= 45:
            return 70
        elif duree_moyenne <= 60:
            return 85
        else:
            return 100
    
    @classmethod
    def _calculate_reflexion(cls, sessions, questionnaires):
        if not sessions:
            return 0
        taux = len(questionnaires) / len(sessions)
        if taux >= 0.8:
            return 10
        elif taux >= 0.5:
            return 40
        elif taux >= 0.3:
            return 70
        else:
            return 90
    
    @classmethod
    def _calculate_regularite(cls, sessions):
        if len(sessions) < 3:
            return 0
        heures = [s.debut.hour for s in sessions]
        if not heures:
            return 0
        ecarts = [abs(heures[i] - heures[i-1]) for i in range(1, len(heures))]
        if not ecarts:
            return 0
        ecart_moyen = sum(ecarts) / len(ecarts)
        if ecart_moyen <= 1:
            return 80
        elif ecart_moyen <= 2:
            return 60
        elif ecart_moyen <= 3:
            return 40
        elif ecart_moyen <= 4:
            return 20
        else:
            return 10
    
    @classmethod
    def _calculate_regularity_score(cls, sessions):
        if len(sessions) < 2:
            return 0
        heures = [s.debut.hour + s.debut.minute/60 for s in sessions]
        moyenne = sum(heures) / len(heures)
        variance = sum((h - moyenne) ** 2 for h in heures) / len(heures)
        ecart_type = math.sqrt(variance)
        score = max(0, 100 - (ecart_type / 12) * 100)
        return min(100, score)
    
    @classmethod
    def _average_duration(cls, sessions):
        durees = [s.duree for s in sessions if s.duree > 0]
        if not durees:
            return 0
        return sum(durees) / len(durees)
    
    @classmethod
    def _get_level(cls, score):
        for level, (min_score, max_score) in cls.LEVELS.items():
            if min_score <= score <= max_score:
                return level
        return 'Critique'
    
    @classmethod
    def _default_score(cls):
        return {
            'score': 0,
            'niveau': 'Aucune donnée',
            'details': {
                'frequence': {'score': 0, 'valeur': 0, 'description': 'Aucune session'},
                'duree': {'score': 0, 'valeur': 0, 'description': 'Aucune donnée'},
                'reflexion': {'score': 0, 'valeur': 0, 'description': 'Aucune donnée'},
                'regularite': {'score': 0, 'valeur': 0, 'description': 'Aucune donnée'}
            },
            'periode': 'quotidien',
            'date_calcul': datetime.utcnow().date().isoformat()
        }
    
    @classmethod
    def save_score(cls, utilisateur_id, periode='quotidien'):
        result = cls.calculate_score(utilisateur_id, periode)
        
        score = Score.query.filter_by(
            utilisateur_id=utilisateur_id,
            periode=periode,
            date_calcul=datetime.utcnow().date()
        ).first()
        
        if not score:
            score = Score(
                utilisateur_id=utilisateur_id,
                periode=periode
            )
        
        score.score_dependance = result['score']
        score.niveau = result['niveau']
        score.set_details(result['details'])
        
        db.session.add(score)
        db.session.commit()
        
        return result