@echo off
title Think First AI Tracker - Lancement
echo ================================================
echo    Think First AI Tracker
echo    Lancement de l'application
echo ================================================
echo.

:: Créer le dossier logs si absent
if not exist logs mkdir logs

:: Vérifier MariaDB ou MySQL
echo [1/3] Verification de la base de donnees...

powershell -Command "if ((Test-NetConnection -ComputerName localhost -Port 3306 -InformationLevel Quiet)) { exit 0 } else { exit 1 }"
if not errorlevel 1 (
    echo Base de donnees deja demarree sur le port 3306.
    goto backend
)

:: Tentative de démarrage seulement si c'est un vrai service Windows
echo Base de donnees non demarree. Tentative...
net start MariaDB 2>nul
if errorlevel 1 (
    net start MySQL80 2>nul
    if errorlevel 1 (
        echo ERREUR: Impossible de demarrer la base de donnees.
        echo Si tu utilises Laragon/XAMPP, demarre-le manuellement avant de relancer.
        pause
        exit /b 1
    )
)

:backend
echo.
echo [2/3] Lancement du backend Flask...
cd backend
call venv\Scripts\activate
echo.

:: Ouvrir le dashboard après 4 secondes
echo [3/3] Le dashboard s'ouvrira automatiquement...
start /min cmd /c "timeout /t 4 /nobreak > nul && start http://localhost:5000/dashboard/index.html"
echo.

echo ================================================
echo    Dashboard: http://localhost:5000/dashboard/index.html
echo    API:       http://localhost:5000/api/health
echo    Logs:      logs\backend.log
echo ================================================
echo.
echo Appuyez sur Ctrl+C pour arreter.
echo.

python run.py