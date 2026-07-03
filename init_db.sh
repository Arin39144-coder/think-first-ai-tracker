#!/bin/bash
echo "================================================"
echo "   Initialisation de la base de donnees"
echo "================================================"
echo ""

cd backend
source venv/bin/activate

echo "Initialisation des tables..."
flask --app run init-db


echo ""
echo "Initialisation terminee."