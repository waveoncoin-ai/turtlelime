import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';

const portFlag = process.argv.indexOf('--port');
const port = Number(portFlag > 0 ? process.argv[portFlag + 1] : process.env.PORT || 3217);
const host = process.env.HOST || '127.0.0.1';
const directory = fileURLToPath(new URL('./site/', import.meta.url));
const serve = sirv(directory, { dev: true, extensions: ['html'] });

createServer(serve).listen(port, host, () => {
  console.log(`Turtlelime portfolio running at http://${host}:${port}/`);
});
