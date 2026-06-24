# backend/app/services/stats_service.py
"""
Service de génération de statistiques
"""
from datetime import datetime, timedelta
from app import db  # ← depuis app
from app.models import SessionIA, Questionnaire, Score, Utilisateur
from sqlalchemy import func, extract

class StatsService:
    """Service de statistiques"""
    
    @classmethod
    def get_daily_stats(cls, utilisateur_id):
        """Statistiques quotidiennes"""
        today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        
        sessions = SessionIA.query.filter(
            SessionIA.utilisateur_id == utilisateur_id,
            SessionIA.debut >= today,
            SessionIA.a_termine == True
        ).all()
        
        return {
            'date': today.isoformat(),
            'nb_sessions': len(sessions),
            'duree_totale': sum(s.duree for s in sessions),
            'duree_moyenne': sum(s.duree for s in sessions) / len(sessions) if sessions else 0,
            'plateformes': cls._get_platform_stats(sessions),
            'a_termine': sum(1 for s in sessions if s.a_termine),
            'taux_completion': (sum(1 for s in sessions if s.a_termine) / len(sessions) * 100) if sessions else 0
        }
    
    @classmethod
    def get_weekly_stats(cls, utilisateur_id):
        """Statistiques hebdomadaires"""
        week_ago = datetime.utcnow() - timedelta(days=7)
        
        sessions = SessionIA.query.filter(
            SessionIA.utilisateur_id == utilisateur_id,
            SessionIA.debut >= week_ago,
            SessionIA.a_termine == True
        ).all()
        
        daily_stats = []
        for i in range(7):
            day = datetime.utcnow() - timedelta(days=i)
            day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
            day_end = day.replace(hour=23, minute=59, second=59, microsecond=999999)
            
            day_sessions = [s for s in sessions if day_start <= s.debut <= day_end]
            daily_stats.append({
                'date': day.isoformat(),
                'nb_sessions': len(day_sessions),
                'duree': sum(s.duree for s in day_sessions)
            })
        
        return {
            'debut': week_ago.isoformat(),
            'fin': datetime.utcnow().isoformat(),
            'total_sessions': len(sessions),
            'duree_totale': sum(s.duree for s in sessions),
            'duree_moyenne': sum(s.duree for s in sessions) / len(sessions) if sessions else 0,
            'evolution': daily_stats,
            'tendance': cls._calculate_trend(daily_stats)
        }
    
    @classmethod
    def get_monthly_stats(cls, utilisateur_id):
        """Statistiques mensuelles"""
        month_ago = datetime.utcnow() - timedelta(days=30)
        
        sessions = SessionIA.query.filter(
            SessionIA.utilisateur_id == utilisateur_id,
            SessionIA.debut >= month_ago,
            SessionIA.a_termine == True
        ).all()
        
        weekly_stats = []
        for i in range(4):
            week_start = datetime.utcnow() - timedelta(days=(i+1)*7)
            week_end = week_start + timedelta(days=7)
            
            week_sessions = [s for s in sessions if week_start <= s.debut < week_end]
            weekly_stats.append({
                'semaine': f'Semaine {4-i}',
                'nb_sessions': len(week_sessions),
                'duree': sum(s.duree for s in week_sessions)
            })
        
        return {
            'debut': month_ago.isoformat(),
            'fin': datetime.utcnow().isoformat(),
            'total_sessions': len(sessions),
            'duree_totale': sum(s.duree for s in sessions),
            'duree_moyenne': sum(s.duree for s in sessions) / len(sessions) if sessions else 0,
            'par_semaine': weekly_stats,
            'plateformes': cls._get_platform_stats(sessions),
            'heures_actives': cls._get_active_hours(sessions)
        }
    
    @classmethod
    def get_global_stats(cls, utilisateur_id):
        """Statistiques globales"""
        sessions = SessionIA.query.filter(
            SessionIA.utilisateur_id == utilisateur_id,
            SessionIA.a_termine == True
        ).all()
        
        dernier_score = Score.query.filter_by(
            utilisateur_id=utilisateur_id
        ).order_by(Score.date_calcul.desc()).first()
        
        return {
            'total_sessions': len(sessions),
            'duree_totale': sum(s.duree for s in sessions),
            'duree_moyenne': sum(s.duree for s in sessions) / len(sessions) if sessions else 0,
            'plateformes_utilisees': len(cls._get_platform_stats(sessions)),
            'premiere_session': sessions[-1].debut.isoformat() if sessions else None,
            'derniere_session': sessions[0].debut.isoformat() if sessions else None,
            'score_actuel': dernier_score.to_dict() if dernier_score else None,
            'niveau': dernier_score.niveau if dernier_score else 'Non défini',
            'points_totaux': sum(s.duree for s in sessions) // 10
        }
    
    @classmethod
    def _get_platform_stats(cls, sessions):
        """Statistiques par plateforme"""
        platforms = {}
        for session in sessions:
            platform = session.plateforme
            if platform not in platforms:
                platforms[platform] = {'nb': 0, 'duree': 0}
            platforms[platform]['nb'] += 1
            platforms[platform]['duree'] += session.duree
        return platforms
    
    @classmethod
    def _get_active_hours(cls, sessions):
        """Heures d'activité"""
        hours = {}
        for session in sessions:
            hour = session.debut.hour
            if hour not in hours:
                hours[hour] = 0
            hours[hour] += 1
        return dict(sorted(hours.items()))
    
    @classmethod
    def _calculate_trend(cls, daily_stats):
        """Calcule la tendance"""
        if len(daily_stats) < 2:
            return 'stable'
        values = [d['nb_sessions'] for d in daily_stats]
        if values[0] > values[-1]:
            return 'decroissant'
        elif values[0] < values[-1]:
            return 'croissant'
        else:
            return 'stable'