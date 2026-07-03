#!/bin/bash
echo "================================================"
echo "   Think First AI Tracker"
echo "   Lancement de l'application"
echo "================================================"
echo ""

# Créer le dossier logs si absent
mkdir -p logs

# Vérifier et démarrer MariaDB ou MySQL
echo "[1/3] Verification de la base de donnees..."

# Détecter le service disponible
DB_SERVICE=""
if systemctl is-active --quiet mariadb 2>/dev/null; then
    echo "MariaDB est deja demarree."
    DB_SERVICE="mariadb"
elif systemctl is-active --quiet mysql 2>/dev/null; then
    echo "MySQL est deja demarre."
    DB_SERVICE="mysql"
else
    # Tentative de démarrage MariaDB
    if systemctl start mariadb 2>/dev/null; then
        echo "MariaDB demarree."
        DB_SERVICE="mariadb"
    elif systemctl start mysql 2>/dev/null; then
        echo "MySQL demarre."
        DB_SERVICE="mysql"
    else
        echo "ERREUR: Impossible de demarrer la base de donnees."
        echo "Lancez: sudo systemctl start mariadb"
        echo "    ou: sudo systemctl start mysql"
        exit 1
    fi
fi

echo ""
echo "[2/3] Lancement du backend Flask..."
cd backend
source venv/bin/activate
echo ""

# Ouvrir le dashboard après 4 secondes
echo "[3/3] Le dashboard s'ouvrira automatiquement..."
(sleep 4 && xdg-open http://localhost:5000/dashboard/index.html 2>/dev/null || \
 google-chrome http://localhost:5000/dashboard/index.html 2>/dev/null || \
 chromium-browser http://localhost:5000/dashboard/index.html 2>/dev/null) &

echo ""
echo "================================================"
echo "   Dashboard: http://localhost:5000/dashboard/index.html"
echo "   API:       http://localhost:5000/api/health"
echo "   Logs:      logs/backend.log"
echo "================================================"
echo ""
echo "Appuyez sur Ctrl+C pour arreter."
echo ""

python run.py