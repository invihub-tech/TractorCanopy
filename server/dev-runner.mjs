import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_DIR = path.join(ROOT_DIR, 'server');
const VITE_BIN = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port);
  });
}

async function findFreePort(startPort = 5000, maxTries = 30) {
  for (let p = startPort; p < startPort + maxTries; p += 1) {
    if (await isPortFree(p)) return p;
  }
  return startPort;
}

const API_PORT = await findFreePort(Number(process.env.PORT || 5000));
const HEALTH_URL = `http://127.0.0.1:${API_PORT}/api/health`;

let backend = null;
let vite = null;
let isShuttingDown = false;
let isRestartingBackend = false;

function startBackend() {
  const proc = spawn(process.execPath, [path.join(SERVER_DIR, 'index.js')], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: false,
    env: {
      ...process.env,
      PORT: String(API_PORT),
    },
  });

  proc.on('exit', (code) => {
    if (isShuttingDown || isRestartingBackend) return;
    if (code && code !== 0) shutdown(code);
  });

  backend = proc;
  return proc;
}

async function waitForBackend() {
  for (let i = 0; i < 40; i += 1) {
    if (backend && backend.exitCode !== null) return;
    try {
      const res = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(300) });
      if (res.ok) return;
    } catch {
      // Wait for SQLite init + listen
    }
    await new Promise((r) => setTimeout(r, 150));
  }
}

startBackend();
await waitForBackend();

vite = spawn(process.execPath, [VITE_BIN], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
  shell: false,
  env: {
    ...process.env,
    BACKEND_MANAGED: '1',
    API_PORT: String(API_PORT),
  },
});

function shutdown(code = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  if (backend && !backend.killed) backend.kill();
  if (vite && !vite.killed) vite.kill();
  process.exit(code);
}

// Auto-restart backend when server/*.js changes
let restartTimer = null;
const watcher = fs.watch(SERVER_DIR, (_event, filename) => {
  if (!filename || !filename.endsWith('.js') || filename === 'dev-runner.mjs') return;
  clearTimeout(restartTimer);
  restartTimer = setTimeout(async () => {
    if (isShuttingDown) return;
    isRestartingBackend = true;
    const prev = backend;
    if (prev && prev.exitCode === null) {
      await new Promise((resolve) => {
        prev.once('exit', resolve);
        prev.kill();
        setTimeout(resolve, 1000);
      });
    }
    startBackend();
    await waitForBackend();
    isRestartingBackend = false;
  }, 200);
});

process.on('SIGINT', () => {
  watcher.close();
  shutdown(0);
});
process.on('SIGTERM', () => {
  watcher.close();
  shutdown(0);
});
vite.on('exit', (code) => {
  watcher.close();
  if (code && code !== 0) shutdown(code);
});
