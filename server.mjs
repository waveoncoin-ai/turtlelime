import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';

const portFlag = process.argv.indexOf('--port');
const port = Number(portFlag > 0 ? process.argv[portFlag + 1] : process.env.PORT || 3217);
const host = process.env.HOST || '127.0.0.1';
const directory = fileURLToPath(new URL('./site/', import.meta.url));
const serve = sirv(directory, { dev: true, extensions: ['html'] });

createServer((request, response) => {
  // The public client reports views. Local previews discard those events.
  if (request.method === 'POST' && request.url === '/api/hit') {
    request.resume();
    response.writeHead(204).end();
    return;
  }
  serve(request, response);
}).listen(port, host, () => {
  console.log(`Turtlelime portfolio running at http://${host}:${port}/`);
});
