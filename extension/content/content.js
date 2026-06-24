/**
 * Content Script - S'exécute sur les pages des plateformes IA
 * Gère l'affichage du bloqueur et les interactions
 */

console.log('🧠 Think First AI Tracker - Content Script chargé');

// ============ DÉTECTION DE LA PAGE ============
const currentUrl = window.location.href;
const platform = detectPlatform(currentUrl);

function detectPlatform(url) {
    const platforms = {
        'chat.openai.com': 'ChatGPT',
        'gemini.google.com': 'Google Gemini',
        'claude.ai': 'Claude AI',
        'copilot.microsoft.com': 'Microsoft Copilot'
    };
    
    try {
        const hostname = new URL(url).hostname.replace('www.', '');
        return platforms[hostname] || null;
    } catch {
        return null;
    }
}

// ============ ÉCOUTE DES MESSAGES ============
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'blockAccess') {
        blockAccess(message.data);
        sendResponse({ success: true });
    }
    
    if (message.type === 'unblockAccess') {
        unblockAccess();
        sendResponse({ success: true });
    }
    
    if (message.type === 'updateTimer') {
        updateTimer(message.time);
        sendResponse({ success: true });
    }
});

// ============ FONCTIONS DE BLOCAGE ============
let blockerOverlay = null;
let timerInterval = null;

function blockAccess(data) {
    // Supprimer l'ancien overlay s'il existe
    unblockAccess();
    
    // Créer l'overlay
    blockerOverlay = document.createElement('div');
    blockerOverlay.id = 'tf-blocker';
    blockerOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.85);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: white;
    `;
    
    blockerOverlay.innerHTML = `
        <div style="
            background: #1a1a2e;
            border-radius: 20px;
            padding: 40px;
            max-width: 500px;
            width: 90%;
            text-align: center;
            box-shadow: 0 20px 60px rgba(0,0,0,0.8);
        ">
            <div style="font-size: 48px; margin-bottom: 10px;">🧠</div>
            <h1 style="color: #4CAF50; margin: 0; font-size: 24px;">Think First</h1>
            <p style="color: #888; margin: 5px 0 20px 0; font-size: 14px;">
                ${data.platform || 'Plateforme IA'}
            </p>
            
            <div style="
                font-size: 56px;
                font-weight: bold;
                color: #4CAF50;
                font-family: 'Courier New', monospace;
                margin: 20px 0;
            " id="tf-timer">${String(data.thinkTime || 5).padStart(2, '0')}:00</div>
            <p style="color: #666; font-size: 12px; margin: -10px 0 20px 0;">
                Temps de réflexion restant
            </p>
            
            <div style="
                background: #16213e;
                border-radius: 12px;
                padding: 15px;
                margin: 15px 0;
                text-align: left;
            ">
                <p style="color: #aaa; font-size: 12px; margin: 0 0 10px 0;">
                    ✍️ Répondez aux questions :
                </p>
                <div style="margin-bottom: 10px;">
                    <label style="display: block; color: #ccc; font-size: 13px; margin-bottom: 3px;">
                        1. Quel est votre problème ?
                    </label>
                    <textarea class="tf-input" id="tf-probleme" style="
                        width: 100%;
                        padding: 8px;
                        border-radius: 6px;
                        border: 1px solid #2d2d44;
                        background: #1a1a2e;
                        color: #fff;
                        font-size: 13px;
                        min-height: 40px;
                        resize: vertical;
                        box-sizing: border-box;
                    " placeholder="Décrivez votre problème..."></textarea>
                </div>
                <div style="margin-bottom: 10px;">
                    <label style="display: block; color: #ccc; font-size: 13px; margin-bottom: 3px;">
                        2. Avez-vous essayé de le résoudre seul ?
                    </label>
                    <textarea class="tf-input" id="tf-tentative" style="
                        width: 100%;
                        padding: 8px;
                        border-radius: 6px;
                        border: 1px solid #2d2d44;
                        background: #1a1a2e;
                        color: #fff;
                        font-size: 13px;
                        min-height: 40px;
                        resize: vertical;
                        box-sizing: border-box;
                    " placeholder="Décrivez vos tentatives..."></textarea>
                </div>
            </div>
            
            <button id="tf-submit" style="
                width: 100%;
                padding: 12px;
                background: #4CAF50;
                color: white;
                border: none;
                border-radius: 10px;
                font-size: 16px;
                font-weight: bold;
                cursor: pointer;
                transition: all 0.3s ease;
                opacity: 0.5;
            " disabled>
                ⏳ Attendez la fin du minuteur...
            </button>
            
            <div style="margin-top: 12px; font-size: 11px; color: #444;">
                Session #${data.sessionId || '0'}
            </div>
        </div>
    `;
    
    document.body.appendChild(blockerOverlay);
    
    // Démarrer le minuteur
    startTimer(data.thinkTime || 5, data.sessionId);
}

function unblockAccess() {
    if (blockerOverlay) {
        blockerOverlay.remove();
        blockerOverlay = null;
    }
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function startTimer(minutes, sessionId) {
    let timeLeft = minutes * 60;
    const timerDisplay = document.getElementById('tf-timer');
    const submitBtn = document.getElementById('tf-submit');
    
    if (timerInterval) {
        clearInterval(timerInterval);
    }
    
    timerInterval = setInterval(() => {
        timeLeft--;
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            
            if (timerDisplay) {
                timerDisplay.textContent = '00:00';
                timerDisplay.style.color = '#ff6b6b';
            }
            
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = '✅ J\'ai réfléchi, je suis prêt !';
                submitBtn.style.opacity = '1';
                submitBtn.style.background = '#4CAF50';
                
                submitBtn.addEventListener('click', submitQuestionnaire);
            }
            
            // Notifier le background
            chrome.runtime.sendMessage({
                type: 'timerFinished',
                sessionId: sessionId
            });
            
        } else {
            if (timerDisplay) {
                const mins = Math.floor(timeLeft / 60);
                const secs = timeLeft % 60;
                timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            }
        }
    }, 1000);
}

function updateTimer(timeString) {
    const timerDisplay = document.getElementById('tf-timer');
    if (timerDisplay) {
        timerDisplay.textContent = timeString;
    }
}

function submitQuestionnaire() {
    const data = {
        probleme: document.getElementById('tf-probleme')?.value || '',
        tentative: document.getElementById('tf-tentative')?.value || '',
        temps_reflexion: 5, // Valeur par défaut
        solution_envisagee: ''
    };
    
    chrome.runtime.sendMessage({
        type: 'submitQuestionnaire',
        data: data
    });
}

// ============ STYLES DYNAMIQUES ============
// Ajouter des styles pour le bloqueur
const style = document.createElement('style');
style.textContent = `
    .tf-input:focus {
        outline: 2px solid #4CAF50;
        outline-offset: -1px;
    }
    
    #tf-submit:not(:disabled):hover {
        transform: scale(1.02);
    }
`;
document.head.appendChild(style);

console.log('✅ Content Script Think First AI Tracker prêt');