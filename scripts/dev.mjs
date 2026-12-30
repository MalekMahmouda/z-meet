import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';

const PORT = 5273;

function waitForPort(port, timeoutMs = 30_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = createServer()
        .once('error', () => {
          socket.close();
          resolve(true);
        })
        .once('listening', () => {
          socket.close();
          if (Date.now() - started > timeoutMs) reject(new Error('Vite did not start in time.'));
          else setTimeout(attempt, 250);
        })
        .listen(port, '127.0.0.1');
    };
    attempt();
  });
}

const vite = spawn('npx', ['vite'], { stdio: 'inherit', shell: process.platform === 'win32' });
let electron;

try {
  await waitForPort(PORT);
  electron = spawn('npx', ['electron', '.'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, VITE_DEV_SERVER_URL: `http://localhost:${PORT}`, NODE_ENV: 'development' },
  });
  electron.on('exit', () => {
    vite.kill();
    process.exit(0);
  });
} catch (error) {
  console.error(error);
  vite.kill();
  process.exit(1);
}

process.on('SIGINT', () => {
  electron?.kill();
  vite.kill();
  process.exit(0);
});

await delay(0);
