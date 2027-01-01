// Installe les paquets de package-lock.json sans npm : telechargement, controle d'integrite, extraction.
// Usage : node installer.mjs <dossier du projet>
import { readFileSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto'; import { join, resolve } from 'node:path'; import { execFileSync } from 'node:child_process';
const root = resolve(process.argv[2]), lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const ok = (l, v) => !l || (l.some(x => x[0] !== '!') ? l.includes(v) : !l.includes('!' + v));
const todo = Object.entries(lock.packages).filter(([k, p]) => k && p.resolved && ok(p.os, process.platform) && ok(p.cpu, process.arch) && !p.libc);
const tarExe = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
await Promise.all(todo.map(async ([k, p]) => {
  const d = join(root, k); if (existsSync(join(d, 'package.json'))) return;
  const u = new URL(p.resolved); if (u.origin !== 'https://registry.npmjs.org') throw new Error('source inattendue ' + p.resolved);
  const b = Buffer.from(await (await fetch(u)).arrayBuffer()), [al, h] = p.integrity.split(' ')[0].split('-');
  if (createHash(al).update(b).digest('base64') !== h) throw new Error('empreinte fausse : ' + k);
  mkdirSync(d, { recursive: true }); const f = join(d, '.paquet.tgz'); writeFileSync(f, b); execFileSync(tarExe, ['-xzf', '.paquet.tgz', '--strip-components=1'], { cwd: d }); rmSync(f);
}));
console.log(todo.length, 'paquets en place');
