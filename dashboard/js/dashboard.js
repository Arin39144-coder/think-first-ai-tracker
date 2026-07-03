/**
 * Tableau de bord principal
 */

// ============ INITIALISATION ============
document.addEventListener('DOMContentLoaded', async function() {
    // Vérifier l'authentification
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/dashboard/index.html';
        return;
    }
    
    // Charger les données
    await loadDashboard();
    await loadCharts();
    await loadAdvice();
    await loadChallenge();
    await loadProfile();
    
    // Configurer les événements
    setupNavigation();
    setupProfileForm();
    setupStatsPage();  // ← ajouté
    setupPasswordForm();   // ← ajouté
    setupDeleteAccount();  // ← ajouté
});

// ============ CHARGEMENT DES DONNÉES ============

async function loadDashboard() {
    try {
        const token = localStorage.getItem('token');
        
        // 1. Score de dépendance
        const scoreResponse = await fetch(`${API_URL}/stats/score`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (scoreResponse.ok) {
            const scoreData = await scoreResponse.json();
            updateScore(scoreData);
        }
        
        // 2. Statistiques quotidiennes
        const statsResponse = await fetch(`${API_URL}/stats/daily`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            updateStats(statsData);
        }
        
        // 3. Statistiques globales
        const globalResponse = await fetch(`${API_URL}/stats/global`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (globalResponse.ok) {
            const globalData = await globalResponse.json();
            document.getElementById('total-points').textContent = globalData.points_totaux || 0;
        }
        
    } catch (error) {
        console.error('Erreur de chargement:', error);
    }
}

// ============ MISE À JOUR DE L'INTERFACE ============

function updateScore(data) {
    const scoreElement = document.getElementById('dependency-score');
    const levelElement = document.getElementById('dependency-level');
    const dateElement = document.getElementById('score-date');
    
    if (scoreElement) {
        scoreElement.textContent = data.score || 0;
    }
    
    if (levelElement) {
        const niveau = data.niveau || 'Faible';
        levelElement.textContent = niveau;
        levelElement.className = `badge bg-${getLevelColor(niveau)}`;
    }
    
    if (dateElement && data.date_calcul) {
        dateElement.textContent = `Mis à jour le ${new Date(data.date_calcul).toLocaleDateString()}`;
    }
}

function updateStats(data) {
    document.getElementById('today-sessions').textContent = data.nb_sessions || 0;
    document.getElementById('total-time').textContent = data.duree_totale || 0;
}

function getLevelColor(niveau) {
    const colors = {
        'Faible': 'success',
        'Modéré': 'warning',
        'Élevé': 'danger',
        'Critique': 'danger'
    };
    return colors[niveau] || 'secondary';
}

// ============ GRAPHIQUES ============

let weeklyChart = null;
let platformChart = null;

async function loadCharts() {
    try {
        const token = localStorage.getItem('token');
        
        // Données hebdomadaires
        const weeklyResponse = await fetch(`${API_URL}/stats/weekly`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (weeklyResponse.ok) {
            const weeklyData = await weeklyResponse.json();
            createWeeklyChart(weeklyData);
        }
        
        // Données mensuelles pour les plateformes
        const monthlyResponse = await fetch(`${API_URL}/stats/monthly`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (monthlyResponse.ok) {
            const monthlyData = await monthlyResponse.json();
            createPlatformChart(monthlyData);
        }
        
    } catch (error) {
        console.error('Erreur de chargement des graphiques:', error);
    }
}

function createWeeklyChart(data) {
    const ctx = document.getElementById('weekly-chart').getContext('2d');
    
    // Préparer les données
    const labels = data.evolution ? data.evolution.map(d => 
        new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short' })
    ) : ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    
    const values = data.evolution ? data.evolution.map(d => d.nb_sessions) : [0, 0, 0, 0, 0, 0, 0];
    
    if (weeklyChart) {
        weeklyChart.destroy();
        weeklyChart = null;
    }
    
    weeklyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Sessions par jour',
                data: values,
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                borderColor: '#4CAF50',
                borderWidth: 2,
                pointBackgroundColor: '#4CAF50',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#ffffff'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: '#888888'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: '#888888'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
}

function createPlatformChart(data) {
    const ctx = document.getElementById('platform-chart').getContext('2d');
    
    // Préparer les données
    const platforms = data.plateformes || {};
    const labels = Object.keys(platforms);
    const values = labels.map(key => platforms[key].nb);
    const colors = ['#4CAF50', '#2196F3', '#FFC107', '#f44336', '#9C27B0'];
    
    if (platformChart) {
        platformChart.destroy();
        platformChart = null;
    }
    
    platformChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors.slice(0, labels.length),
                borderColor: '#16213e',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#ffffff',
                        padding: 10
                    }
                }
            }
        }
    });
}

// ============ CONSEILS ============

async function loadAdvice() {
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_URL}/stats/advice`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const adviceList = await response.json();
            displayAdvice(adviceList);
        }
        
    } catch (error) {
        console.error('Erreur de chargement des conseils:', error);
    }
}

function displayAdvice(adviceList) {
    const container = document.getElementById('advice-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!adviceList || adviceList.length === 0) {
        container.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle"></i>
                Aucun conseil disponible pour le moment.
            </div>
        `;
        return;
    }
    
    adviceList.forEach(advice => {
        const alertClass = `alert-${advice.type || 'info'}`;
        const icon = advice.type === 'success' ? 'fa-check-circle' :
                    advice.type === 'warning' ? 'fa-exclamation-triangle' :
                    advice.type === 'danger' ? 'fa-times-circle' : 'fa-info-circle';
        
        const div = document.createElement('div');
        div.className = 'advice-item';
        div.innerHTML = `
            <div class="alert ${alertClass}">
                <i class="fas ${icon}"></i>
                <strong>${advice.titre || ''}</strong>
                <p class="mb-0 mt-1">${advice.message || ''}</p>
            </div>
        `;
        container.appendChild(div);
    });
}

// ============ DÉFIS ============

async function loadChallenge() {
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_URL}/stats/challenge/daily`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const challenge = await response.json();
            displayChallenge(challenge);
        }
        
    } catch (error) {
        console.error('Erreur de chargement du défi:', error);
    }
}

function displayChallenge(challenge) {
    const container = document.getElementById('challenge-container');
    if (!container) return;
    
    if (!challenge) {
        container.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle"></i>
                Aucun défi disponible aujourd'hui.
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="challenge-item">
            <h6><i class="fas fa-star text-warning"></i> ${challenge.titre || 'Défi du jour'}</h6>
            <p>${challenge.description || 'Réfléchissez avant d\'utiliser une IA'}</p>
            <span class="badge bg-success">+${challenge.points || 10} points</span>
        </div>
    `;
}

// ============ PROFIL ============

async function loadProfile() {
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const user = await response.json();
            displayProfile(user);
        }
        
    } catch (error) {
        console.error('Erreur de chargement du profil:', error);
    }
}

function displayProfile(user) {
    document.getElementById('profile-name').textContent = user.nom || 'Utilisateur';
    document.getElementById('profile-email').textContent = user.email || '';
    document.getElementById('profile-level').textContent = `Niveau: ${user.niveau || 'Débutant'}`;
    document.getElementById('profile-nom').value = user.nom || '';
    document.getElementById('profile-email-input').value = user.email || '';
}
// ============ PAGE STATISTIQUES ============

let statsEvolutionChart = null;

function setupStatsPage() {
    const refreshBtn = document.getElementById('refresh-stats');
    const periodSelect = document.getElementById('period-select');
    
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadStatsPage);
    }
    if (periodSelect) {
        periodSelect.addEventListener('change', loadStatsPage);
    }
}

async function loadStatsPage() {
    try {
        const token = localStorage.getItem('token');
        const period = document.getElementById('period-select')?.value || 'weekly';
        
        const endpoint = period === 'daily' ? 'daily' : period === 'monthly' ? 'monthly' : 'weekly';
        
        const response = await fetch(`${API_URL}/stats/${endpoint}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            updateStatsPage(data);
            createStatsEvolutionChart(data);
        }
        
        // Historique des sessions
        const sessionsResponse = await fetch(`${API_URL}/sessions/utilisateur?limit=10`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (sessionsResponse.ok) {
            const sessionsData = await sessionsResponse.json();
            displaySessionsTable(sessionsData.sessions || []);
        }
        
    } catch (error) {
        console.error('Erreur chargement page stats:', error);
    }
}

function updateStatsPage(data) {
    const totalSessions = data.total_sessions || data.nb_sessions || 0;
    const totalTime = data.duree_totale || 0;
    const avgTime = data.duree_moyenne || 0;
    const platforms = data.plateformes ? Object.keys(data.plateformes).length : 0;
    
    document.getElementById('stats-total-sessions').textContent = totalSessions;
    document.getElementById('stats-total-time').textContent = `${totalTime}min`;
    document.getElementById('stats-avg-time').textContent = `${avgTime.toFixed(1)}min`;
    document.getElementById('stats-platforms-count').textContent = platforms;
}

function createStatsEvolutionChart(data) {
    const canvas = document.getElementById('stats-evolution-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    const labels = data.evolution ? data.evolution.map(d => 
        new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })
    ) : ['Aujourd\'hui'];
    
    const values = data.evolution ? data.evolution.map(d => d.nb_sessions) : [data.nb_sessions || 0];
    
    if (statsEvolutionChart) {
        statsEvolutionChart.destroy();
        statsEvolutionChart = null;
    }
    
    statsEvolutionChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Sessions',
                data: values,
                backgroundColor: 'rgba(76, 175, 80, 0.6)',
                borderColor: '#4CAF50',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#ffffff' } }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#888888' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                x: {
                    ticks: { color: '#888888' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                }
            }
        }
    });
}

function displaySessionsTable(sessions) {
    const tbody = document.getElementById('sessions-body');
    if (!tbody) return;
    
    if (!sessions || sessions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Aucune session</td></tr>';
        return;
    }
    
    tbody.innerHTML = sessions.map(s => `
        <tr>
            <td>${new Date(s.debut).toLocaleString('fr-FR')}</td>
            <td>${s.plateforme}</td>
            <td>${s.duree} min</td>
            <td>
                <span class="badge bg-${s.a_termine ? 'success' : 'warning'}">
                    ${s.a_termine ? 'Terminée' : 'En cours'}
                </span>
            </td>
        </tr>
    `).join('');
}
// ============ PAGE DÉFIS ============

async function loadChallengesPage() {
    try {
        const token = localStorage.getItem('token');
        
        // Défi quotidien
        const dailyResponse = await fetch(`${API_URL}/stats/challenge/daily`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (dailyResponse.ok) {
            const daily = await dailyResponse.json();
            document.getElementById('daily-title').textContent = daily.titre || 'Défi du jour';
            document.getElementById('daily-desc').textContent = daily.description || '';
            document.getElementById('daily-points').textContent = `+${daily.points || 10} points`;
        }
        
        // Défi hebdomadaire
        const weeklyResponse = await fetch(`${API_URL}/stats/challenge/weekly`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (weeklyResponse.ok) {
            const weekly = await weeklyResponse.json();
            document.getElementById('weekly-title').textContent = weekly.titre || 'Défi hebdomadaire';
            document.getElementById('weekly-desc').textContent = weekly.description || '';
            document.getElementById('weekly-points').textContent = `+${weekly.points || 0} points`;
        }
        
        // Points totaux
        const globalResponse = await fetch(`${API_URL}/stats/global`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (globalResponse.ok) {
            const globalData = await globalResponse.json();
            document.getElementById('challenges-total-points').textContent = globalData.points_totaux || 0;
        }
        
    } catch (error) {
        console.error('Erreur chargement page défis:', error);
    }
}

// ============ MOT DE PASSE ET SUPPRESSION DE COMPTE ============

function setupPasswordForm() {
    const form = document.getElementById('password-form');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const oldPassword = document.getElementById('old-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;
        const token = localStorage.getItem('token');
        
        if (newPassword !== confirmPassword) {
            showToast('Les nouveaux mots de passe ne correspondent pas', 'danger');
            return;
        }
        
        try {
            const response = await fetch(`${API_URL}/auth/me/password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ancien_mot_de_passe: oldPassword,
                    nouveau_mot_de_passe: newPassword
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showToast('Mot de passe changé avec succès !', 'success');
                form.reset();
            } else {
                showToast(data.error || 'Erreur lors du changement', 'danger');
            }
            
        } catch (error) {
            console.error('Erreur:', error);
            showToast('Erreur de connexion au serveur', 'danger');
        }
    });
}

function setupDeleteAccount() {
    const deleteBtn = document.getElementById('delete-account-btn');
    if (!deleteBtn) return;
    
    deleteBtn.addEventListener('click', async function() {
        const confirmed = confirm('Êtes-vous sûr de vouloir supprimer définitivement votre compte ? Cette action est irréversible.');
        if (!confirmed) return;
        
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${API_URL}/auth/me`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                localStorage.removeItem('token');
                alert('Votre compte a été supprimé.');
                window.location.href = '/dashboard/index.html';
            } else {
                showToast('Erreur lors de la suppression', 'danger');
            }
            
        } catch (error) {
            console.error('Erreur:', error);
            showToast('Erreur de connexion au serveur', 'danger');
        }
    });
}

// ============ NAVIGATION ============

function setupNavigation() {
    const navLinks = document.querySelectorAll('[data-page]');
    const pages = {
        dashboard: document.getElementById('page-dashboard'),
        stats: document.getElementById('page-stats'),
        challenges: document.getElementById('page-challenges'),
        profile: document.getElementById('page-profile')
    };
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            Object.keys(pages).forEach(key => {
                if (pages[key]) {
                    pages[key].style.display = key === page ? 'block' : 'none';
                }
            });
            
            if (page === 'stats') {
                loadStatsPage();
            }
            if (page === 'challenges') {
                loadChallengesPage();
            }
        });
    });

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            if (typeof removeToken === 'function') {
                removeToken();
            } else {
                localStorage.removeItem('token');
            }
            window.location.href = '/dashboard/index.html';
        });
    }
}

// ============ FORMULAIRE DE PROFIL ============

function setupProfileForm() {
    const form = document.getElementById('profile-form');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const nom = document.getElementById('profile-nom').value;
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${API_URL}/auth/me`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nom })
            });
            
            if (response.ok) {
                const data = await response.json();
                displayProfile(data.user);
                showToast('Profil mis à jour avec succès !', 'success');
            } else {
                showToast('Erreur lors de la mise à jour', 'danger');
            }
            
        } catch (error) {
            console.error('Erreur:', error);
            showToast('Erreur de connexion au serveur', 'danger');
        }
    });
}

// ============ TOAST NOTIFICATIONS ============

function showToast(message, type = 'info') {
    // Créer un toast simple
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.role = 'alert';
    toast.ariaLive = 'assertive';
    toast.ariaAtomic = 'true';
    
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                <i class="fas fa-${type === 'success' ? 'check-circle' : 
                             type === 'danger' ? 'exclamation-circle' : 'info-circle'} me-2"></i>
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    const bsToast = new bootstrap.Toast(toast, {
        autohide: true,
        delay: 3000
    });
    bsToast.show();
    
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

// ============ RECHARGEMENT AUTOMATIQUE ============

// Mettre à jour les données toutes les 30 secondes
setInterval(() => {
    if (document.getElementById('page-dashboard')?.style.display !== 'none') {
        loadDashboard();
        loadAdvice();
        loadChallenge();
        // loadCharts() retiré — les graphiques ne se rechargent pas automatiquement
    }
}, 30000);