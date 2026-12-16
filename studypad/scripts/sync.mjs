// 同步前端源码到 Capacitor 工程并执行 cap copy android（不打包 APK）。
import { cpSync, readdirSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.resolve(root, '../studypad-app');
const www = path.join(app, 'www');
mkdirSync(path.join(www, 'js'), { recursive: true });
mkdirSync(path.join(www, 'css'), { recursive: true });
for (const f of readdirSync(path.join(root, 'js'))) {
  if (f.endsWith('.js')) cpSync(path.join(root, 'js', f), path.join(www, 'js', f));
}
cpSync(path.join(root, 'css/style.css'), path.join(www, 'css/style.css'));
cpSync(path.join(root, 'index.html'), path.join(www, 'index.html'));
execFileSync('npx', ['--yes', '@capacitor/cli@6', 'copy', 'android'], { cwd: app, stdio: 'inherit' });
console.log('Synchronized studypad -> studypad-app/www and android assets');
