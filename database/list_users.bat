@echo off
setlocal enabledelayedexpansion

set ENV_FILE=backend\.env

if not exist "%ENV_FILE%" (
    echo ERREUR: Fichier %ENV_FILE% introuvable.
    pause
    exit /b 1
)

for /f "usebackq tokens=1,* delims==" %%A in ("%ENV_FILE%") do (
    set "KEY=%%A"
    set "VALUE=%%B"
    if not "!KEY!"=="" if not "!KEY:~0,1!"=="#" (
        if "!KEY!"=="DB_USER" set DB_USER=!VALUE!
        if "!KEY!"=="DB_PASSWORD" set DB_PASSWORD=!VALUE!
        if "!KEY!"=="DB_NAME" set DB_NAME=!VALUE!
        if "!KEY!"=="MYSQL_BIN" set MYSQL_BIN=!VALUE!
    )
)

echo Utilisateurs dans la base:
echo.
"%MYSQL_BIN%" -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT id, email, nom, date_inscription FROM utilisateurs;"
echo.
pause