// extension/popup/popup.js
const API_URL = 'http://localhost:5000/api';

let isAuthenticated = false;

document.addEventListener('DOMContentLoaded', async function() {
    console.log('Popup Think First AI Tracker chargé');
    
    await checkAuthStatus();
    await loadStats();
    await loadChallenge();
    setupEventListeners();
});

async function checkAuthStatus() {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'getToken' });
        const token = response?.token;
        
        if (token) {
            const apiResponse = await fetch(`${API_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (apiResponse.ok) {
                const user = await apiResponse.json();
                isAuthenticated = true;
                showUserInfo(user);
                return;
            }
        }
        
        isAuthenticated = false;
        showLoginSection();
        
    } catch (error) {
        console.error('Erreur:', error);
        isAuthenticated = false;
        showLoginSection();
    }
}

function showUserInfo(user) {
    document.getElementById('login-section').style.display = 'none';
    const userInfo = document.getElementById('user-info');
    userInfo.style.display = 'flex';
    document.getElementById('user-name').textContent = user.nom || 'Utilisateur';
    document.getElementById('user-level').textContent = `Niveau: ${user.niveau || 'Débutant'}`;
}

function showLoginSection() {
    document.getElementById('user-info').style.display = 'none';
    document.getElementById('login-section').style.display = 'flex';
}

// ============ STATISTIQUES ============
async function loadStats() {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'getToken' });
        const token = response?.token;
        if (!token) return;
        
        const statsResponse = await fetch(`${API_URL}/stats/daily`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (statsResponse.ok) {
            const stats = await statsResponse.json();
            document.getElementById('today-sessions').textContent = stats.nb_sessions || 0;
            document.getElementById('today-time').textContent = stats.duree_totale || 0;
        }
        
        const scoreResponse = await fetch(`${API_URL}/stats/score`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (scoreResponse.ok) {
            const score = await scoreResponse.json();
            document.getElementById('dependency-score').textContent = score.score || 0;
        }
        
    } catch (error) {
        console.error('Erreur chargement stats:', error);
    }
}

// ============ DÉFI DU JOUR ============
async function loadChallenge() {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'getToken' });
        const token = response?.token;
        if (!token) {
            const challengeSection = document.getElementById('challenge-section');
            if (challengeSection) challengeSection.style.display = 'none';
            return;
        }
        
        const challengeResponse = await fetch(`${API_URL}/stats/challenge/daily`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (challengeResponse.ok) {
            const challenge = await challengeResponse.json();
            document.getElementById('challenge-content').innerHTML = `
                <p class="challenge-title">${challenge.titre || 'Réflexion avant IA'}</p>
                <p class="challenge-desc">${challenge.description || 'Réfléchissez avant d\'utiliser une IA'}</p>
                <div class="challenge-points">+${challenge.points || 10} points</div>
            `;
        }
        
    } catch (error) {
        console.error('Erreur chargement défi:', error);
    }
}

// ============ ÉVÉNEMENTS ============
function setupEventListeners() {
    document.getElementById('login-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/dashboard/index.html' });
    });
    
    document.getElementById('register-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/dashboard/register.html' });
    });
    
    document.getElementById('logout-btn').addEventListener('click', async () => {
        await chrome.storage.local.remove(['token']);
        window.location.reload();
    });
    
    document.getElementById('dashboard-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/dashboard/dashboard.html' });
    });
    
    document.getElementById('settings-btn').addEventListener('click', () => {
        chrome.tabs.create({ url: 'http://localhost:5000/dashboard/index.html' });
    });
}

// ============ MISE À JOUR PÉRIODIQUE ============
setInterval(() => {
    if (isAuthenticated) {
        loadStats();
        loadChallenge();
    }
}, 30000);