import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/expanse-logo.png', ['expanse-logo.png', 'image/png']],
  ['/play-viewer.html', ['play-viewer.html', 'text/html']],
  ['/viewer.css', ['viewer.css', 'text/css']],
  ...['app', 'court', 'rotation', 'play-share', 'viewer', 'stats-data', 'stats', 'practice', 'progress', 'ratings'].map(name => [`/${name}.js`, [`${name}.js`, 'text/javascript']]),
]);

const port = Number(process.env.PORT || 4173);
createServer(async (request, response) => {
  const file = files.get(request.url?.split('?')[0]);
  if (!file) {
    response.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1].startsWith('image/') ? file[1] : `${file[1]}; charset=utf-8`, 'Cache-Control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(500).end('File unavailable');
  }
}).listen(port, '127.0.0.1', () => console.log(`Courtline · http://127.0.0.1:${port}`));
