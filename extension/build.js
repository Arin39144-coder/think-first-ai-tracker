const fs = require('fs');
const path = require('path');

const browser = process.argv[2] || 'chrome';
const outputDir = `dist/${browser}`;

fs.mkdirSync(outputDir, { recursive: true });

// Copier les fichiers partagés
['background.js', 'popup', 'content', 'icons'].forEach(file => {
    const src = path.join('shared', file);
    const dest = path.join(outputDir, file);
    fs.cpSync(src, dest, { recursive: true });
});

// Copier le manifest spécifique au navigateur
fs.copyFileSync(
    path.join(browser, 'manifest.json'),
    path.join(outputDir, 'manifest.json')
);

console.log(`Build ${browser} terminé dans ${outputDir}/`);