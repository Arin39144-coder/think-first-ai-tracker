#!/bin/bash

ENV_FILE="backend/.env"

if [ ! -f "$ENV_FILE" ]; then
    echo "ERREUR: Fichier $ENV_FILE introuvable."
    exit 1
fi

# Charger les variables depuis .env (ignore commentaires et lignes vides)
set -a
source <(grep -v '^#' "$ENV_FILE" | grep -v '^\s*$')
set +a

if [ -z "$DB_USER" ]; then
    echo "ERREUR: DB_USER non trouve dans $ENV_FILE"
    exit 1
fi

# Sur Linux, mysql est generalement deja dans le PATH (pas besoin de MYSQL_BIN)
MYSQL_CMD="mysql"
if [ -n "$MYSQL_BIN" ] && [ -x "$MYSQL_BIN" ]; then
    MYSQL_CMD="$MYSQL_BIN"
fi

echo "Utilisateurs dans la base:"
echo ""
"$MYSQL_CMD" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT id, email, nom, date_creation FROM utilisateurs;"