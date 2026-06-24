import requests
import json

BASE_URL = "http://localhost:5000/api"
token = None

def test(label, method, url, data=None, auth=False):
    headers = {"Content-Type": "application/json"}
    if auth and token:
        headers["Authorization"] = f"Bearer {token}"
    
    res = getattr(requests, method)(f"{BASE_URL}{url}", json=data, headers=headers)
    status = "✅" if res.status_code < 400 else "❌"
    print(f"{status} {label} → {res.status_code}")
    print(f"   {json.dumps(res.json(), ensure_ascii=False, indent=2)}\n")
    return res.json()

# Health check
test("Health", "get", "/health")
# Ajoute après le test Health
res = requests.get("http://localhost:5000/api/sessions/", headers={"Content-Type": "application/json"})
print(f"Routes sessions disponibles: {res.status_code} - {res.text[:200]}")
# Register
test("Register", "post", "/auth/register", {
    "nom": "Ari Test",
    "email": "ari@test.com",
    "mot_de_passe": "123456"
})

# Login
res = test("Login", "post", "/auth/login", {
    "email": "ari@test.com",
    "mot_de_passe": "123456"
})
token = res.get("access_token")

# Profil (authentifié)
test("Mon profil", "get", "/auth/me", auth=True)

# Créer une session
test("Créer session", "post", "/sessions/", {
    "plateforme": "ChatGPT",
    "temps_reflexion": 5
}, auth=True)