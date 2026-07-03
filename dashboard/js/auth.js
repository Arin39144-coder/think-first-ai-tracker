/**
 * Gestion de l'authentification
 */

const API_URL = 'http://localhost:5000/api';

const isAuthPage = window.location.pathname.includes('index') || 
                   window.location.pathname.includes('register') ||
                   window.location.pathname === '/' ||
                   window.location.pathname.endsWith('/dashboard/');

// ============ TOKEN + SYNCHRONISATION EXTENSION ============

function setToken(token) {
    localStorage.setItem('token', token);
    syncTokenToExtension(token);
}

function getToken() {
    return localStorage.getItem('token');
}

function syncTokenToExtension(token) {
    try {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({
                type: 'tokenUpdated',
                token: token
            }, () => {
                if (chrome.runtime.lastError) {
                    console.log('Extension non disponible ou non installée');
                }
            });
        }
    } catch (e) {
        // Environnement non Chrome ou extension absente
    }
}

function removeToken() {
    localStorage.removeItem('token');
    
    try {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ type: 'tokenRemoved' }, () => {
                if (chrome.runtime.lastError) {
                    console.log('Extension non disponible');
                }
            });
        }
    } catch (e) {}
}

async function checkAuth() {
    const token = getToken();
    if (!token) {
        if (!isAuthPage) {
            window.location.href = '/dashboard/index.html';
        }
        return false;
    }
    
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const user = await response.json();
            return user;
        } else {
            removeToken();
            if (!isAuthPage) {
                window.location.href = '/dashboard/index.html';
            }
            return false;
        }
    } catch (error) {
        console.error('Erreur de vérification:', error);
        return false;
    }
}

// ============ GESTIONNAIRES D'ÉVÉNEMENTS ============

document.addEventListener('DOMContentLoaded', function() {
    
    // Formulaire de connexion
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const errorDiv = document.getElementById('login-error');
            
            try {
                const response = await fetch(`${API_URL}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, mot_de_passe: password })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    setToken(data.access_token);
                    window.location.href = '/dashboard/dashboard.html';
                } else {
                    errorDiv.textContent = data.error || 'Erreur de connexion';
                    errorDiv.style.display = 'block';
                }
            } catch (error) {
                errorDiv.textContent = 'Erreur de connexion au serveur';
                errorDiv.style.display = 'block';
                console.error(error);
            }
        });
    }
    
    // Formulaire d'inscription
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const nom = document.getElementById('nom').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const passwordConfirm = document.getElementById('password-confirm').value;
            const errorDiv = document.getElementById('register-error');
            const successDiv = document.getElementById('register-success');
            
            if (password !== passwordConfirm) {
                errorDiv.textContent = 'Les mots de passe ne correspondent pas';
                errorDiv.style.display = 'block';
                successDiv.style.display = 'none';
                return;
            }
            
            if (password.length < 6) {
                errorDiv.textContent = 'Le mot de passe doit contenir au moins 6 caractères';
                errorDiv.style.display = 'block';
                successDiv.style.display = 'none';
                return;
            }
            
            try {
                const response = await fetch(`${API_URL}/auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nom, email, mot_de_passe: password })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    successDiv.textContent = 'Inscription réussie ! Redirection vers la connexion...';
                    successDiv.style.display = 'block';
                    errorDiv.style.display = 'none';
                    
                    setTimeout(() => {
                        window.location.href = '/dashboard/index.html';
                    }, 2000);
                } else {
                    errorDiv.textContent = data.error || 'Erreur d\'inscription';
                    errorDiv.style.display = 'block';
                    successDiv.style.display = 'none';
                }
            } catch (error) {
                errorDiv.textContent = 'Erreur de connexion au serveur';
                errorDiv.style.display = 'block';
                successDiv.style.display = 'none';
                console.error(error);
            }
        });
    }
    
    // Bouton "Aller à la connexion"
    const goToLogin = document.getElementById('go-to-login');
    if (goToLogin) {
        goToLogin.addEventListener('click', () => {
            window.location.href = '/dashboard/index.html';
        });
    }
    
    // Bouton "Aller à l'inscription"
    const goToRegister = document.getElementById('go-to-register');
    if (goToRegister) {
        goToRegister.addEventListener('click', () => {
            window.location.href = '/dashboard/register.html';
        });
    }
    
    // Afficher/masquer le mot de passe
    const togglePassword = document.getElementById('toggle-password');
    if (togglePassword) {
        togglePassword.addEventListener('click', function() {
            const passwordInput = document.getElementById('password');
            const icon = this.querySelector('i');
            
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                passwordInput.type = 'password';
                icon.className = 'fas fa-eye';
            }
        });
    }
    
    // Vérifier l'auth sur les pages protégées
    if (!isAuthPage) {
        checkAuth().then(user => {
            if (user) {
                console.log('Utilisateur connecté:', user);
            }
        });
    }
});

// ============ DÉCONNEXION ============
document.addEventListener('DOMContentLoaded', function() {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            removeToken();
            window.location.href = '/dashboard/index.html';
        });
    }
});