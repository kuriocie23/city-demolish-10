import fs from 'node:fs';
import { buildSync } from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';

const versionTag = '2.0.' + Math.floor(Date.now() / 1000);

buildSync({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  outfile: 'dist/bundle.raw.js',
});

const rawCode = fs.readFileSync('dist/bundle.raw.js', 'utf8');
const obfResult = JavaScriptObfuscator.obfuscate(rawCode, {
  compact: true,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  selfDefending: false,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.75,
});

const obfCode = obfResult.getObfuscatedCode();
fs.writeFileSync('dist/bundle.js', obfCode);
fs.unlinkSync('dist/bundle.raw.js');

let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/\.\/dist\/bundle\.js(\?v=[^"']*)?/, `./dist/bundle.js?v=${versionTag}`);
fs.writeFileSync('index.html', html);

const offlineHtml = html.replace(/<script[^>]*bundle\.js[^>]*><\/script>/, () => `<script>${obfCode}</script>`);
fs.writeFileSync('dist/city-demolish-10-offline.html', offlineHtml);

console.log(`Built v${versionTag}: dist/bundle.js (${obfCode.length} bytes, obfuscated) & dist/city-demolish-10-offline.html (${offlineHtml.length} bytes)`);
