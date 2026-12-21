import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';

const args = process.argv.slice(2);
const targetArg = args.find((a) => a.startsWith('--target='))?.split('=')[1] || 'web';
const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
const RELEASE_TAG = 'ALPHA.0.3.0';
const PUBLIC_ASSET_NAME = 'unhinged_realm_architect_for_autistic_girlies_by_Daisy';

const EXPORT_ROOT = path.resolve(
  'C:/Users/laft0/Desktop/Daisy_Logs_MAIN/EXPORT/Chall_DEC',
);
const LOCAL_RELEASE_DIR = path.join(
  EXPORT_ROOT,
  'LOCAL_Unhinged_Realm_Architect_For_Autistic_Girlies',
  RELEASE_TAG,
);
const LOCAL_WRAPPED_DIR = path.join(LOCAL_RELEASE_DIR, PUBLIC_ASSET_NAME);
const RELEASE_SHORTCUT_DIR = path.join(EXPORT_ROOT, 'RELEASE');
const GITHUB_RELEASE_DIR = path.resolve('release/github');

function run(cmd, envExtra = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...process.env, ...envExtra },
  });
}

function collectFiles(rootDir, baseDir = rootDir, out = {}) {
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, baseDir, out);
    } else {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      out[rel] = new Uint8Array(fs.readFileSync(full));
    }
  }
  return out;
}

function writeReleaseZip(sourceDir, destZip) {
  fs.mkdirSync(path.dirname(destZip), { recursive: true });
  const files = collectFiles(sourceDir);
  const bytes = zipSync(files, { level: 9 });
  fs.writeFileSync(destZip, bytes);
  console.log(`Packed ${(bytes.byteLength / 1024).toFixed(1)} KB -> ${destZip}`);
}

function createWindowsShortcut(targetFolder, shortcutPath) {
  fs.mkdirSync(path.dirname(shortcutPath), { recursive: true });
  const psScript = [
    '$ws = New-Object -ComObject WScript.Shell',
    `$sc = $ws.CreateShortcut('${shortcutPath.replace(/'/g, "''")}')`,
    `$sc.TargetPath = '${targetFolder.replace(/'/g, "''")}'`,
    `$sc.Description = 'Latest release of Unhinged Realm Architect For Autistic Girlies (${RELEASE_TAG})'`,
    '$sc.Save()',
  ].join('; ');
  execSync(`powershell -NoProfile -Command "${psScript}"`, { stdio: 'inherit' });
  console.log(`Shortcut created -> ${shortcutPath}`);
}

console.log(
  `\n=== Shipping ${pkg.name} (${RELEASE_TAG}) — target: ${targetArg} ===`,
);

// 1. Quality gates
run('npm.cmd run typecheck');
run('npm.cmd test');

// 2. Build
const isOnline = targetArg === 'online';
run('npm.cmd run build', {
  VITE_ENABLE_ONLINE_RELEASE: isOnline ? 'true' : 'false',
});

// 3. Offline Audit Gate (mandatory for offline targets)
if (!isOnline) {
  run('node scripts/offline-audit.mjs');
} else {
  console.log('Online target selected: see docs/RELEASE_ONLINE_BLUEPRINT.md for OAuth/Blob env vars.');
}

// 4. Local folder-wrapped EXPORT zip + flat GitHub universal.zip
const localZipPath = path.join(LOCAL_WRAPPED_DIR, `${PUBLIC_ASSET_NAME}.zip`);
const universalZipPath = path.join(GITHUB_RELEASE_DIR, 'universal.zip');
writeReleaseZip(path.resolve('dist'), localZipPath);
writeReleaseZip(path.resolve('dist'), universalZipPath);

// 5. RELEASE shortcut (.lnk) on Windows
if (process.platform === 'win32') {
  const lnkPath = path.join(
    RELEASE_SHORTCUT_DIR,
    'Unhinged_Realm_Architect_For_Autistic_Girlies.lnk',
  );
  createWindowsShortcut(LOCAL_RELEASE_DIR, lnkPath);
}

// 6. Optional native wrapper instructions / execution
if (targetArg === 'desktop' || targetArg === 'all') {
  console.log('\nDesktop wrapper ready at electron/main.cjs (install electron + electron-builder to compile .exe/.dmg).');
}
if (targetArg === 'android' || targetArg === 'all') {
  console.log('\nAndroid Capacitor config ready at capacitor.config.ts (install @capacitor/cli @capacitor/android to sync APK).');
}

console.log(`\n=== Ship Complete (${RELEASE_TAG}) ===`);
