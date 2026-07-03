// extension/content/content.js
console.log('🧠 Think First AI Tracker - Content Script chargé');

// Fix Firefox : ce fichier utilisait `chrome.*` directement. Firefox expose bien
// un objet `chrome` de compatibilité, mais il est limité et purement callback-based ;
// on utilise donc le polyfill standard `browserAPI` comme dans les autres fichiers.
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

// Détecter la plateforme
const platforms = {
  'chat.openai.com': 'ChatGPT',
  'chatgpt.com': 'ChatGPT',
  'gemini.google.com': 'Google Gemini',
  'claude.ai': 'Claude AI',
  'copilot.microsoft.com': 'Microsoft Copilot',
  'deepseek.com': 'DeepSeek',
  'perplexity.ai': 'Perplexity AI'
};

const hostname = window.location.hostname.replace('www.', '');
// Fix : correspondance exacte OU sous-domaine (ex: chat.deepseek.com)
const platformKey = Object.keys(platforms).find(
  key => hostname === key || hostname.endsWith('.' + key)
);
const platform = platformKey ? platforms[platformKey] : undefined;

if (platform) {
  console.log(`🔍 Plateforme détectée: ${platform}`);
  // Notifier le background
  browserAPI.runtime.sendMessage({
    type: 'platformDetected',
    platform: platform,
    url: window.location.href
  });
}

// Écouter les messages du background
browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'showBlocker') {
    showBlocker(message.data);
    sendResponse({ success: true });
  }
  if (message.type === 'hideBlocker') {
    hideBlocker();
    sendResponse({ success: true });
  }
  if (message.type === 'updateTimer') {
    updateTimer(message.time);
    sendResponse({ success: true });
  }
});

let blockerElement = null;
let timerInterval = null;

function showBlocker(data) {
  hideBlocker();
  blockerElement = document.createElement('div');
  blockerElement.id = 'tf-blocker';
  blockerElement.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
    `;
  blockerElement.innerHTML = `
        <div style="background: #1a1a2e; border-radius: 16px; padding: 40px; max-width: 500px; width: 90%; text-align: center; color: white;">
            <div style="font-size: 48px;">🧠</div>
            <h2 style="color: #4CAF50;">Think First</h2>
            <p style="color: #888;">${data.platform || 'Plateforme IA'}</p>
            <div style="font-size: 48px; font-weight: bold; color: #4CAF50; margin: 20px 0;" id="tf-timer">${String(data.thinkTime || 5).padStart(2,'0')}:00</div>
            <p style="color: #666; font-size: 12px;">Temps de réflexion restant</p>
            <div style="background: #16213e; border-radius: 8px; padding: 15px; margin: 15px 0; text-align: left;">
                <p style="color: #aaa; font-size: 12px;">✍️ Répondez aux questions :</p>
                <div style="margin-bottom: 10px;">
                    <label style="color: #ccc; font-size: 13px;">1. Quel est votre problème ?</label>
                    <textarea id="tf-probleme" style="width:100%; padding:8px; border-radius:6px; border:1px solid #2d2d44; background:#1a1a2e; color:#fff; font-size:13px; min-height:40px; box-sizing:border-box;"></textarea>
                </div>
                <div style="margin-bottom: 10px;">
                    <label style="color: #ccc; font-size: 13px;">2. Avez-vous essayé de le résoudre seul ?</label>
                    <textarea id="tf-tentative" style="width:100%; padding:8px; border-radius:6px; border:1px solid #2d2d44; background:#1a1a2e; color:#fff; font-size:13px; min-height:40px; box-sizing:border-box;"></textarea>
                </div>
            </div>
            <button id="tf-submit" style="width:100%; padding:12px; background:#4CAF50; color:white; border:none; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; opacity:0.5;" disabled>
                ⏳ Attendez la fin du minuteur...
            </button>
        </div>
    `;
  document.body.appendChild(blockerElement);
  startTimer(data.thinkTime || 5);
}

function hideBlocker() {
  if (blockerElement) {
    blockerElement.remove();
    blockerElement = null;
  }
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer(minutes) {
  let timeLeft = minutes * 60;
  const timerDisplay = document.getElementById('tf-timer');
  const submitBtn = document.getElementById('tf-submit');
  if (timerInterval) clearInterval(timerInterval);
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
        submitBtn.addEventListener('click', submitQuestionnaire);
      }
      browserAPI.runtime.sendMessage({ type: 'timerFinished' });
    } else {
      if (timerDisplay) {
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        timerDisplay.textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
      }
    }
  }, 1000);
}

function updateTimer(timeString) {
  const timerDisplay = document.getElementById('tf-timer');
  if (timerDisplay) timerDisplay.textContent = timeString;
}

function submitQuestionnaire() {
  const data = {
    probleme: document.getElementById('tf-probleme')?.value || '',
    tentative: document.getElementById('tf-tentative')?.value || '',
    temps_reflexion: 5
  };
  browserAPI.runtime.sendMessage({
    type: 'submitQuestionnaire',
    data: data
  });
}
