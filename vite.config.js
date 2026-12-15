import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.join(__dirname, 'server');

async function isBackendHealthy(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(400),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data?.ok && data?.db === 'sqlite');
  } catch {
    return false;
  }
}

function tractorCanopzApiPlugin() {
  const preferredPort = Number(process.env.API_PORT || process.env.PORT || 5000);
  let useProxy = false;

  return {
    name: 'tractorcanopz-api-middleware',
    async config(_userConfig, { command }) {
      if (command !== 'serve') return {};

      if (process.env.BACKEND_MANAGED === '1' || (await isBackendHealthy(preferredPort))) {
        useProxy = true;
        const target = `http://127.0.0.1:${preferredPort}`;
        return {
          server: {
            proxy: {
              '/api': { target, changeOrigin: true },
              '/uploads': { target, changeOrigin: true },
            },
          },
        };
      }

      useProxy = false;
      return {};
    },
    async configureServer(server) {
      if (useProxy) return;
      const serverEntryUrl = pathToFileURL(path.join(SERVER_DIR, 'index.js')).href;
      const mod = await import(/* @vite-ignore */ `${serverEntryUrl}?v=${Date.now()}`);
      server.middlewares.use(mod.createApiMiddleware());

      let reloadTimer = null;
      const watcher = fs.watch(SERVER_DIR, (_event, filename) => {
        if (!filename || !filename.endsWith('.js') || filename === 'dev-runner.mjs') return;
        clearTimeout(reloadTimer);
        reloadTimer = setTimeout(() => {
          server.restart();
        }, 200);
      });
      server.httpServer?.once('close', () => watcher.close());
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), tractorCanopzApiPlugin()],
});
