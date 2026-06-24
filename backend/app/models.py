# backend/app/models.py
from datetime import datetime
import json

# Importer db depuis app — NE PAS recréer SQLAlchemy() ici
from app import db
def get_details(self):
    try:
        return json.loads(self.details) if self.details else {}
    except:
        return {}

class Utilisateur(db.Model):
    __tablename__ = 'utilisateurs'
    
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    mot_de_passe = db.Column(db.String(255), nullable=False)
    date_inscription = db.Column(db.DateTime, default=datetime.utcnow)
    niveau = db.Column(db.String(50), default='débutant')
    points = db.Column(db.Integer, default=0)
    derniere_connexion = db.Column(db.DateTime)
    est_admin = db.Column(db.Boolean, default=False)
    est_actif = db.Column(db.Boolean, default=True)
    preferences = db.Column(db.Text, default='{}')
    
    # Relations
    sessions = db.relationship('SessionIA', backref='utilisateur', lazy=True, cascade='all, delete-orphan')
    questionnaires = db.relationship('Questionnaire', backref='utilisateur', lazy=True, cascade='all, delete-orphan')
    scores = db.relationship('Score', backref='utilisateur', lazy=True, cascade='all, delete-orphan')
    progressions = db.relationship('ProgressionDefi', backref='utilisateur', lazy=True, cascade='all, delete-orphan')
    notifications = db.relationship('Notification', backref='utilisateur', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'nom': self.nom,
            'email': self.email,
            'date_inscription': self.date_inscription.isoformat() if self.date_inscription else None,
            'niveau': self.niveau,
            'points': self.points,
            'derniere_connexion': self.derniere_connexion.isoformat() if self.derniere_connexion else None,
            'est_admin': self.est_admin,
            'est_actif': self.est_actif
        }
    
    def get_preferences(self):
        try:
            return json.loads(self.preferences) if self.preferences else {}
        except:
            return {}
    
    def set_preferences(self, prefs):
        self.preferences = json.dumps(prefs)


class SessionIA(db.Model):
    __tablename__ = 'sessions_ia'
    
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateurs.id'), nullable=False)
    plateforme = db.Column(db.String(100), nullable=False)
    debut = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    fin = db.Column(db.DateTime)
    duree = db.Column(db.Integer, default=0)
    temps_bloque = db.Column(db.Integer, default=0)
    a_termine = db.Column(db.Boolean, default=False)
    temps_reflexion_choisi = db.Column(db.Integer, default=0)
    
    # Relations
    questionnaire = db.relationship('Questionnaire', backref='session', uselist=False, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'plateforme': self.plateforme,
            'debut': self.debut.isoformat() if self.debut else None,
            'fin': self.fin.isoformat() if self.fin else None,
            'duree': self.duree,
            'temps_bloque': self.temps_bloque,
            'a_termine': self.a_termine,
            'temps_reflexion_choisi': self.temps_reflexion_choisi
        }
    
    def calculer_duree(self):
        if self.fin and self.debut:
            delta = self.fin - self.debut
            self.duree = int(delta.total_seconds() / 60)
            return self.duree
        return 0


class Questionnaire(db.Model):
    __tablename__ = 'questionnaires'
    
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateurs.id'), nullable=False)
    session_id = db.Column(db.Integer, db.ForeignKey('sessions_ia.id'))
    probleme = db.Column(db.Text)
    tentative = db.Column(db.Text)
    temps_reflexion = db.Column(db.Integer)
    solution_envisagee = db.Column(db.Text)
    a_trouve_solution = db.Column(db.Boolean, default=False)
    date_reponse = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'probleme': self.probleme,
            'tentative': self.tentative,
            'temps_reflexion': self.temps_reflexion,
            'solution_envisagee': self.solution_envisagee,
            'a_trouve_solution': self.a_trouve_solution,
            'date_reponse': self.date_reponse.isoformat() if self.date_reponse else None
        }


class Score(db.Model):
    __tablename__ = 'scores'
    
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateurs.id'), nullable=False)
    score_dependance = db.Column(db.Float, default=0)
    niveau = db.Column(db.String(20))
    date_calcul = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    details = db.Column(db.Text)
    periode = db.Column(db.String(20), default='quotidien')
    
    def to_dict(self):
        return {
            'id': self.id,
            'score_dependance': self.score_dependance,
            'niveau': self.niveau,
            'date_calcul': self.date_calcul.isoformat() if self.date_calcul else None,
            'details': json.loads(self.details) if self.details else {},
            'periode': self.periode
        }
    
    def set_details(self, details_dict):
        self.details = json.dumps(details_dict)


class Defi(db.Model):
    __tablename__ = 'defis'
    
    id = db.Column(db.Integer, primary_key=True)
    titre = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    type = db.Column(db.String(50), default='quotidien')
    points = db.Column(db.Integer, default=10)
    categorie = db.Column(db.String(50))
    date_creation = db.Column(db.DateTime, default=datetime.utcnow)
    actif = db.Column(db.Boolean, default=True)
    difficulte = db.Column(db.Integer, default=1)
    instructions = db.Column(db.Text)
    
    # Relations
    progressions = db.relationship('ProgressionDefi', backref='defi', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'titre': self.titre,
            'description': self.description,
            'type': self.type,
            'points': self.points,
            'categorie': self.categorie,
            'date_creation': self.date_creation.isoformat() if self.date_creation else None,
            'actif': self.actif,
            'difficulte': self.difficulte,
            'instructions': self.instructions
        }


class ProgressionDefi(db.Model):
    __tablename__ = 'progression_defis'
    
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateurs.id'), nullable=False)
    defi_id = db.Column(db.Integer, db.ForeignKey('defis.id'), nullable=False)
    termine = db.Column(db.Boolean, default=False)
    date_completion = db.Column(db.DateTime)
    date_attribution = db.Column(db.DateTime, default=datetime.utcnow)
    notes = db.Column(db.Text)
    
    def to_dict(self):
        return {
            'id': self.id,
            'defi_id': self.defi_id,
            'termine': self.termine,
            'date_completion': self.date_completion.isoformat() if self.date_completion else None,
            'date_attribution': self.date_attribution.isoformat() if self.date_attribution else None,
            'notes': self.notes,
            'defi': self.defi.to_dict() if self.defi else None
        }


class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateurs.id'), nullable=False)
    titre = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text)
    type = db.Column(db.String(50))
    lue = db.Column(db.Boolean, default=False)
    date_creation = db.Column(db.DateTime, default=datetime.utcnow)
    lien = db.Column(db.String(255))
    
    def to_dict(self):
        return {
            'id': self.id,
            'titre': self.titre,
            'message': self.message,
            'type': self.type,
            'lue': self.lue,
            'date_creation': self.date_creation.isoformat() if self.date_creation else None,
            'lien': self.lien
        }


class LogActivite(db.Model):
    __tablename__ = 'logs_activite'
    
    id = db.Column(db.Integer, primary_key=True)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateurs.id'), nullable=False)
    action = db.Column(db.String(100), nullable=False)
    details = db.Column(db.Text)
    ip = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    date_creation = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'action': self.action,
            'details': json.loads(self.details) if self.details else {},
            'ip': self.ip,
            'date_creation': self.date_creation.isoformat() if self.date_creation else None
        }