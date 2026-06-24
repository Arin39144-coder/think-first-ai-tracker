# backend/app/services/advice_generator.py
"""
Service de génération de conseils personnalisés
"""
from datetime import datetime, timedelta
import random
from app.models import SessionIA, Questionnaire, Score

class AdviceGenerator:
    """Générateur de conseils personnalisés"""
    
    ADVICE_BY_LEVEL = {
        'Faible': [
            {
                'titre': 'Continue comme ça !',
                'message': 'Vous avez une utilisation équilibrée de l\'IA. Continuez à réfléchir avant d\'utiliser ces outils.',
                'type': 'success'
            },
            {
                'titre': 'Développez vos compétences',
                'message': 'Profitez de votre faible dépendance pour développer des compétences d\'analyse critique.',
                'type': 'info'
            },
            {
                'titre': 'Restez vigilant',
                'message': 'Même avec une utilisation modérée, n\'oubliez pas de vérifier les réponses de l\'IA.',
                'type': 'info'
            }
        ],
        'Modéré': [
            {
                'titre': 'Réduisez votre utilisation',
                'message': 'Essayez de réduire votre utilisation de l\'IA de 20% cette semaine. Utilisez-la uniquement pour vérifier vos réponses.',
                'type': 'warning'
            },
            {
                'titre': 'Pratiquez la réflexion',
                'message': 'Avant chaque session IA, prenez 5 minutes pour réfléchir par vous-même.',
                'type': 'warning'
            },
            {
                'titre': 'Fixez des limites',
                'message': 'Définissez des plages horaires pour utiliser l\'IA et respectez-les.',
                'type': 'info'
            }
        ],
        'Élevé': [
            {
                'titre': 'ALERTE : Dépendance élevée',
                'message': 'Vous utilisez trop souvent l\'IA. Essayez de résoudre les problèmes seuls pendant 30 minutes avant de consulter l\'IA.',
                'type': 'danger'
            },
            {
                'titre': 'Challenge hebdomadaire',
                'message': 'Défi : Passez une journée entière sans utiliser l\'IA. Notez vos difficultés.',
                'type': 'danger'
            },
            {
                'titre': 'Méthode des 5 pourquoi',
                'message': 'Posez-vous 5 fois "Pourquoi ?" avant d\'utiliser l\'IA. Cela vous aidera à clarifier votre pensée.',
                'type': 'warning'
            }
        ],
        'Critique': [
            {
                'titre': 'URGENT : Dépendance critique',
                'message': 'Votre dépendance à l\'IA est critique. Consultez notre programme de réduction progressive.',
                'type': 'danger'
            },
            {
                'titre': 'Programme d\'autonomie',
                'message': 'Commencez par résoudre 3 problèmes par jour sans IA. Augmentez progressivement.',
                'type': 'danger'
            },
            {
                'titre': 'Consultation recommandée',
                'message': 'Nous vous recommandons de consulter notre service d\'accompagnement pour une aide personnalisée.',
                'type': 'danger'
            }
        ]
    }
    
    GENERAL_ADVICE = [
        {
            'titre': 'Utilisez l\'IA comme outil, pas comme béquille',
            'message': 'L\'IA doit compléter votre réflexion, pas la remplacer.',
            'type': 'info'
        },
        {
            'titre': 'Vérifiez toujours les sources',
            'message': 'L\'IA peut faire des erreurs. Vérifiez toujours les informations importantes.',
            'type': 'info'
        },
        {
            'titre': 'Pratiquez la pensée critique',
            'message': 'Analysez les réponses de l\'IA avec un regard critique. Demandez-vous "Pourquoi ?" et "Comment ?"',
            'type': 'info'
        },
        {
            'titre': 'Fixez des objectifs',
            'message': 'Définissez des objectifs d\'utilisation de l\'IA (nombre de sessions, durée) et suivez-les.',
            'type': 'success'
        },
        {
            'titre': 'Apprenez de vos erreurs',
            'message': 'Quand l\'IA fait une erreur, c\'est une opportunité d\'apprendre. Analysez pourquoi.',
            'type': 'info'
        }
    ]
    
    @classmethod
    def generate_advice(cls, utilisateur_id):
        dernier_score = Score.query.filter_by(
            utilisateur_id=utilisateur_id
        ).order_by(Score.date_calcul.desc()).first()
        
        advice_list = []
        
        if dernier_score:
            niveau = dernier_score.niveau
            if niveau in cls.ADVICE_BY_LEVEL:
                level_advice = random.sample(cls.ADVICE_BY_LEVEL[niveau],
                                           min(2, len(cls.ADVICE_BY_LEVEL[niveau])))
                advice_list.extend(level_advice)
        
        advice_list.append(random.choice(cls.GENERAL_ADVICE))
        
        recent_advice = cls._get_recent_activity_advice(utilisateur_id)
        if recent_advice:
            advice_list.append(recent_advice)
        
        return advice_list
    
    @classmethod
    def _get_recent_activity_advice(cls, utilisateur_id):
        yesterday = datetime.utcnow() - timedelta(days=1)
        sessions_recentes = SessionIA.query.filter(
            SessionIA.utilisateur_id == utilisateur_id,
            SessionIA.debut >= yesterday
        ).count()
        
        if sessions_recentes > 10:
            return {
                'titre': 'Fréquence élevée',
                'message': f'Vous avez utilisé l\'IA {sessions_recentes} fois ces dernières 24h. Essayez de réduire de moitié.',
                'type': 'warning'
            }
        elif sessions_recentes == 0:
            return {
                'titre': 'Bonne journée !',
                'message': 'Vous n\'avez pas utilisé l\'IA aujourd\'hui. Continuez à développer votre autonomie !',
                'type': 'success'
            }
        
        return None
    
    @classmethod
    def get_daily_challenge(cls, utilisateur_id):
        challenges = [
            {
                'titre': 'Réflexion de 10 minutes',
                'description': 'Avant d\'utiliser l\'IA, réfléchissez à votre problème pendant 10 minutes',
                'points': 15
            },
            {
                'titre': 'Sans IA ce matin',
                'description': 'Ne pas utiliser l\'IA avant 12h',
                'points': 20
            },
            {
                'titre': 'Vérification manuelle',
                'description': 'Après avoir obtenu une réponse de l\'IA, vérifiez-la manuellement',
                'points': 10
            },
            {
                'titre': 'Résumé sans IA',
                'description': 'Faites un résumé de votre travail sans utiliser l\'IA',
                'points': 25
            },
            {
                'titre': 'Programmation sans IA',
                'description': 'Écrivez un petit programme sans aucune aide de l\'IA',
                'points': 30
            }
        ]
        
        challenge = random.choice(challenges)
        
        dernier_score = Score.query.filter_by(
            utilisateur_id=utilisateur_id
        ).order_by(Score.date_calcul.desc()).first()
        
        if dernier_score and dernier_score.niveau in ['Élevé', 'Critique']:
            challenge['points'] = int(challenge['points'] * 1.5)
            challenge['description'] += ' (Version renforcée pour votre niveau)'
        
        return challenge
    
    @classmethod
    def get_weekly_challenge(cls, utilisateur_id):
        challenges = [
            {
                'titre': 'Semaine sans IA',
                'description': 'Ne pas utiliser l\'IA pendant 2 jours consécutifs cette semaine',
                'points': 50
            },
            {
                'titre': 'Projet d\'autonomie',
                'description': 'Réaliser un projet complet sans utiliser l\'IA',
                'points': 100
            },
            {
                'titre': 'Analyse critique',
                'description': 'Analyser 5 réponses de l\'IA et trouver leurs limites',
                'points': 40
            }
        ]
        
        return random.choice(challenges)
    
    @classmethod
    def get_suggestions(cls, utilisateur_id, limit=5):
        dernier_score = Score.query.filter_by(
            utilisateur_id=utilisateur_id
        ).order_by(Score.date_calcul.desc()).first()
        
        suggestions = []
        
        if dernier_score:
            details = dernier_score.get_details() if dernier_score.details else {}
            
            for key, value in details.items():
                if isinstance(value, dict) and 'score' in value:
                    score = value['score']
                    if score > 70:
                        suggestions.append({
                            'domaine': key,
                            'suggestion': cls._get_suggestion_for_domain(key, score),
                            'priorite': 'haute' if score > 80 else 'moyenne'
                        })
        
        general_suggestions = [
            {'domaine': 'organisation', 'suggestion': 'Planifiez vos sessions IA à l\'avance', 'priorite': 'basse'},
            {'domaine': 'réflexion', 'suggestion': 'Tenez un journal de vos réflexions', 'priorite': 'moyenne'},
            {'domaine': 'autonomie', 'suggestion': 'Augmentez progressivement vos temps de réflexion', 'priorite': 'haute'}
        ]
        
        suggestions.extend(random.sample(general_suggestions, min(2, len(general_suggestions))))
        
        return suggestions[:limit]
    
    @classmethod
    def _get_suggestion_for_domain(cls, domain, score):
        domain_suggestions = {
            'frequence': [
                'Réduisez votre nombre de sessions quotidiennes',
                'Regroupez vos sessions IA en créneaux définis',
                'Utilisez l\'IA uniquement pour des tâches complexes'
            ],
            'duree': [
                'Fixez une durée maximale par session (ex: 30 min)',
                'Faites des pauses régulières pendant l\'utilisation',
                'Utilisez un minuteur pour limiter vos sessions'
            ],
            'reflexion': [
                'Répondez au questionnaire Think First à chaque session',
                'Prenez 5 minutes de réflexion avant chaque utilisation',
                'Notez vos solutions avant de consulter l\'IA'
            ],
            'regularite': [
                'Variez vos horaires d\'utilisation de l\'IA',
                'Évitez l\'utilisation systématique à heures fixes',
                'Pratiquez l\'utilisation spontanée et réfléchie'
            ]
        }
        
        suggestions = domain_suggestions.get(domain, ['Continuez à progresser dans ce domaine'])
        return random.choice(suggestions)