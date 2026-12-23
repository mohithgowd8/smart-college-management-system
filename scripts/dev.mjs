import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const server = spawn(process.execPath, ['server/index.mjs'], {
  stdio: 'inherit',
  env: { ...process.env },
});

const vite = spawn(npmCmd, ['run', 'dev'], {
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env },
});

const shutdown = () => {
  server.kill('SIGTERM');
  vite.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`API server exited with code ${code}`);
    vite.kill('SIGTERM');
    process.exit(code);
  }
});
vite.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`Vite exited with code ${code}`);
    server.kill('SIGTERM');
    process.exit(code);
  }
});
