@echo off
echo ========================================
echo    Think First AI Tracker - Lancement
echo ========================================
echo.

echo [1/3] Verification de MySQL...
net start | find "MySQL" > nul
echo [1/3] Verification de MySQL...
net start | find "MariaDB" > nul
if errorlevel 1 (
    echo MariaDB n'est pas demarre. Demarrage...
    net start MariaDB
) else (
    echo MariaDB est deja demarre.
)
echo.

echo [2/3] Lancement du backend...
cd backend
call venv\Scripts\activate
echo.

echo [3/3] Demarrage de l'application...
echo Application en cours d'execution...
echo http://localhost:5000
echo.
echo Appuyez sur Ctrl+C pour arreter.
echo ========================================

python run.py