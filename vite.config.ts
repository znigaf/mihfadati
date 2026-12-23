import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function injectSwPrecachePlugin(): Plugin {
  return {
    name: 'inject-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assets: string[] = ['./', './index.html', './manifest.webmanifest'];
      const walk = (dir: string, relBase = '') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            walk(full, rel);
          } else if (entry.name !== 'sw.js' && entry.name !== 'CNAME' && entry.name !== '.nojekyll' && !entry.name.endsWith('.map')) {
            const url = `./${rel}`;
            if (!assets.includes(url)) assets.push(url);
          }
        }
      };
      walk(distDir);

      const version = `mihfadati-v${Date.now()}`;
      let swContent = fs.readFileSync(swPath, 'utf8');
      swContent = swContent
        .replace('__CACHE_VERSION__', version)
        .replace('__PRECACHE_URLS__', JSON.stringify(assets, null, 2));
      fs.writeFileSync(swPath, swContent, 'utf8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), injectSwPrecachePlugin()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
