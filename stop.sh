#!/bin/bash
echo "================================================"
echo "   Arret de Think First AI Tracker"
echo "================================================"
echo ""

# Trouver et arrêter le processus Python
PID=$(pgrep -f "python run.py")
if [ -z "$PID" ]; then
    echo "Aucun processus Python en cours d'execution."
else
    kill $PID
    echo "Processus Python arrete (PID: $PID)."
fi

echo ""
echo "Application arretee."