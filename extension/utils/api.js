/**
 * API Utils - Gestion des appels à l'API backend
 */

const API_URL = 'http://localhost:5000/api';

export async function apiRequest(endpoint, method = 'GET', data = null) {
    try {
        const token = await getToken();
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const options = {
            method: method,
            headers: headers
        };
        
        if (data) {
            options.body = JSON.stringify(data);
        }
        
        const response = await fetch(`${API_URL}${endpoint}`, options);
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        return await response.json();
        
    } catch (error) {
        console.error('API Request failed:', error);
        throw error;
    }
}

export function getToken() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['token'], (result) => {
            resolve(result.token || null);
        });
    });
}

export function setToken(token) {
    return new Promise((resolve) => {
        chrome.storage.local.set({ token: token }, resolve);
    });
}

export function removeToken() {
    return new Promise((resolve) => {
        chrome.storage.local.remove(['token'], resolve);
    });
}