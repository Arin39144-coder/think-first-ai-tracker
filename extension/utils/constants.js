/**
 * Constantes de l'extension
 */

export const IA_PLATFORMS = {
    'chat.openai.com': 'ChatGPT',
    'gemini.google.com': 'Google Gemini',
    'claude.ai': 'Claude AI',
    'copilot.microsoft.com': 'Microsoft Copilot',
    'deepseek.com': 'DeepSeek',
    'perplexity.ai': 'Perplexity AI'
};

export const DEFAULT_PREFERENCES = {
    thinkTime: 5,
    notifications: true,
    autoBlock: true,
    theme: 'dark'
};

export const DEPENDENCY_LEVELS = {
    'Faible': { color: '#4CAF50', icon: '🟢' },
    'Modéré': { color: '#FFC107', icon: '🟡' },
    'Élevé': { color: '#FF9800', icon: '🟠' },
    'Critique': { color: '#F44336', icon: '🔴' }
};