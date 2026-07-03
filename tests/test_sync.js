// tests/test_sync.js
// Test de la synchronisation extension ↔ dashboard

async function testSync() {
    console.log('🧪 Test de synchronisation Extension ↔ Dashboard');
    console.log('=' .repeat(50));
    
    // 1. Simuler une connexion sur le dashboard
    console.log('\n1️⃣ Connexion sur le dashboard...');
    const token = 'test-token-123456';
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ nom: 'Test User', email: 'test@test.com' }));
    
    // 2. Simuler l'appel à syncTokenToExtension
    console.log('2️⃣ Synchronisation vers l\'extension...');
    try {
        if (chrome && chrome.runtime) {
            await chrome.runtime.sendMessage({
                type: 'tokenUpdated',
                token: token,
                user: { nom: 'Test User' }
            });
            console.log('✅ Token envoyé à l\'extension');
        } else {
            console.log('⚠️ Environnement non Chrome - simulation');
        }
    } catch (e) {
        console.log('⚠️ Extension non installée');
    }
    
    // 3. Vérifier que le token est stocké
    console.log('3️⃣ Vérification du stockage...');
    const stored = await chrome.storage.local.get(['token']);
    console.log(`Token stocké: ${stored.token ? '✅ Oui' : '❌ Non'}`);
    
    // 4. Simuler une déconnexion
    console.log('4️⃣ Déconnexion...');
    localStorage.removeItem('token');
    try {
        await chrome.runtime.sendMessage({ type: 'tokenRemoved' });
        console.log('✅ Token supprimé de l\'extension');
    } catch (e) {}
    
    console.log('\n' + '=' .repeat(50));
    console.log('🏁 Test terminé');
}