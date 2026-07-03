# Think First AI Tracker — Guide de développement

Système de sensibilisation et de suivi de l'utilisation des outils d'IA. Composé d'un backend Flask, d'une extension Chrome, et d'un dashboard web.

---

## Architecture

think-first-ai-tracker/
├── backend/ # API Flask
│ ├── app/
│ │ ├── routes/ # Endpoints API (auth, sessions, stats)
│ │ ├── services/ # Logique métier (score, conseils, stats)
│ │ ├── init.py # Factory Flask + config extensions
│ │ └── models.py # Modèles SQLAlchemy
│ ├── config.py
│ ├── run.py # Point d'entrée
│ ├── requirements.txt
│ └── .env # Config locale (jamais commit)
├── extension/ # Extension Chrome (Manifest V3)
│ ├── chrome/
│ │ ├── content/ # Detection plateforme et css du overlay (content, blocker)
│ │ ├── icons/ # Logo (3 resolution)
│ │ ├── popup/ # Extension visible(popup.js/css/html)
│ │ ├── manifest.json # Manifestation de l'extension dans chrome
│ │ ├── package-lock.json # package (node_modules)
│ │ ├── package.json # package (extension)
│ │ └── background.js # coeur de l'estension(gestion de token, authentification,...)
│ ├── firefox/
│ │ ├── content/ # Detection plateforme et css du overlay (content, blocker)
│ │ ├── icons/ # Logo (3 resolution)
│ │ ├── popup/ # Extension visible(popup.js/css/html)
│ │ ├── manifest.json # Manifestation de l'extension dans firefox
│ │ ├── package-lock.json # package (node_modules)
│ │ ├── package.json # package (extension)
│ │ └── background.js # coeur de l'estension(gestion de token, authentification,...)
│ └── build.js
├── dashboard/ # Interface web (vanilla JS + Bootstrap)
│ ├── css/
│ ├── js/
│ └── \*.html
├── database/ # Scripts SQL (schema, verify, cleanup)
├── docs/ # Documentation API
├── tests/ # Tests automatisés
├── .gitignore 
├── start.bat / stop.bat / init_db.bat # Scripts Windows
├── start.sh / stop.sh / init_db.sh # Scripts Linux
└── .env.example

---

## Prérequis

- Python 3.10+
- MariaDB ou MySQL 8.0+
- Google Chrome (pour l'extension)
- VS Code (recommandé)
- Node.js (optionnel, pour `tests/test_extension.js`)

---

## Installation

### 1. Cloner et configurer le backend

```bash
git clone <repo-url>
cd think-first-ai-tracker/backend
python -m venv venv
venv\Scripts\activate          # Windows | source venv\Scripts\activate # linux
pip install -r requirements.txt
```

### 2. Configurer la base de données

```sql
mysql -u root -p ou sudo mysql
```

```sql
CREATE DATABASE think_first_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'tracker'@'localhost' IDENTIFIED BY '1234';
GRANT ALL PRIVILEGES ON think_first_ai.* TO 'tracker'@'localhost';
FLUSH PRIVILEGES;
```bash ou shell
mysql -u tracker -p think_first_ai < chemin\..\database\schema.sql  (linux-windows)

```powershell

Get-Content .\database\schema.sql -Raw | mysql -u tracker -p think_first_ai   (windows)

## Base de données supportée

Le projet fonctionne avec MariaDB et MySQL sans modification du code.
La seule différence est lors de la création de l'utilisateur MySQL :
```sql
-- MariaDB
CREATE USER 'tracker'@'localhost' IDENTIFIED BY '1234';

-- MySQL récent
CREATE USER 'tracker'@'localhost' IDENTIFIED WITH mysql_native_password BY '1234';
```
requete sql sous powershell

# affiche table utilisateur

& "chemin\vers\mysql.exe" -u tracker -p1234 think_first_ai -e "DESCRIBE utilisateurs;"

# affiche id, nom, email,... des utilisateurs
& "C:\laragon\bin\mysql\mariadb-x.x\bin\mysql.exe" -u tracker -p1234 think_first_ai -e "SELECT id, email, nom, date_creation FROM utilisateurs;"

### 3. Configurer l'environnement

Copie `.env.example` en `.env` dans `backend/` et adapte les valeurs si besoin (les valeurs par défaut fonctionnent pour un dev local).

### 4. Initialiser les tables

```bash
cd backend
flask init-db
```
ou 
.\init_db.sh/bat


### 5. Lancer l'application

```bash
# Depuis la racine du projet
.\start.bat
```
### Windows
```batch
.\start.bat          # Lancer
.\stop.bat           # Arrêter
.\init_db.bat        # Initialiser la base de données
database\cleanup.bat # Nettoyer les données de test
database\list_users.bat # Donne la liste des utilisateur
```

### Ubuntu
```bash
./start.sh          # Lancer
./stop.sh           # Arrêter
./init_db.sh        # Initialiser la base de données
./cleanup.sh           # Nettoyer les données de test
./database\list_users.bat # Donne la liste des utilisateur       
```

chmod +x start.sh stop.sh init_db.sh cleanup.sh
chmod +x database/list_users.sh
./database/list_users.sh

Ou manuellement :

```bash
cd backend
venv\Scripts\activate
python run.py
```
sudo systemctl start mariadb ou mysql ou allumage de Xampp activer apache et mysql

Le backend tourne sur `http://localhost:5000`.

### 6. Charger l'extension Chrome/firefox/..

1. Va sur `chrome://extensions/`(chrome)| about:debuging(firefox) |...
2. Active le **Mode développeur** (en haut à droite) | My firefox(en haut a gauche) | ...
3. Clique sur **Charger l'extension non empaquetée** | Ajouter un... temporaire(firefox) | ....
4. Sélectionne le dossier `extension/`(chrome) | le fichier manifest.json pour firefox

### 7. Ouvrir le dashboard

http://localhost:5000/dashboard/index.html

---

## Tester l'application

### Backend — tests d'intégration

```bash
python tests/test_integration.py
```

Doit afficher 10/10 tests réussis. Ce script crée un utilisateur, une session, un questionnaire, et vérifie toutes les stats.

### Backend — tests des services (calcul du score, conseils, stats)

```bash
python tests/test_services.py
```

Génère 30 jours de fausses données pour un utilisateur de test et valide les calculs.

### API — tests manuels rapides

```bash
cd backend
python test_api.py
```

Lance une séquence register → login → profil → création session.

### Extension Chrome — vérifier le chargement

Sur `chrome://extensions/`, clique sur **Service worker** sous l'extension pour ouvrir sa console. Tu dois voir au minimum :
Think First AI Tracker - Extension démarrée

### Extension Chrome — tester la détection

1. Connecte-toi avec un compte (token stocké) :

```javascript
chrome.storage.local.set({ token: "TON_TOKEN" });
```

Le token s'obtient via `python test_api.py` (champ `access_token` du login), ou directement en console avec :

```javascript
async function loginAs(email, password) {
  const res = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, mot_de_passe: password }),
  });
  const data = await res.json();
  if (data.access_token) {
    await chrome.storage.local.set({ token: data.access_token });
    console.log("Connecté:", data.user.nom);
  }
}
loginAs("email@example.com", "motdepasse");
```

2. Ouvre `https://chatgpt.com` — l'overlay de réflexion doit apparaître.

### Extension Chrome — script de test API

```bash
node tests/test_extension.js
```

---

## Workflow de développement

### Modifier le backend

Le serveur tourne en mode `DEBUG=True` — toute modification dans `backend/app/` recharge automatiquement le serveur (`* Restarting with stat` dans les logs).

Si une nouvelle table ou colonne est ajoutée à un modèle (`backend/app/models.py`), elle ne se crée **pas automatiquement** sur les tables existantes. Il faut soit :

- Faire un `ALTER TABLE` manuel dans MariaDB
- Ou utiliser Flask-Migrate :

```bash
  flask db migrate -m "description du changement"
  flask db upgrade
```

### Modifier l'extension

Après chaque modification de `background.js`, `popup.js`, ou `manifest.json`, il faut recharger l'extension manuellement :

`chrome://extensions/` → cliquer sur l'icône ↺ sous l'extension.

**Piège fréquent** : `manifest.json` est strict sur le JSON — pas de virgule finale après le dernier élément d'un objet/tableau. Une erreur ici empêche le chargement complet de l'extension.

### Modifier le dashboard

Aucun build nécessaire — c'est du HTML/CSS/JS vanilla servi directement par Flask via la route `/dashboard/<path:filename>` définie dans `run.py`. Rafraîchis simplement la page après modification.

---

## Comptes de test

Crée un compte directement via le formulaire d'inscription sur `http://localhost:5000/dashboard/register.html`, ou via script :

```bash
python tests/test_api.py
```

Pour nettoyer les comptes de test :

```bash
mysql -u tracker -p1234 think_first_ai < database/cleanup.sql
```

---

## Problèmes connus / limitations

- L'extension et le dashboard ne partagent **pas** automatiquement le token de connexion (deux systèmes de stockage séparés : `chrome.storage.local` vs `localStorage`). Se connecter sur le dashboard ne connecte pas l'extension — il faut injecter le token manuellement (voir section tests ci-dessus).
- Le bouton "Terminer" du défi quotidien sur le dashboard n'a pas encore de route backend associée — affichage seul pour l'instant.
- `extension/utils/api.js` et `constants.js` existent dans certaines versions du projet mais ne sont pas utilisés (la logique est directement dans `background.js` et `popup.js`).

---

## Documentation API

Voir [`docs/API.md`](docs/API.md) pour la liste complète des endpoints, leurs paramètres, et exemples de réponses.

---

## Stack technique

| Composant       | Technologie                                          |
| --------------- | ---------------------------------------------------- |
| Backend         | Flask, SQLAlchemy, Flask-JWT-Extended, Flask-Migrate |
| Base de données | MariaDB / MySQL                                      |
| Extension       | Chrome Manifest V3, JavaScript vanilla               |
| Dashboard       | HTML/CSS/JS vanilla, Bootstrap 5, Chart.js           |
| Tests           | pytest, requests, scripts Python/Node custom         |

# Limitations restantes

# 1

Le bouton "Terminer" du défi quotidien sur le dashboard n'a pas de route backend associée (affichage seul)


# 2

dependency_score.py

score_total = (
score_frequence _ cls.WEIGHTS['frequence'] +
score_duree _ cls.WEIGHTS['duree'] +
score_reflexion _ cls.WEIGHTS['reflexion'] +
score_regularite _ cls.WEIGHTS['regularite']
) \* 100 / sum(cls.WEIGHTS.values())
Le problème : chaque composante (score_frequence, score_duree, etc.) retourne déjà une valeur sur une échelle de 0-100. En les multipliant par leur poids (ex: 0.40) puis en re-multipliant par 100 / somme_des_poids (qui vaut 100 puisque la somme des poids = 1), le résultat est sur-amplifié.
Avec 6 sessions de durée moyenne élevée et peu de questionnaires (mauvaise réflexion), chaque composante peut approcher 90-100, ce qui donne un score final qui explose largement au-dessus de 100 — d'où ton "3400 points / Critique".

Le score de dépendance peut dépasser 100 dans certains cas extrêmes (bug de normalisation mineur dans \_calculate_frequence, jamais corrigé, sans impact bloquant)

# 3

CSS

# 4

Html
