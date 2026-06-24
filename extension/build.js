const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const filesToAdd = [
    'manifest.json',
    'background.js',
    'popup/popup.html',
    'popup/popup.css',
    'popup/popup.js',
    'content/content.js',
    'content/blocker.css',
    'icons'
].filter(f => fs.existsSync(path.join(__dirname, f)));

const fileList = filesToAdd.join(' ');

try {
    execSync(`powershell Compress-Archive -Force -Path ${filesToAdd.map(f => `"${f}"`).join(',')} -DestinationPath think-first-ai-tracker.zip`, {
        cwd: __dirname,
        stdio: 'inherit'
    });
    console.log('Extension empaquetée: think-first-ai-tracker.zip');
} catch (e) {
    console.error('Erreur:', e.message);
}