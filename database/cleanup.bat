@echo off
setlocal enabledelayedexpansion

echo ================================================
echo    Nettoyage des donnees de test
echo ================================================
echo.

:: Chemin vers le fichier .env (ajuste si besoin)
set ENV_FILE=backend\.env

if not exist "%ENV_FILE%" (
    echo ERREUR: Fichier %ENV_FILE% introuvable.
    pause
    exit /b 1
)

:: Lire les variables depuis .env
for /f "usebackq tokens=1,* delims==" %%A in ("%ENV_FILE%") do (
    set "KEY=%%A"
    set "VALUE=%%B"

    :: Ignorer les lignes vides ou commentaires
    if not "!KEY!"=="" if not "!KEY:~0,1!"=="#" (
        if "!KEY!"=="DB_USER" set DB_USER=!VALUE!
        if "!KEY!"=="DB_PASSWORD" set DB_PASSWORD=!VALUE!
        if "!KEY!"=="DB_NAME" set DB_NAME=!VALUE!
        if "!KEY!"=="MYSQL_BIN" set MYSQL_BIN=!VALUE!
    )
)

:: Vérifier que tout a été trouvé
if "%DB_USER%"=="" (
    echo ERREUR: DB_USER non trouve dans %ENV_FILE%
    pause
    exit /b 1
)
if "%MYSQL_BIN%"=="" (
    echo ERREUR: MYSQL_BIN non trouve dans %ENV_FILE%
    echo Ajoute le chemin complet vers mysql.exe dans ton .env
    pause
    exit /b 1
)
if not exist "%MYSQL_BIN%" (
    echo ERREUR: mysql.exe introuvable a l'emplacement:
    echo   %MYSQL_BIN%
    echo Verifie le chemin dans %ENV_FILE%
    pause
    exit /b 1
)

echo Utilisateur: %DB_USER%
echo Base       : %DB_NAME%
echo.

"%MYSQL_BIN%" -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < database\cleanup.sql 2>nul
if errorlevel 1 (
    echo Erreur lors du nettoyage. Verifiez que :
    echo   1. La base de donnees est demarree ^(port 3306^)
    echo   2. Les identifiants dans .env sont corrects
) else (
    echo Nettoyage termine.
)
pause