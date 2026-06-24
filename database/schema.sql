-- Supprimer la base de données si elle existe
DROP DATABASE IF EXISTS think_first_ai;

-- Créer la base de données
CREATE DATABASE think_first_ai 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE think_first_ai;

-- Table Utilisateur
CREATE TABLE utilisateurs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    mot_de_passe VARCHAR(255) NOT NULL,
    date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP,
    niveau VARCHAR(50) DEFAULT 'débutant',
    points INT DEFAULT 0,
    derniere_connexion DATETIME,
    est_admin BOOLEAN DEFAULT FALSE
);

-- Table Session_IA
CREATE TABLE sessions_ia (
    id INT PRIMARY KEY AUTO_INCREMENT,
    utilisateur_id INT NOT NULL,
    plateforme VARCHAR(100) NOT NULL,
    debut DATETIME NOT NULL,
    fin DATETIME,
    duree INT DEFAULT 0,
    temps_bloque INT DEFAULT 0,
    a_termine BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    INDEX idx_user_date (utilisateur_id, debut)
);

-- Table Questionnaire
CREATE TABLE questionnaires (
    id INT PRIMARY KEY AUTO_INCREMENT,
    utilisateur_id INT NOT NULL,
    session_id INT,
    probleme TEXT,
    tentative TEXT,
    temps_reflexion INT,
    solution_envisagee TEXT,
    date_reponse DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES sessions_ia(id) ON DELETE SET NULL
);

-- Table Scores
CREATE TABLE scores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    utilisateur_id INT NOT NULL,
    score_dependance FLOAT DEFAULT 0,
    niveau VARCHAR(20),
    date_calcul DATE NOT NULL,
    details TEXT,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    INDEX idx_user_date (utilisateur_id, date_calcul)
);

-- Table Défis
CREATE TABLE defis (
    id INT PRIMARY KEY AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'quotidien',
    points INT DEFAULT 10,
    categorie VARCHAR(50),
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    actif BOOLEAN DEFAULT TRUE
);

-- Table Progression Défis
CREATE TABLE progression_defis (
    id INT PRIMARY KEY AUTO_INCREMENT,
    utilisateur_id INT NOT NULL,
    defi_id INT NOT NULL,
    termine BOOLEAN DEFAULT FALSE,
    date_completion DATETIME,
    date_attribution DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    FOREIGN KEY (defi_id) REFERENCES defis(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_defi (utilisateur_id, defi_id)
);

-- Table Notifications
CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    utilisateur_id INT NOT NULL,
    titre VARCHAR(255) NOT NULL,
    message TEXT,
    type VARCHAR(50),
    lue BOOLEAN DEFAULT FALSE,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
);

-- Index pour améliorer les performances
CREATE INDEX idx_sessions_utilisateur ON sessions_ia(utilisateur_id);
CREATE INDEX idx_sessions_debut ON sessions_ia(debut);
CREATE INDEX idx_questionnaire_utilisateur ON questionnaires(utilisateur_id);
CREATE INDEX idx_scores_utilisateur ON scores(utilisateur_id);

-- Insertion de données initiales pour les défis
INSERT INTO defis (titre, description, type, points, categorie) VALUES
('Réflexion avant IA', 'Avant d''utiliser une IA, réfléchissez à votre problème pendant 5 minutes', 'quotidien', 10, 'réflexion'),
('Sans IA aujourd''hui', 'Résoudre un problème sans utiliser l''IA', 'quotidien', 20, 'autonomie'),
('Vérification critique', 'Utiliser l''IA pour vérifier votre réponse, pas pour la générer', 'quotidien', 15, 'analyse'),
('Résumé manuel', 'Écrire un résumé de 500 mots sans IA', 'hebdomadaire', 30, 'rédaction'),
('Algorithme sans IA', 'Programmer un algorithme complexe sans assistance', 'hebdomadaire', 25, 'programmation');