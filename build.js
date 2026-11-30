import { copyFile, mkdir, rm } from 'node:fs/promises';

const output = new URL('./dist/', import.meta.url);
const files = [
  'index.html', 'style.css', 'app.js', 'court.js', 'rotation.js',
  'stats.js', 'stats-data.js', 'play-share.js', 'play-viewer.html',
  'viewer.css', 'viewer.js', 'practice.js', 'progress.js', 'ratings.js', 'expanse-logo.png',
];

await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all(files.map(file => copyFile(new URL(file, import.meta.url), new URL(file, output))));
