-- Supprimer la base de données si elle existe
DROP DATABASE IF EXISTS think_first_ai;

-- Créer la base de données
CREATE DATABASE think_first_ai 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE think_first_ai;


-- database/schema.sql
USE think_first_ai;

CREATE TABLE IF NOT EXISTS utilisateurs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    mot_de_passe VARCHAR(255) NOT NULL,
    date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP,
    niveau VARCHAR(50) DEFAULT 'débutant',
    points INT DEFAULT 0,
    derniere_connexion DATETIME,
    est_admin BOOLEAN DEFAULT FALSE,
    est_actif BOOLEAN DEFAULT TRUE,
    preferences TEXT DEFAULT '{}'
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS sessions_ia (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    plateforme VARCHAR(100) NOT NULL,
    debut DATETIME NOT NULL,
    fin DATETIME,
    duree INT DEFAULT 0,
    temps_bloque INT DEFAULT 0,
    a_termine BOOLEAN DEFAULT FALSE,
    temps_reflexion_choisi INT DEFAULT 0,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS questionnaires (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    session_id INT,
    probleme TEXT,
    tentative TEXT,
    temps_reflexion INT,
    solution_envisagee TEXT,
    a_trouve_solution BOOLEAN DEFAULT FALSE,
    date_reponse DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES sessions_ia(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    score_dependance FLOAT DEFAULT 0,
    niveau VARCHAR(20),
    date_calcul DATE NOT NULL,
    details TEXT,
    periode VARCHAR(20) DEFAULT 'quotidien',
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS defis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'quotidien',
    points INT DEFAULT 10,
    categorie VARCHAR(50),
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    actif BOOLEAN DEFAULT TRUE,
    difficulte INT DEFAULT 1,
    instructions TEXT
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS progression_defis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    defi_id INT NOT NULL,
    termine BOOLEAN DEFAULT FALSE,
    date_completion DATETIME,
    date_attribution DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    FOREIGN KEY (defi_id) REFERENCES defis(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    titre VARCHAR(255) NOT NULL,
    message TEXT,
    type VARCHAR(50),
    lue BOOLEAN DEFAULT FALSE,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    lien VARCHAR(255),
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS logs_activite (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT NOT NULL,
    action VARCHAR(100) NOT NULL,
    details TEXT,
    ip VARCHAR(45),
    user_agent TEXT,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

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