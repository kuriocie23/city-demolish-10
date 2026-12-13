import fs from 'node:fs';
import { buildSync } from 'esbuild';

buildSync({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  outfile: 'dist/bundle.js',
});

const html = fs.readFileSync('index.html', 'utf8');
const js = fs.readFileSync('dist/bundle.js', 'utf8');
const out = html.replace(/<script[^>]*bundle\.js[^>]*><\/script>/, () => `<script>${js}</script>`);
fs.writeFileSync('dist/city-demolish-10-offline.html', out);
console.log('Built dist/bundle.js and dist/city-demolish-10-offline.html (' + out.length + ' bytes)');
