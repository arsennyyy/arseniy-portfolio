import { spawn } from 'node:child_process';

const children = [
  spawn(process.execPath, ['scripts/contact-server.mjs'], {stdio:'inherit'}),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
    stdio:'inherit',
    env:Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('PORTFOLIO_SMTP_') && name !== 'PORTFOLIO_MAIL_TO')),
  }),
];

function stop(code) {
  for (const child of children) if (child.exitCode === null) child.kill();
  process.exitCode = code;
}

for (const child of children) {
  child.on('exit', code => stop(code ?? process.exitCode ?? 0));
  child.on('error', error => { console.error(error.message); stop(1); });
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
