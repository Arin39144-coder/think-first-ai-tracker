-- Nettoyer les données de test
USE think_first_ai;
-- Supprimer les sessions des utilisateurs de test
DELETE FROM sessions_ia
WHERE utilisateur_id IN (
        SELECT id
        FROM utilisateurs
        WHERE email LIKE '%test%@example.com'
    );
-- Supprimer les questionnaires des utilisateurs de test
DELETE FROM questionnaires
WHERE utilisateur_id IN (
        SELECT id
        FROM utilisateurs
        WHERE email LIKE '%test%@example.com'
    );
-- Supprimer les scores des utilisateurs de test
DELETE FROM scores
WHERE utilisateur_id IN (
        SELECT id
        FROM utilisateurs
        WHERE email LIKE '%test%@example.com'
    );
-- Supprimer les utilisateurs de test
DELETE FROM utilisateurs
WHERE email LIKE '%test%@example.com';
-- Vérifier
SELECT COUNT(*) as utilisateurs_restants
FROM utilisateurs;