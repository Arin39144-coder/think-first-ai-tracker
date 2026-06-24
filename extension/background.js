// Configuration
const API_URL = 'http://localhost:5000/api';
const IA_PLATFORMS = {
    'chat.openai.com': 'ChatGPT',
    'chatgpt.com': 'ChatGPT',
    'gemini.google.com': 'Google Gemini',
    'claude.ai': 'Claude AI',
    'copilot.microsoft.com': 'Microsoft Copilot',
    'deepseek.com': 'DeepSeek',
    'perplexity.ai': 'Perplexity AI'
};

// Variables d'état
let activeTimers = {};
let userToken = null;

// ============ GESTION DE L'AUTHENTIFICATION ============

async function getAuthToken() {
    if (userToken) return userToken;
    try {
        const result = await chrome.storage.local.get(['token']);
        if (result.token) {
            userToken = result.token;
            return userToken;
        }
    } catch (error) {
        console.error('Erreur lors de la récupération du token:', error);
    }
    return null;
}

async function setAuthToken(token) {
    userToken = token;
    await chrome.storage.local.set({ token: token });
}

// ============ DÉTECTION DES PLATEFORMES IA ============

chrome.webNavigation.onCompleted.addListener(async (details) => {
    if (details.frameId !== 0) return;
    
    const url = new URL(details.url);
    const hostname = url.hostname.replace('www.', '');
    
    if (IA_PLATFORMS[hostname]) {
        const platform = IA_PLATFORMS[hostname];
        console.log(`🔍 Plateforme IA détectée: ${platform} - ${url.href}`);
        
        const token = await getAuthToken();
        if (!token) {
            console.log('⚠️ Utilisateur non connecté');
            showLoginNotification();
            return;
        }
        
        if (url.pathname.includes('think-first-blocker')) {
            return;
        }
        
        await activateThinkFirst(details.tabId, platform, url.href);
    }
});

// ============ MODE THINK FIRST ============

async function activateThinkFirst(tabId, platform, url) {
    try {
        const prefs = await getUserPreferences();
        const thinkTime = prefs.thinkTime || 5;
        
        const sessionId = await recordSessionStart(tabId, platform);
        activeTimers[tabId] = { sessionId, platform, thinkTime };
        
        await blockAccess(tabId, platform, thinkTime, sessionId);
        
        console.log(`✅ Mode Think First activé pour ${platform} (${thinkTime}min)`);
        
    } catch (error) {
        console.error('Erreur lors de l\'activation du mode Think First:', error);
        await unblockAccess(tabId);
    }
}

async function blockAccess(tabId, platform, thinkTime, sessionId) {
    await chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: (platform, thinkTime, sessionId, apiUrl) => {
            const overlay = document.createElement('div');
            overlay.id = 'think-first-overlay';
            overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            z-index: 999999;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Segoe UI', Arial, sans-serif;
            color: white;
            `;
            
            overlay.innerHTML = `
                <div style="
                    background: #2d2d2d;
                    border-radius: 20px;
                    padding: 30px;
                    width: 380px;
                    max-width: 95vw;
                    max-height: 85vh;
                    overflow-y: auto;
                    box-shadow: 0 20px 60px rgba(0,0,0,0.6);
                ">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <div style="font-size: 60px; margin-bottom: 10px; animation: pulse 2s infinite;">🧠</div>
                        <h1 style="color: #4CAF50; margin: 0; font-size: 28px;">Think First</h1>
                        <p style="color: #aaa; font-size: 16px; margin-top: 5px;">
                            ${platform} - Prenez le temps de réfléchir
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin: 20px 0;">
                        <div style="
                            font-size: 64px;
                            font-weight: bold;
                            color: #4CAF50;
                            font-family: 'Courier New', monospace;
                        " id="timer-display">${String(thinkTime).padStart(2, '0')}:00</div>
                        <p style="color: #888; font-size: 14px; margin: 5px 0;">Temps de réflexion restant</p>
                    </div>
                    
                    <div style="background: #3d3d3d; border-radius: 12px; padding: 20px; margin: 20px 0;">
                        <h3 style="color: #fff; margin: 0 0 15px 0; font-size: 16px;">
                            📝 Répondez à ces questions :
                        </h3>
                        <form id="think-form">
                            <div style="margin-bottom: 15px;">
                                <label style="display: block; color: #ccc; font-size: 14px; margin-bottom: 5px;">
                                    1. Quel est votre problème ?
                                </label>
                                <textarea id="q-probleme" style="
                                    width: 100%; padding: 10px; border-radius: 8px;
                                    border: 1px solid #555; background: #2d2d2d; color: #fff;
                                    font-size: 14px; min-height: 50px; resize: vertical; box-sizing: border-box;
                                " placeholder="Décrivez votre problème..."></textarea>
                            </div>
                            
                            <div style="margin-bottom: 15px;">
                                <label style="display: block; color: #ccc; font-size: 14px; margin-bottom: 5px;">
                                    2. Avez-vous essayé de le résoudre seul ?
                                </label>
                                <textarea id="q-tentative" style="
                                    width: 100%; padding: 10px; border-radius: 8px;
                                    border: 1px solid #555; background: #2d2d2d; color: #fff;
                                    font-size: 14px; min-height: 50px; resize: vertical; box-sizing: border-box;
                                " placeholder="Décrivez vos tentatives..."></textarea>
                            </div>
                            
                            <div style="margin-bottom: 15px;">
                                <label style="display: block; color: #ccc; font-size: 14px; margin-bottom: 5px;">
                                    3. Combien de temps avez-vous déjà réfléchi (en minutes) ?
                                </label>
                                <input type="number" id="q-temps" style="
                                    width: 100%; padding: 10px; border-radius: 8px;
                                    border: 1px solid #555; background: #2d2d2d; color: #fff;
                                    font-size: 14px; min-height: 40px; box-sizing: border-box;
                                " min="0" max="60" placeholder="0">
                            </div>
                            
                            <div style="margin-bottom: 15px;">
                                <label style="display: block; color: #ccc; font-size: 14px; margin-bottom: 5px;">
                                    4. Quelle solution avez-vous envisagée ?
                                </label>
                                <textarea id="q-solution" style="
                                    width: 100%; padding: 10px; border-radius: 8px;
                                    border: 1px solid #555; background: #2d2d2d; color: #fff;
                                    font-size: 14px; min-height: 50px; resize: vertical; box-sizing: border-box;
                                " placeholder="Votre solution envisagée..."></textarea>
                            </div>
                        </form>
                    </div>
                    
                    <!-- Bouton principal -->
                    <button id="submit-thinking" style="
                        width: 100%; padding: 14px; background: #4CAF50; color: white;
                        border: none; border-radius: 10px; font-size: 18px; font-weight: bold;
                        cursor: pointer; transition: all 0.3s ease;
                    " disabled>
                        ⏳ Attendez la fin du minuteur...
                    </button>
                    
                    <!-- Bouton accès urgent -->
                    <button id="skip-thinking" style="
                        width: 100%; padding: 10px; background: transparent; color: #888;
                        border: 1px solid #555; border-radius: 10px; font-size: 14px;
                        cursor: pointer; margin-top: 10px; transition: all 0.3s ease;
                    ">
                        ⚡ Accès urgent (ignorer le minuteur)
                    </button>
                    
                    <!-- Confirmation accès urgent -->
                    <div id="confirm-skip" style="
                        display: none; background: #3d3d3d; border-radius: 10px;
                        padding: 15px; margin-top: 10px; text-align: center;
                    ">
                        <p style="color: #ff6b6b; margin: 0 0 10px 0; font-size: 14px;">
                            ⚠️ Êtes-vous sûr ? Cette session sera marquée comme non réfléchie.
                        </p>
                        <div style="display: flex; gap: 10px;">
                            <button id="confirm-skip-yes" style="
                                flex: 1; padding: 10px; background: #ff6b6b; color: white;
                                border: none; border-radius: 8px; cursor: pointer; font-size: 14px;
                            ">Oui, accès urgent</button>
                            <button id="confirm-skip-no" style="
                                flex: 1; padding: 10px; background: #555; color: white;
                                border: none; border-radius: 8px; cursor: pointer; font-size: 14px;
                            ">Annuler</button>
                        </div>
                    </div>
                    
                    <div style="margin-top: 15px; text-align: center; font-size: 12px; color: #666;">
                        Session #${sessionId}
                    </div>
                </div>
                
                <style>
                    @keyframes pulse {
                        0%, 100% { transform: scale(1); }
                        50% { transform: scale(1.1); }
                    }
                </style>
            `;
            
            document.body.appendChild(overlay);
            
            // Minuteur
            let timeLeft = thinkTime * 60;
            const timerDisplay = document.getElementById('timer-display');
            const submitBtn = document.getElementById('submit-thinking');
            
            const timerInterval = setInterval(() => {
                timeLeft--;
                if (timeLeft <= 0) {
                    clearInterval(timerInterval);
                    timerDisplay.textContent = '00:00';
                    timerDisplay.style.color = '#ff6b6b';
                    submitBtn.disabled = false;
                    submitBtn.textContent = '✅ J\'ai réfléchi, je suis prêt !';
                    submitBtn.style.background = '#4CAF50';
                    chrome.runtime.sendMessage({
                        type: 'timerFinished',
                        sessionId: sessionId,
                        tabId: window.tabId
                    });
                } else {
                    const mins = Math.floor(timeLeft / 60);
                    const secs = timeLeft % 60;
                    timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
                }
            }, 1000);
            
            // Soumission normale
            submitBtn.addEventListener('click', async () => {
                if (submitBtn.disabled) return;
                const data = {
                    probleme: document.getElementById('q-probleme').value,
                    tentative: document.getElementById('q-tentative').value,
                    temps_reflexion: parseInt(document.getElementById('q-temps').value) || 0,
                    solution_envisagee: document.getElementById('q-solution').value,
                    a_trouve_solution: document.getElementById('q-temps').value > 0
                };
                chrome.runtime.sendMessage({
                    type: 'submitQuestionnaire',
                    sessionId: sessionId,
                    data: data,
                    tabId: window.tabId
                });
            });
            
            // Accès urgent — afficher confirmation
            document.getElementById('skip-thinking').addEventListener('click', () => {
                document.getElementById('skip-thinking').style.display = 'none';
                document.getElementById('confirm-skip').style.display = 'block';
            });
            
            // Confirmer accès urgent
            document.getElementById('confirm-skip-yes').addEventListener('click', () => {
                clearInterval(timerInterval);
                chrome.runtime.sendMessage({
                    type: 'skipQuestionnaire',
                    sessionId: sessionId,
                    tabId: window.tabId
                });
            });
            
            // Annuler accès urgent
            document.getElementById('confirm-skip-no').addEventListener('click', () => {
                document.getElementById('confirm-skip').style.display = 'none';
                document.getElementById('skip-thinking').style.display = 'block';
            });
        },
        args: [platform, thinkTime, sessionId, API_URL]
    });
}

async function unblockAccess(tabId) {
    try {
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: () => {
                const overlay = document.getElementById('think-first-overlay');
                if (overlay) overlay.remove();
            }
        });
        console.log(`✅ Accès débloqué pour l'onglet ${tabId}`);
    } catch (error) {
        console.log('Impossible de débloquer l\'onglet:', error);
    }
}

// ============ GESTION DES MESSAGES ============

// Après — version corrigée
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Message reçu:', message.type);
    
    if (message.type === 'timerFinished') {
        const tabId = sender.tab.id;  // ← corrigé
        handleTimerFinished(message.sessionId, tabId);
        sendResponse({ success: true });
    }
    
    if (message.type === 'submitQuestionnaire') {
        const tabId = sender.tab.id;  // ← corrigé
        handleQuestionnaireSubmit(message.sessionId, message.data, tabId);
        sendResponse({ success: true });
    }
    
    if (message.type === 'skipQuestionnaire') {
        const tabId = sender.tab.id;  // ← corrigé
        handleSkip(message.sessionId, tabId);
        sendResponse({ success: true });
    }
    
    if (message.type === 'getStats') {
        getStats().then(stats => sendResponse(stats));
        return true;
    }
});

// ============ GESTION DES SESSIONS ============

async function recordSessionStart(tabId, platform) {
    try {
        const token = await getAuthToken();
        if (!token) throw new Error('Utilisateur non authentifié');
        
        const response = await fetch(`${API_URL}/sessions/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                plateforme: platform,
                temps_reflexion: 5
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            return data.session.id;
        } else {
            console.error('Erreur enregistrement session:', response.status);
            return null;
        }
    } catch (error) {
        console.error('Erreur:', error);
        return null;
    }
}

async function endSession(sessionId) {
    try {
        const token = await getAuthToken();
        if (!token || !sessionId) return;
        
        await fetch(`${API_URL}/sessions/${sessionId}/end`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log(`✅ Session ${sessionId} terminée`);
    } catch (error) {
        console.error('Erreur fin de session:', error);
    }
}

async function submitQuestionnaire(sessionId, data) {
    try {
        const token = await getAuthToken();
        if (!token || !sessionId) return;
        
        await fetch(`${API_URL}/sessions/${sessionId}/questionnaire`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        console.log(`✅ Questionnaire soumis pour la session ${sessionId}`);
    } catch (error) {
        console.error('Erreur soumission questionnaire:', error);
    }
}

// ============ GESTIONNAIRES D'ÉVÉNEMENTS ============

async function handleTimerFinished(sessionId, tabId) {
    setTimeout(async () => {
        const tab = await chrome.tabs.get(tabId).catch(() => null);
        if (tab) {
            await unblockAccess(tabId);
            await endSession(sessionId);
        }
    }, 30000);
}

async function handleQuestionnaireSubmit(sessionId, data, tabId) {
    await submitQuestionnaire(sessionId, data);
    await endSession(sessionId);
    await unblockAccess(tabId);
    
    chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: '✅ Réflexion terminée !',
        message: 'Vous avez bien réfléchi avant d\'utiliser l\'IA. Continuez comme ça !'
    });
}

async function handleSkip(sessionId, tabId) {  // ← nouveau
    await submitQuestionnaire(sessionId, {
        probleme: 'Accès urgent',
        tentative: '',
        temps_reflexion: 0,
        solution_envisagee: '',
        a_trouve_solution: false
    });
    await endSession(sessionId);
    await unblockAccess(tabId);
    
    chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: '⚡ Accès urgent accordé',
        message: 'Session enregistrée comme urgente. Pensez à réfléchir la prochaine fois !'
    });
}

// ============ PRÉFÉRENCES UTILISATEUR ============

async function getUserPreferences() {
    try {
        const result = await chrome.storage.local.get(['preferences']);
        if (result.preferences) return result.preferences;
    } catch (error) {
        console.error('Erreur préférences:', error);
    }
    return { thinkTime: 5, notifications: true, autoBlock: true };
}

// ============ NOTIFICATIONS ============

function showLoginNotification() {
    chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: '🔐 Connexion requise',
        message: 'Veuillez vous connecter à Think First AI Tracker pour continuer',
        buttons: [{ title: 'Se connecter' }]
    });
}

// ============ STATISTIQUES ============

async function getStats() {
    try {
        const token = await getAuthToken();
        if (!token) return null;
        
        const response = await fetch(`${API_URL}/stats/daily`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) return await response.json();
        return null;
    } catch (error) {
        console.error('Erreur statistiques:', error);
        return null;
    }
}

// ============ INITIALISATION ============

chrome.runtime.onInstalled.addListener(() => {
    console.log('🧠 Think First AI Tracker - Extension installée');
});

chrome.runtime.onStartup.addListener(() => {
    console.log('🧠 Think First AI Tracker - Chrome démarré');
});

console.log('🧠 Think First AI Tracker - Extension démarrée');

chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
        if (activeTimers[tab.id]) delete activeTimers[tab.id];
    });
});