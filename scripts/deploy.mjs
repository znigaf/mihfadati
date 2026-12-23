import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit' });

run('npm run build', root);

const remoteUrl = execSync('git remote get-url origin', { cwd: root, encoding: 'utf8' }).trim();
const gitDir = path.join(dist, '.git');
if (fs.existsSync(gitDir)) fs.rmSync(gitDir, { recursive: true, force: true });

run('git init -b gh-pages', dist);
run('git add -A', dist);
run('git commit -m "Deploy to GitHub Pages"', dist);
run(`git push --force "${remoteUrl}" gh-pages:gh-pages`, dist);
fs.rmSync(gitDir, { recursive: true, force: true });
console.log('Deployed dist/ to gh-pages successfully.');
