@echo off
echo ========================================
echo    Initialisation de la base de donnees
echo ========================================
echo.

cd backend
call venv\Scripts\activate
flask init-db

echo.
echo Initialisation terminee !
pause