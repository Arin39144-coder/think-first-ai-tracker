/**
 * Script de test pour l'extension Chrome
 * Simule les appels à l'API backend
 */

// Configuration
const API_URL = 'http://localhost:5000/api';

// Test de l'API
async function testAPI() {
    console.log('🧪 Test de l\'API Think First AI Tracker');
    console.log('========================================\n');
    
    // 1. Test de santé
    try {
        const health = await fetch(`${API_URL}/health`);
        const healthData = await health.json();
        console.log('✅ API en ligne:', healthData.message);
    } catch (e) {
        console.error('❌ API inaccessible:', e.message);
        return false;
    }
    
    // 2. Test d'inscription
    const testEmail = `test_${Date.now()}@example.com`;
    try {
        const register = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nom: 'Test Extension',
                email: testEmail,
                mot_de_passe: 'test123456'
            })
        });
        
        if (register.ok) {
            console.log('✅ Inscription réussie');
        } else {
            console.log('⚠️ Inscription: déjà utilisée');
        }
    } catch (e) {
        console.error('❌ Erreur d\'inscription:', e.message);
    }
    
    // 3. Test de connexion
    try {
        const login = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: testEmail,
                mot_de_passe: 'test123456'
            })
        });
        
        if (login.ok) {
            const data = await login.json();
            console.log('✅ Connexion réussie');
            console.log(`   Token: ${data.access_token.substring(0, 20)}...`);
            
            // 4. Tester avec le token
            const stats = await fetch(`${API_URL}/stats/daily`, {
                headers: {
                    'Authorization': `Bearer ${data.access_token}`
                }
            });
            
            if (stats.ok) {
                const statsData = await stats.json();
                console.log('✅ Statistiques récupérées');
                console.log(`   Sessions aujourd'hui: ${statsData.nb_sessions || 0}`);
            }
        } else {
            console.error('❌ Erreur de connexion');
        }
    } catch (e) {
        console.error('❌ Erreur:', e.message);
    }
    
    console.log('\n========================================');
    console.log('🏁 Test terminé');
}

// Exécuter les tests
testAPI();