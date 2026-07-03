// extension/background.js - Version avec synchronisation (corrigée pour Firefox / Manifest V2)
// Polyfill Chrome/Firefox
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;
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

let userToken = null;
let activeTimers = {};
let syncInterval = null;

// ============================================
// NOTE IMPORTANTE (fix Firefox / Manifest V2)
// ============================================
// `browserAPI.scripting.executeScript({ func, args })` est une API
// Manifest V3 (chrome.scripting). Ce manifest est en manifest_version: 2,
// donc cette API n'existe pas sous Firefox (ni sous Chrome en MV2).
// On utilise à la place `browserAPI.tabs.executeScript(tabId, { code })`,
// disponible en MV2 sur Firefox et Chrome.
// Pour ne rien changer au comportement/au contenu injecté, on convertit
// chaque fonction en chaîne de code via `.toString()` puis on l'invoke
// immédiatement, en lui passant les paramètres sérialisés en JSON.

function buildInjectableCode(fn, ...args) {
  const serializedArgs = args.map(a => JSON.stringify(a)).join(', ');
  return `(${fn.toString()})(${serializedArgs});`;
}

// ============================================
// 1. GESTION DU TOKEN AVEC SYNCHRONISATION
// ============================================

async function getTokenFromDashboard() {
  try {
    const allTabs = await browserAPI.tabs.query({});
    const tabs = allTabs.filter(t => t.url && t.url.startsWith('http://localhost:5000'));
    for (const tab of tabs) {
      try {
        const result = await browserAPI.tabs.executeScript(tab.id, {
          code: "localStorage.getItem('token');"
        });
        if (result && result[0]) {
          const token = result[0];
          await browserAPI.storage.local.set({ token: token });
          userToken = token;
          return token;
        }
      } catch (e) {
        // Ignorer les erreurs sur un onglet
      }
    }
  } catch (error) {
    console.error('Erreur de synchronisation:', error);
  }
  return null;
}

async function getAuthToken(forceSync = false) {
  if (userToken && !forceSync) return userToken;
  const dashboardToken = await getTokenFromDashboard();
  if (dashboardToken) {
    userToken = dashboardToken;
    return dashboardToken;
  }
  try {
    const result = await browserAPI.storage.local.get(['token']);
    if (result.token) {
      userToken = result.token;
      return result.token;
    }
  } catch (error) {
    console.error('Erreur:', error);
  }
  return null;
}

async function setAuthToken(token) {
  userToken = token;
  await browserAPI.storage.local.set({ token: token });
  await syncTokenToDashboard(token);
}

async function syncTokenToDashboard(token) {
  try {
    const allTabs = await browserAPI.tabs.query({});
    const tabs = allTabs.filter(t => t.url && t.url.startsWith('http://localhost:5000'));
    for (const tab of tabs) {
      try {
        await browserAPI.tabs.executeScript(tab.id, {
          code: `localStorage.setItem('token', ${JSON.stringify(token)});`
        });
      } catch (e) {
        // Ignorer
      }
    }
  } catch (error) {
    console.error('Erreur de synchronisation:', error);
  }
}

async function removeAuthToken() {
  userToken = null;
  await browserAPI.storage.local.remove(['token']);
  try {
    const allTabs = await browserAPI.tabs.query({});
    const tabs = allTabs.filter(t => t.url && t.url.startsWith('http://localhost:5000'));
    for (const tab of tabs) {
      try {
        await browserAPI.tabs.executeScript(tab.id, {
          code: "localStorage.removeItem('token');"
        });
      } catch (e) {}
    }
  } catch (error) {}
}

// ============================================
// 2. ÉCOUTE DES CHANGEMENTS DU TOKEN
// ============================================

browserAPI.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.token) {
    const newToken = changes.token.newValue;
    userToken = newToken || null;
    console.log(newToken ? 'Token mis à jour' : 'Token supprimé');
  }
});

// ============================================
// 3. SYNCHRONISATION PÉRIODIQUE
// ============================================

function startPeriodicSync() {
  if (syncInterval) clearInterval(syncInterval);
  syncInterval = setInterval(async () => {
    const dashboardToken = await getTokenFromDashboard();
    const stored = await browserAPI.storage.local.get(['token']);
    const storedToken = userToken || stored.token;
    if (dashboardToken && dashboardToken !== storedToken) {
      console.log('Nouveau token détecté sur le dashboard');
      userToken = dashboardToken;
      await browserAPI.storage.local.set({ token: dashboardToken });
    }
  }, 5000);
}

// ============================================
// 4. DÉTECTION DES PLATEFORMES IA
// ============================================

browserAPI.webNavigation.onCompleted.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const url = new URL(details.url);
  const hostname = url.hostname.replace('www.', '');
  // Fix : IA_PLATFORMS ne matchait que le hostname EXACT ('deepseek.com'),
  // alors que le vrai domaine est un sous-domaine ('chat.deepseek.com').
  // Le manifest autorise bien "https://*.deepseek.com/*", donc on aligne
  // la détection sur la même logique : hostname exact OU sous-domaine.
  const platformKey = Object.keys(IA_PLATFORMS).find(
    key => hostname === key || hostname.endsWith('.' + key)
  );
  if (platformKey) {
    const platform = IA_PLATFORMS[platformKey];
    console.log(`Plateforme IA détectée: ${platform} (hostname: ${hostname})`);
    const token = await getAuthToken(true);
    if (!token) {
      console.log('Utilisateur non connecté');
      showLoginNotification();
      return;
    }
    await activateThinkFirst(details.tabId, platform, url.href);
  }
});

// ============================================
// 5. MODE THINK FIRST
// ============================================

async function activateThinkFirst(tabId, platform, url) {
  try {
    const token = await getAuthToken();
    if (!token) return;
    const prefs = await getUserPreferences();
    const thinkTime = prefs.thinkTime || 5;
    const sessionId = await recordSessionStart(tabId, platform);
    if (!sessionId) {
      console.error('Impossible de créer la session');
      return;
    }
    activeTimers[tabId] = { sessionId, platform, thinkTime };
    await blockAccess(tabId, platform, thinkTime, sessionId);
    console.log(`Mode Think First activé pour ${platform}`);
  } catch (error) {
    console.error('Erreur:', error);
    await unblockAccess(tabId);
  }
}

// Fonction injectée dans la page (contenu/HTML strictement identique à l'original)
function blockAccessInjected(platform, thinkTime, sessionId) {
  if (document.getElementById('tf-blocker')) return;
  const overlay = document.createElement('div');
  overlay.id = 'tf-blocker';
  overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.4);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        z-index: 2147483647;
        display: flex; align-items: center; justify-content: center;
        font-family: Arial, sans-serif;
    `;
  overlay.innerHTML = `
        <div style="background: #1a1a2e; border-radius: 16px; padding: 30px; width: 380px; max-width: 95vw; max-height: 85vh; overflow-y: auto; text-align: center; color: white; box-shadow: 0 20px 60px rgba(0,0,0,0.6);">
            <div style="font-size: 48px;">🧠</div>
            <h2 style="color: #4CAF50; margin: 8px 0;">Think First</h2>
            <p style="color: #888;">${platform}</p>
            <div style="font-size: 48px; font-weight: bold; color: #4CAF50; margin: 20px 0;" id="tf-timer">${String(thinkTime).padStart(2,'0')}:00</div>
            <p style="color: #666; font-size: 12px;">Temps de réflexion restant</p>
            <div style="background: #16213e; border-radius: 8px; padding: 15px; margin: 15px 0; text-align: left;">
                <p style="color: #aaa; font-size: 12px;">Répondez aux questions :</p>
                <div style="margin-bottom: 10px;">
                    <label style="color: #ccc; font-size: 13px;">1. Quel est votre problème ?</label>
                    <textarea id="tf-probleme" style="width:100%; padding:8px; border-radius:6px; border:1px solid #2d2d44; background:#1a1a2e; color:#fff; font-size:13px; min-height:40px; box-sizing:border-box;"></textarea>
                </div>
                <div style="margin-bottom: 10px;">
                    <label style="color: #ccc; font-size: 13px;">2. Avez-vous essayé de le résoudre seul ?</label>
                    <textarea id="tf-tentative" style="width:100%; padding:8px; border-radius:6px; border:1px solid #2d2d44; background:#1a1a2e; color:#fff; font-size:13px; min-height:40px; box-sizing:border-box;"></textarea>
                </div>
                <div style="margin-bottom: 10px;">
                    <label style="color: #ccc; font-size: 13px;">3. Quelle solution avez-vous envisagée ?</label>
                    <textarea id="tf-solution" style="width:100%; padding:8px; border-radius:6px; border:1px solid #2d2d44; background:#1a1a2e; color:#fff; font-size:13px; min-height:40px; box-sizing:border-box;"></textarea>
                </div>
                <div>
                    <label style="color: #ccc; font-size: 13px;">
                        <input type="checkbox" id="tf-found-solution"> J'ai trouvé une solution
                    </label>
                </div>
            </div>
            <button id="tf-submit" style="width:100%; padding:12px; background:#4CAF50; color:white; border:none; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; opacity:0.5;" disabled>
                ⏳ Attendez la fin du minuteur...
            </button>
            <button id="tf-skip" style="width:100%; padding:10px; background:transparent; color:#888; border:1px solid #555; border-radius:8px; font-size:14px; cursor:pointer; margin-top:10px;">
                ⚡ Accès urgent (ignorer le minuteur)
            </button>
            <div id="tf-confirm-skip" style="display:none; background:#16213e; border-radius:8px; padding:15px; margin-top:10px; text-align:center;">
                <p style="color:#ff6b6b; font-size:13px; margin:0 0 10px 0;">Êtes-vous sûr ? Cette session sera marquée comme non réfléchie.</p>
                <div style="display:flex; gap:10px;">
                    <button id="tf-skip-yes" style="flex:1; padding:8px; background:#ff6b6b; color:white; border:none; border-radius:6px; cursor:pointer; font-size:13px;">Oui</button>
                    <button id="tf-skip-no" style="flex:1; padding:8px; background:#555; color:white; border:none; border-radius:6px; cursor:pointer; font-size:13px;">Annuler</button>
                </div>
            </div>
        </div>
    `;
  document.body.appendChild(overlay);
  let timeLeft = thinkTime * 60;
  const timerDisplay = document.getElementById('tf-timer');
  const submitBtn = document.getElementById('tf-submit');
  const timerInterval = setInterval(() => {
    timeLeft--;
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      timerDisplay.textContent = '00:00';
      timerDisplay.style.color = '#ff6b6b';
      submitBtn.disabled = false;
      submitBtn.textContent = '✅ J\'ai réfléchi, je suis prêt !';
      submitBtn.style.opacity = '1';
    } else {
      const mins = Math.floor(timeLeft / 60);
      const secs = timeLeft % 60;
      timerDisplay.textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
    }
  }, 1000);
  submitBtn.addEventListener('click', () => {
    if (submitBtn.disabled) return;
    const data = {
      probleme: document.getElementById('tf-probleme')?.value || '',
      tentative: document.getElementById('tf-tentative')?.value || '',
      solution: document.getElementById('tf-solution')?.value || '',
      a_trouve_solution: document.getElementById('tf-found-solution')?.checked || false,
      temps_reflexion: thinkTime
    };
    const runtimeAPI = typeof browser !== 'undefined' ? browser : chrome;
    runtimeAPI.runtime.sendMessage({
      type: 'submitQuestionnaire',
      sessionId: sessionId,
      data: data
    });
  });
  document.getElementById('tf-skip').addEventListener('click', () => {
    document.getElementById('tf-skip').style.display = 'none';
    document.getElementById('tf-confirm-skip').style.display = 'block';
  });
  document.getElementById('tf-skip-yes').addEventListener('click', () => {
    clearInterval(timerInterval);
    const runtimeAPI = typeof browser !== 'undefined' ? browser : chrome;
    runtimeAPI.runtime.sendMessage({
      type: 'skipQuestionnaire',
      sessionId: sessionId
    });
  });
  document.getElementById('tf-skip-no').addEventListener('click', () => {
    document.getElementById('tf-confirm-skip').style.display = 'none';
    document.getElementById('tf-skip').style.display = 'block';
  });
}

async function blockAccess(tabId, platform, thinkTime, sessionId) {
  const code = buildInjectableCode(blockAccessInjected, platform, thinkTime, sessionId);
  await browserAPI.tabs.executeScript(tabId, { code });
}

function unblockAccessInjected() {
  const overlay = document.getElementById('tf-blocker');
  if (overlay) overlay.remove();
}

async function unblockAccess(tabId) {
  if (!tabId) return;
  try {
    const code = buildInjectableCode(unblockAccessInjected);
    await browserAPI.tabs.executeScript(tabId, { code });
  } catch (error) {}
}

// ============================================
// 6. ENREGISTREMENT DES SESSIONS
// ============================================

async function recordSessionStart(tabId, platform) {
  try {
    const token = await getAuthToken();
    if (!token) return null;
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
    }
    return null;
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
  } catch (error) {
    console.error('Erreur:', error);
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
      body: JSON.stringify({
        probleme: data.probleme,
        tentative: data.tentative,
        solution_envisagee: data.solution,
        temps_reflexion: data.temps_reflexion,
        a_trouve_solution: data.a_trouve_solution
      })
    });
  } catch (error) {
    console.error('Erreur:', error);
  }
}

async function handleSkip(sessionId, tabId) {
  await submitQuestionnaire(sessionId, {
    probleme: 'Accès urgent',
    tentative: '',
    solution: '',
    a_trouve_solution: false,
    temps_reflexion: 0
  });
  await endSession(sessionId);
  await unblockAccess(tabId);
  browserAPI.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: 'Accès urgent accordé',
    message: 'Session enregistrée comme urgente.'
  });
}

// ============================================
// 7. GESTION DES MESSAGES
// ============================================

browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = sender.tab?.id;
  if (message.type === 'submitQuestionnaire') {
    submitQuestionnaire(message.sessionId, message.data);
    endSession(message.sessionId);
    unblockAccess(tabId);
    sendResponse({ success: true });
    return true;
  }
  if (message.type === 'skipQuestionnaire') {
    handleSkip(message.sessionId, tabId);
    sendResponse({ success: true });
    return true;
  }
  if (message.type === 'getToken') {
    getAuthToken().then(token => sendResponse({ token }));
    return true;
  }
});

// ============================================
// 8. NOTIFICATIONS
// ============================================

function showLoginNotification() {
  browserAPI.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: 'Connexion requise',
    message: 'Connectez-vous au dashboard pour utiliser l\'extension',
    buttons: [{ title: 'Ouvrir le dashboard' }]
  });
}

browserAPI.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  if (buttonIndex === 0) {
    browserAPI.tabs.create({ url: 'http://localhost:5000/dashboard/index.html' });
  }
});

// ============================================
// 9. PRÉFÉRENCES
// ============================================

async function getUserPreferences() {
  try {
    const result = await browserAPI.storage.local.get(['preferences']);
    if (result.preferences) return result.preferences;
  } catch (error) {}
  return { thinkTime: 5, notifications: true, autoBlock: true };
}

// ============================================
// 10. INITIALISATION
// ============================================

browserAPI.runtime.onInstalled.addListener(() => {
  console.log('Think First AI Tracker - Extension installée');
});

console.log('Think First AI Tracker - Extension démarrée');
console.log('Synchronisation automatique activée');

startPeriodicSync();

// Fix Firefox : browser.tabs.query ne supporte pas les callbacks (API promise-only),
// contrairement à chrome.tabs.query. On utilise donc .then() pour rester compatible
// avec Firefox ET Chrome (via le polyfill browserAPI).
browserAPI.tabs.query({}).then((tabs) => {
  tabs.forEach(tab => {
    if (activeTimers[tab.id]) delete activeTimers[tab.id];
  });
});
