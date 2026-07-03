#!/bin/bash
echo "================================================"
echo "   Nettoyage des donnees de test"
echo "================================================"
echo ""

mysql -u tracker -p1234 think_first_ai < database/cleanup.sql
if [ $? -eq 0 ]; then
    echo "Nettoyage termine."
else
    echo "Erreur lors du nettoyage."
    echo "Verifiez que la base de donnees est demarree."
fi