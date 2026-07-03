@echo off
title Think First AI Tracker - Arret
echo ================================================
echo    Arret de Think First AI Tracker
echo ================================================
echo.

tasklist /fi "imagename eq python.exe" /fo csv | findstr /i "python" > nul
if errorlevel 1 (
    echo Aucun processus Python en cours d'execution.
) else (
    taskkill /F /IM python.exe
    echo Processus Python arrete.
)

echo.
echo Application arretee.
pause