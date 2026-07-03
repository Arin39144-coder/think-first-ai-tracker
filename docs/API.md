# API Think First AI Tracker

## Base URL

`http://localhost:5000/api`

---

## Authentification

### POST /auth/register

Inscription d'un nouvel utilisateur

**Body:**

```json
{
  "nom": "Jean Dupont",
  "email": "jean@example.com",
  "mot_de_passe": "password123"
}
```

**Réponse 201:**

```json
{
  "message": "Utilisateur créé avec succès",
  "user": {
    "id": 1,
    "nom": "Jean Dupont",
    "email": "jean@example.com",
    "niveau": "débutant",
    "points": 0
  }
}
```

---

### POST /auth/login

Connexion d'un utilisateur

**Body:**

```json
{
  "email": "jean@example.com",
  "mot_de_passe": "password123"
}
```

**Réponse 200:**

```json
{
  "message": "Connexion réussie",
  "access_token": "eyJhbGci...",
  "user": {
    "id": 1,
    "nom": "Jean Dupont",
    "email": "jean@example.com"
  }
}
```

---

### GET /auth/me

Profil de l'utilisateur connecté

**Headers:** `Authorization: Bearer <token>`

**Réponse 200:**

```json
{
  "id": 1,
  "nom": "Jean Dupont",
  "email": "jean@example.com",
  "niveau": "débutant",
  "points": 0
}
```

---

### PUT /auth/me

Mettre à jour le profil

**Headers:** `Authorization: Bearer <token>`

**Body:**

```json
{
  "nom": "Nouveau Nom"
}
```

---

## Sessions

### POST /sessions/

Créer une nouvelle session IA

**Headers:** `Authorization: Bearer <token>`

**Body:**

```json
{
  "plateforme": "ChatGPT",
  "temps_reflexion": 5
}
```

**Réponse 201:**

```json
{
  "message": "Session créée avec succès",
  "session": {
    "id": 1,
    "plateforme": "ChatGPT",
    "debut": "2026-06-24T10:00:00",
    "duree": 0
  }
}
```

---

### PUT /sessions/{id}/end

Terminer une session

**Headers:** `Authorization: Bearer <token>`

---

### POST /sessions/{id}/questionnaire

Soumettre un questionnaire

**Headers:** `Authorization: Bearer <token>`

**Body:**

```json
{
  "probleme": "Comment optimiser ce code ?",
  "tentative": "J'ai essayé de refactoriser manuellement",
  "temps_reflexion": 10,
  "solution_envisagee": "Approche modulaire",
  "a_trouve_solution": true
}
```

---

### GET /sessions/utilisateur

Obtenir toutes les sessions de l'utilisateur

**Headers:** `Authorization: Bearer <token>`

**Paramètres:** `?limit=100&offset=0`

---

## Statistiques

### GET /stats/daily

Statistiques quotidiennes

**Headers:** `Authorization: Bearer <token>`

**Réponse 200:**

```json
{
  "date": "2026-06-24T00:00:00",
  "nb_sessions": 3,
  "duree_totale": 45,
  "duree_moyenne": 15.0,
  "taux_completion": 100.0
}
```

---

### GET /stats/weekly

Statistiques hebdomadaires

**Headers:** `Authorization: Bearer <token>`

---

### GET /stats/monthly

Statistiques mensuelles

**Headers:** `Authorization: Bearer <token>`

---

### GET /stats/global

Statistiques globales

**Headers:** `Authorization: Bearer <token>`

---

### GET /stats/score

Score de dépendance

**Headers:** `Authorization: Bearer <token>`

**Paramètres:** `?periode=quotidien` (quotidien, hebdomadaire, mensuel)

**Réponse 200:**

```json
{
  "score": 35.5,
  "niveau": "Modéré",
  "details": {
    "frequence": { "score": 40, "description": "3 sessions sur la période" },
    "duree": { "score": 30, "description": "Moyenne de 15 min par session" },
    "reflexion": { "score": 10, "description": "Bonne réflexion" },
    "regularite": { "score": 20, "description": "Régularité: 67%" }
  },
  "periode": "quotidien",
  "date_calcul": "2026-06-24"
}
```

---

### GET /stats/advice

Conseils personnalisés

**Headers:** `Authorization: Bearer <token>`

---

### GET /stats/challenge/daily

Défi quotidien

**Headers:** `Authorization: Bearer <token>`

---

### GET /stats/challenge/weekly

Défi hebdomadaire

**Headers:** `Authorization: Bearer <token>`

---

### GET /stats/suggestions

Suggestions d'amélioration

**Headers:** `Authorization: Bearer <token>`

**Paramètres:** `?limit=5`

---

## Codes d'erreur

| Code | Description                                       |
| ---- | ------------------------------------------------- |
| 400  | Requête invalide — champs manquants ou incorrects |
| 401  | Non authentifié — token manquant ou invalide      |
| 404  | Ressource non trouvée                             |
| 409  | Conflit — email déjà utilisé                      |
| 500  | Erreur serveur interne                            |
