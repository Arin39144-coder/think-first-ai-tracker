# backend/app/routes/sessions.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import SessionIA, Utilisateur, Questionnaire
from datetime import datetime
import json

sessions_bp = Blueprint('sessions', __name__)

@sessions_bp.route('/', methods=['POST'])
@jwt_required()
def create_session():
    """Créer une nouvelle session IA"""
    user_id = int(get_jwt_identity())  # ← int()
    data = request.get_json()
    
    if not data or not data.get('plateforme'):
        return jsonify({'error': 'La plateforme est requise'}), 400
    
    session = SessionIA(
        utilisateur_id=user_id,
        plateforme=data['plateforme'],
        debut=datetime.now(),
        temps_reflexion_choisi=data.get('temps_reflexion', 5)
    )
    
    db.session.add(session)
    db.session.commit()
    
    return jsonify({
        'message': 'Session créée avec succès',
        'session': session.to_dict()
    }), 201

@sessions_bp.route('/<int:session_id>/end', methods=['PUT'])
@jwt_required()
def end_session(session_id):
    """Terminer une session IA"""
    user_id = int(get_jwt_identity())  # ← int()
    
    session = SessionIA.query.filter_by(id=session_id, utilisateur_id=user_id).first()
    if not session:
        return jsonify({'error': 'Session non trouvée'}), 404
    
    session.fin = datetime.now()
    session.calculer_duree()
    session.a_termine = True
    
    db.session.commit()
    
    return jsonify({
        'message': 'Session terminée avec succès',
        'session': session.to_dict()
    })

@sessions_bp.route('/<int:session_id>', methods=['GET'])
@jwt_required()
def get_session(session_id):
    """Obtenir les détails d'une session"""
    user_id = int(get_jwt_identity())  # ← int()
    
    session = SessionIA.query.filter_by(id=session_id, utilisateur_id=user_id).first()
    if not session:
        return jsonify({'error': 'Session non trouvée'}), 404
    
    return jsonify(session.to_dict())

@sessions_bp.route('/utilisateur', methods=['GET'])
@jwt_required()
def get_user_sessions():
    """Obtenir toutes les sessions d'un utilisateur"""
    user_id = int(get_jwt_identity())  # ← int()
    limit = request.args.get('limit', 100, type=int)
    offset = request.args.get('offset', 0, type=int)
    
    sessions = SessionIA.query.filter_by(utilisateur_id=user_id)\
        .order_by(SessionIA.debut.desc())\
        .limit(limit)\
        .offset(offset)\
        .all()
    
    total = SessionIA.query.filter_by(utilisateur_id=user_id).count()
    
    return jsonify({
        'sessions': [s.to_dict() for s in sessions],
        'total': total,
        'limit': limit,
        'offset': offset
    })

@sessions_bp.route('/<int:session_id>/questionnaire', methods=['POST'])
@jwt_required()
def submit_questionnaire(session_id):
    """Soumettre un questionnaire pour une session"""
    user_id = int(get_jwt_identity())  # ← int()
    data = request.get_json()
    
    session = SessionIA.query.filter_by(id=session_id, utilisateur_id=user_id).first()
    if not session:
        return jsonify({'error': 'Session non trouvée'}), 404
    
    questionnaire = Questionnaire.query.filter_by(session_id=session_id).first()
    if not questionnaire:
        questionnaire = Questionnaire(
            utilisateur_id=user_id,
            session_id=session_id
        )
    
    questionnaire.probleme = data.get('probleme')
    questionnaire.tentative = data.get('tentative')
    questionnaire.temps_reflexion = data.get('temps_reflexion')
    questionnaire.solution_envisagee = data.get('solution_envisagee')
    questionnaire.a_trouve_solution = data.get('a_trouve_solution', False)
    
    if not questionnaire.id:
        db.session.add(questionnaire)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Questionnaire soumis avec succès',
        'questionnaire': questionnaire.to_dict()
    })