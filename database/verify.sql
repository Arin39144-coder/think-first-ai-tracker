-- Vérifier les tables
USE think_first_ai;
-- Liste des tables
SHOW TABLES;
-- Vérifier les utilisateurs
SELECT COUNT(*) as total_utilisateurs
FROM utilisateurs;
-- Vérifier les sessions
SELECT COUNT(*) as total_sessions,
    MIN(debut) as premiere_session,
    MAX(debut) as derniere_session
FROM sessions_ia;
-- Vérifier les scores
SELECT COUNT(*) as total_scores,
    AVG(score_dependance) as score_moyen,
    niveau,
    COUNT(*) as nombre
FROM scores
GROUP BY niveau;
-- Vérifier les défis
SELECT *
FROM defis
WHERE actif = TRUE;
-- Vérifier les questionnaires
SELECT COUNT(*) as total_questionnaires,
    AVG(temps_reflexion) as temps_moyen,
    SUM(
        CASE
            WHEN a_trouve_solution = TRUE THEN 1
            ELSE 0
        END
    ) as solutions_trouvees
FROM questionnaires;