# backend/app/routes/auth.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app import db
from app.models import Utilisateur
import bcrypt
from datetime import datetime
import re

auth_bp = Blueprint('auth', __name__)

def hash_password(password):
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def check_password(password, hashed):
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def validate_email(email):
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if not data.get('nom') or not data.get('email') or not data.get('mot_de_passe'):
        return jsonify({'error': 'Nom, email et mot de passe sont requis'}), 400
    
    if not validate_email(data['email']):
        return jsonify({'error': 'Email invalide'}), 400
    
    if len(data['mot_de_passe']) < 6:
        return jsonify({'error': 'Le mot de passe doit faire au moins 6 caractères'}), 400
    
    existing = Utilisateur.query.filter_by(email=data['email']).first()
    if existing:
        return jsonify({'error': 'Cet email est déjà utilisé'}), 409
    
    user = Utilisateur(
        nom=data['nom'],
        email=data['email'],
        mot_de_passe=hash_password(data['mot_de_passe']),
        date_inscription=datetime.utcnow()
    )
    
    db.session.add(user)
    db.session.commit()
    
    return jsonify({
        'message': 'Utilisateur créé avec succès',
        'user': user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    
    if not data.get('email') or not data.get('mot_de_passe'):
        return jsonify({'error': 'Email et mot de passe sont requis'}), 400
    
    user = Utilisateur.query.filter_by(email=data['email']).first()
    if not user:
        return jsonify({'error': 'Email ou mot de passe incorrect'}), 401
    
    if not check_password(data['mot_de_passe'], user.mot_de_passe):
        return jsonify({'error': 'Email ou mot de passe incorrect'}), 401
    
    user.derniere_connexion = datetime.utcnow()
    db.session.commit()
    
    access_token = create_access_token(identity=str(user.id))  # ← str()
    
    return jsonify({
        'message': 'Connexion réussie',
        'access_token': access_token,
        'user': user.to_dict()
    })

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())  # ← int()
    user = Utilisateur.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'Utilisateur non trouvé'}), 404
    
    return jsonify(user.to_dict())

@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())  # ← int()
    user = Utilisateur.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'Utilisateur non trouvé'}), 404
    
    data = request.get_json()
    
    if data.get('nom'):
        user.nom = data['nom']
    
    if data.get('niveau'):
        user.niveau = data['niveau']
    
    if data.get('preferences'):
        user.set_preferences(data['preferences'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'Profil mis à jour',
        'user': user.to_dict()
    })

@auth_bp.route('/me/password', methods=['PUT'])
@jwt_required()
def change_password():
    user_id = int(get_jwt_identity())  # ← int()
    user = Utilisateur.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'Utilisateur non trouvé'}), 404
    
    data = request.get_json()
    
    if not data.get('ancien_mot_de_passe') or not data.get('nouveau_mot_de_passe'):
        return jsonify({'error': 'Ancien et nouveau mot de passe sont requis'}), 400
    
    if not check_password(data['ancien_mot_de_passe'], user.mot_de_passe):
        return jsonify({'error': 'Ancien mot de passe incorrect'}), 401
    
    user.mot_de_passe = hash_password(data['nouveau_mot_de_passe'])
    db.session.commit()
    
    return jsonify({'message': 'Mot de passe mis à jour avec succès'})
# Ajouter à la fin du fichier auth.py

@auth_bp.route('/me', methods=['DELETE'])
@jwt_required()
def delete_account():
    user_id = int(get_jwt_identity())
    user = Utilisateur.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'Utilisateur non trouvé'}), 404
    
    db.session.delete(user)
    db.session.commit()
    
    return jsonify({'message': 'Compte supprimé avec succès'})