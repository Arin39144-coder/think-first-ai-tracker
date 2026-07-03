@echo off
title Think First AI Tracker - Initialisation DB
echo ================================================
echo    Initialisation de la base de donnees
echo ================================================
echo.

cd backend
call venv\Scripts\activate

echo Initialisation des tables...
flask --app run init-db


echo.
echo Initialisation terminee.
pause