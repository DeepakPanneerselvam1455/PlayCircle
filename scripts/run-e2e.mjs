import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const host = '127.0.0.1';
const port = 4173;
const url = `http://${host}:${port}/`;

const viteBin = path.join(rootDir, 'apps', 'web', 'node_modules', 'vite', 'bin', 'vite.js');
const playwrightBin = path.join(rootDir, 'node_modules', '@playwright', 'test', 'cli.js');

function waitForServer(targetUrl, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(targetUrl, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });
      req.setTimeout(1000, () => {
        req.destroy();
        retry();
      });
      req.on('error', () => {
        retry();
      });
    };

    const retry = () => {
      if (Date.now() > deadline) {
        reject(new Error(`Timed out waiting for preview server at ${targetUrl}`));
        return;
      }
      setTimeout(attempt, 200);
    };

    attempt();
  });
}

function stopChild(child) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null) {
      resolve();
      return;
    }

    const done = () => {
      clearTimeout(timer);
      resolve();
    };

    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        // Already exited
      }
      resolve();
    }, 3000);

    child.once('exit', done);

    try {
      child.kill('SIGTERM');
    } catch {
      done();
    }
  });
}

async function main() {
  const server = spawn(
    process.execPath,
    [viteBin, 'preview', 'apps/web', '--host', host, '--port', String(port), '--strictPort'],
    {
      cwd: rootDir,
      stdio: 'ignore',
      windowsHide: true,
    },
  );

  let exitCode = 1;

  try {
    await waitForServer(url);

    const args = process.argv.slice(2);
    exitCode = await new Promise((resolve) => {
      const runner = spawn(process.execPath, [playwrightBin, 'test', ...args], {
        cwd: rootDir,
        stdio: 'inherit',
        windowsHide: true,
        env: { ...process.env, PLAYWRIGHT_MANAGED_SERVER: '1' },
      });

      runner.once('error', (err) => {
        console.error('Failed to start Playwright:', err.message);
        resolve(1);
      });

      runner.once('exit', (code) => {
        resolve(code ?? 1);
      });
    });
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    exitCode = 1;
  } finally {
    await stopChild(server);
  }

  process.exit(exitCode);
}

void main();
