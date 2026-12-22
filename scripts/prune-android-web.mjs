// Strips web/PWA-only artifacts from the Capacitor web bundle copied into
// android/app/src/main/assets/public.
//
// The native app is served from local files (https://localhost via Capacitor),
// so service workers, the web manifest, and PWA icons are dead weight inside
// the APK.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webDir = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'public');

if (!fs.existsSync(webDir)) {
  console.error(`[prune-android-web] Web bundle not found at ${webDir}. Run "npx cap sync android" first.`);
  process.exit(1);
}

let removedBytes = 0;
let removedFiles = 0;

function remove(target) {
  if (!fs.existsSync(target)) return;
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target)) {
      remove(path.join(target, entry));
    }
    fs.rmdirSync(target);
  } else {
    removedBytes += stat.size;
    removedFiles += 1;
    fs.rmSync(target, {force: true});
  }
}

// 1. Service worker / PWA runtime (never registered inside native Capacitor).
for (const entry of fs.readdirSync(webDir)) {
  if (/^(sw\.js|registerSW\.js|workbox-.*\.js|manifest\.webmanifest|favicon\.ico|apple-touch-icon\.png|pwa-.*\.png)$/.test(entry)) {
    remove(path.join(webDir, entry));
  }
}

const assetsDir = path.join(webDir, 'assets');
if (fs.existsSync(assetsDir)) {
  for (const entry of fs.readdirSync(assetsDir)) {
    if (/^(workbox-window|virtual_pwa-register).*\.js$/.test(entry)) {
      remove(path.join(assetsDir, entry));
    }
  }
}

// 2. Any leftover legacy GIFs (animations are shipped as WebP only).
const exercisesDir = path.join(webDir, 'assets', 'exercises');
if (fs.existsSync(exercisesDir)) {
  for (const entry of fs.readdirSync(exercisesDir)) {
    if (entry.endsWith('.gif')) remove(path.join(exercisesDir, entry));
  }
}

// 3. Strip PWA-only tags from index.html.
const indexPath = path.join(webDir, 'index.html');
if (fs.existsSync(indexPath)) {
  const before = fs.readFileSync(indexPath, 'utf8');
  const after = before
    .replace(/[ \t]*<link[^>]+rel="manifest"[^>]*>\s*/g, '')
    .replace(/[ \t]*<link[^>]+href="\/(?:pwa-[^"]+|apple-touch-icon\.png)"[^>]*>\s*/g, '')
    .replace(/\r?\n\s*\r?\n/g, '\n');
  if (after !== before) {
    removedBytes += Buffer.byteLength(before) - Buffer.byteLength(after);
    fs.writeFileSync(indexPath, after, 'utf8');
  }
}

console.log(
  `[prune-android-web] Removed ${removedFiles} files (${(removedBytes / 1024).toFixed(1)} KB) from the APK web bundle.`
);
