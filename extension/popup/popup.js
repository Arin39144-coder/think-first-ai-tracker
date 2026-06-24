// Configuration
const API_URL = 'http://localhost:5000/api';

// ============ ÉTAT ============
let isAuthenticated = false;
let userData = null;

// ============ INITIALISATION ============
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🧠 Popup Think First AI Tracker chargé');
    
    // Vérifier l'authentification
    await checkAuth();
    
    // Charger les statistiques
    await loadStats();
    
    // Charger le défi du jour
    await loadChallenge();
    
    // Écouter les événements
    setupEventListeners();
});

// ============ AUTHENTIFICATION ============
async function checkAuth() {
    try {
        const token = await getToken();
        
        if (token) {
            // Vérifier la validité du token
            const response = await fetch(`${API_URL}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                userData = await response.json();
                isAuthenticated = true;
                showUserInfo();
                return;
            }
        }
        
        // Non authentifié
        isAuthenticated = false;
        showLoginSection();
        
    } catch (error) {
        console.error('Erreur de vérification:', error);
        showLoginSection();
    }
}

function getToken() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['token'], (result) => {
            resolve(result.token || null);
        });
    });
}

function showUserInfo() {
    document.getElementById('login-section').style.display = 'none';
    const userInfo = document.getElementById('user-info');
    userInfo.style.display = 'flex';
    
    document.getElementById('user-name').textContent = userData.nom || 'Utilisateur';
    document.getElementById('user-level').textContent = `Niveau: ${userData.niveau || 'Débutant'}`;
}

function showLoginSection() {
    document.getElementById('user-info').style.display = 'none';
    document.getElementById('login-section').style.display = 'flex';
}

// ============ STATISTIQUES ============
async function loadStats() {
    try {
        const token = await getToken();
        if (!token) return;
        
        // Statistiques quotidiennes
        const response = await fetch(`${API_URL}/stats/daily`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const stats = await response.json();
            document.getElementById('today-sessions').textContent = stats.nb_sessions || 0;
            document.getElementById('today-time').textContent = stats.duree_totale || 0;
        }
        
        // Score de dépendance
        const scoreResponse = await fetch(`${API_URL}/stats/score`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (scoreResponse.ok) {
            const score = await scoreResponse.json();
            document.getElementById('dependency-score').textContent = score.score || 0;
        }
        
    } catch (error) {
        console.error('Erreur de chargement des statistiques:', error);
    }
}

// ============ DÉFI DU JOUR ============
async function loadChallenge() {
    try {
        const token = await getToken();
        if (!token) {
            document.getElementById('challenge-section').style.display = 'none';
            return;
        }
        
        const response = await fetch(`${API_URL}/stats/challenge/daily`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const challenge = await response.json();
            document.getElementById('challenge-content').innerHTML = `
                <p class="challenge-title">${challenge.titre || 'Réflexion avant IA'}</p>
                <p class="challenge-desc">${challenge.description || 'Réfléchissez avant d\'utiliser une IA'}</p>
                <div class="challenge-points">+${challenge.points || 10} points</div>
            `;
        }
        
    } catch (error) {
        console.error('Erreur de chargement du défi:', error);
    }
}

// ============ ÉVÉNEMENTS ============
function setupEventListeners() {
    // Connexion
    document.getElementById('login-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/login.html' });
    });
    
    document.getElementById('register-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/register.html' });
    });
    
    // Déconnexion
    document.getElementById('logout-btn').addEventListener('click', async () => {
        await chrome.storage.local.remove(['token']);
        isAuthenticated = false;
        showLoginSection();
        document.getElementById('today-sessions').textContent = '0';
        document.getElementById('today-time').textContent = '0';
        document.getElementById('dependency-score').textContent = '0';
    });
    
    // Tableau de bord
    document.getElementById('dashboard-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/dashboard.html' });
    });
    
    // Paramètres
    document.getElementById('settings-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/settings.html' });
    });
}

// ============ MISE À JOUR PERIODIQUE ============
// Mettre à jour les stats toutes les 30 secondes
setInterval(() => {
    if (isAuthenticated) {
        loadStats();
        loadChallenge();
    }
}, 30000);