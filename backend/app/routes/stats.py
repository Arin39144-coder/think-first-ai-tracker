# backend/app/routes/stats.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services import StatsService, DependencyScoreCalculator, AdviceGenerator
from datetime import datetime

stats_bp = Blueprint('stats', __name__)

@stats_bp.route('/daily', methods=['GET'])
@jwt_required()
def get_daily_stats():
    """Statistiques quotidiennes"""
    user_id = int(get_jwt_identity())
    stats = StatsService.get_daily_stats(user_id)
    return jsonify(stats)

@stats_bp.route('/weekly', methods=['GET'])
@jwt_required()
def get_weekly_stats():
    """Statistiques hebdomadaires"""
    user_id = int(get_jwt_identity())
    stats = StatsService.get_weekly_stats(user_id)
    return jsonify(stats)

@stats_bp.route('/monthly', methods=['GET'])
@jwt_required()
def get_monthly_stats():
    """Statistiques mensuelles"""
    user_id = int(get_jwt_identity())
    stats = StatsService.get_monthly_stats(user_id)
    return jsonify(stats)

@stats_bp.route('/global', methods=['GET'])
@jwt_required()
def get_global_stats():
    """Statistiques globales"""
    user_id = int(get_jwt_identity())
    stats = StatsService.get_global_stats(user_id)
    return jsonify(stats)

@stats_bp.route('/score', methods=['GET'])
@jwt_required()
def get_dependency_score():
    """Score de dépendance actuel"""
    user_id = int(get_jwt_identity())
    periode = request.args.get('periode', 'quotidien')
    score = DependencyScoreCalculator.save_score(user_id, periode)
    return jsonify(score)

@stats_bp.route('/advice', methods=['GET'])
@jwt_required()
def get_advice():
    """Conseils personnalisés"""
    user_id = int(get_jwt_identity())
    advice = AdviceGenerator.generate_advice(user_id)
    return jsonify(advice)

@stats_bp.route('/challenge/daily', methods=['GET'])
@jwt_required()
def get_daily_challenge():
    """Défi quotidien"""
    user_id = int(get_jwt_identity())
    challenge = AdviceGenerator.get_daily_challenge(user_id)
    return jsonify(challenge)

@stats_bp.route('/challenge/weekly', methods=['GET'])
@jwt_required()
def get_weekly_challenge():
    """Défi hebdomadaire"""
    user_id = int(get_jwt_identity())
    challenge = AdviceGenerator.get_weekly_challenge(user_id)
    return jsonify(challenge)

@stats_bp.route('/suggestions', methods=['GET'])
@jwt_required()
def get_suggestions():
    """Suggestions d'amélioration"""
    user_id = int(get_jwt_identity())
    limit = request.args.get('limit', 5, type=int)  # ← parenthèse manquante corrigée
    suggestions = AdviceGenerator.get_suggestions(user_id, limit)
    return jsonify(suggestions)