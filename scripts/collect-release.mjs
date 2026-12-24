import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

// Gathers what to upload to a GitHub release, including the latest.json the updater reads.
const root = new URL('../', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('package.json', root)));
const config = JSON.parse(readFileSync(new URL('src-tauri/tauri.conf.json', root)));
const bundle = new URL('src-tauri/target/release/bundle/', root);
const upload = new URL('upload/', bundle);

if (process.platform !== 'darwin') {
  throw new Error('Only Mac releases can be collected so far.');
}
const arch = (process.arch === 'arm64') ? 'aarch64' : 'x86_64';
const archive = `CalcNotes_${version}_${arch}.app.tar.gz`;
const downloads = config.plugins.updater.endpoints[0].replace('/latest/download/latest.json', `/download/v${version}/`);

rmSync(upload, { force: true, recursive: true });
mkdirSync(upload);
copyFileSync(new URL(`dmg/CalcNotes_${version}_${arch}.dmg`, bundle), new URL(`CalcNotes_${version}_${arch}.dmg`, upload));
copyFileSync(new URL('macos/CalcNotes.app.tar.gz', bundle), new URL(archive, upload));
writeFileSync(new URL('latest.json', upload), JSON.stringify({
  version,
  pub_date: new Date().toISOString(),
  platforms: {
    [`darwin-${arch}`]: {
      signature: readFileSync(new URL('macos/CalcNotes.app.tar.gz.sig', bundle), 'utf8'),
      url: downloads + archive,
    },
  },
}, null, 2) + '\n');

console.log(`Upload everything in ${upload.pathname} to a GitHub release tagged v${version}.`);
