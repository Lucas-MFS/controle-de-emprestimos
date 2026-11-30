import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const server = new URL('dist/server/', root);
await mkdir(server, { recursive: true });
const assets = await Promise.all([
  ['/', 'index.html', 'text/html'],
  ['/style.css', 'style.css', 'text/css'],
  ['/app.js', 'app.js', 'text/javascript'],
].map(async ([path, file, type]) => [
  path,
  [type, await readFile(new URL('public/' + file, root), 'utf8')],
]));
await writeFile(new URL('worker-assets.js', server), 'export const assets = new Map(' + JSON.stringify(assets) + ');\n');
await copyFile(new URL('worker.js', root), new URL('index.js', server));
