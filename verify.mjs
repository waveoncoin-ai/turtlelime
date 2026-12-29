import { build, transform } from 'esbuild';
import { closeSync, mkdirSync, openSync, readFileSync, readSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('./site/', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
function records(path) {
  const source = read(path);
  return JSON.parse(source.slice(source.indexOf('[', source.indexOf('const ')), source.lastIndexOf(']') + 1));
}

const pondSource = name => fileURLToPath(new URL('./pond/' + name, import.meta.url));
const appSource = ['content/projects.js', 'content/lab.js', 'content/crew.js', 'script.js'].map(read).join('\n');

await Promise.all([
  build({ entryPoints: [pondSource('start.js')], bundle: true,
    format: 'esm', minify: true, outfile: join(root, 'pond/start.js') }),
  build({ entryPoints: [pondSource('worker.js')], bundle: true, external: ['./main.js'],
    format: 'esm', minify: true, outfile: join(root, 'pond/worker.js') }),
  build({ entryPoints: [pondSource('main.js')], bundle: true,
    format: 'esm', minify: true, outfile: join(root, 'pond/main.js') }),
  transform(appSource, { minify: true }).then(result => writeFileSync(join(root, 'app.min.js'), result.code)),
  transform(read('styles.css'), { loader: 'css', minify: true })
    .then(result => writeFileSync(join(root, 'styles.min.css'), result.code)),
]);

const projects = records('content/projects.js');
const shots = records('content/lab.js');
const crew = records('content/crew.js');
const template = read('index.html');

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function writePage(path, title, description, image) {
  const pageTitle = escapeHtml(title + ' — Turtlelime');
  let page = template.replace(/<title>.*?<\/title>/, () => '<title>' + pageTitle + '</title>')
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, start) => start + pageTitle);
  if (description) {
    page = page.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g,
      (_, start) => start + escapeHtml(description));
  }
  if (image) {
    page = page.replace(/(<meta property="og:image" content=")[^"]*/, (_, start) => start + '/' + escapeHtml(image));
  }
  writeFileSync(join(root, path + '.html'), page);
}

mkdirSync(join(root, 'work'), { recursive: true });
writePage('works', 'Our Project');
writePage('info', 'Meet Tully', 'Meet Tully, the face of Turtlelime and a mascot inspired by a turtle’s patience and a lime’s fresh energy.');
writePage('contact', 'Say Hello', 'Get in touch with the Turtlelime studio.');
writePage('journal', 'Studio Stories', 'Character studies, visual experiments and ideas from around the Turtlelime studio.');
writePage('crew', 'Our Crew', 'Meet the creative minds leading Turtlelime.');
for (const project of projects) {
  if (!/^[a-z0-9-]+$/.test(project.id)) throw new Error('Invalid project slug');
  writePage('work/' + project.id, project.title, project.description.split('\n\n')[0], project.thumbnail);
}

const files = new Set([
  'index.html', 'works.html', 'info.html', 'contact.html', 'journal.html', 'crew.html', 'robots.txt',
  'styles.css', 'script.js', 'vendor/gsap/gsap.min.js', 'content/projects.js', 'content/lab.js', 'content/crew.js',
  'assets/sounds/click.wav', 'media/tully-bio.gif',
  'pond/spring.webp', 'pond/green-turtle.webp', 'pond/worker.js', 'pond/main.js', 'pond/three-LICENSE.txt',
  'pond/tall.webp', 'pond/tall-small.webp', 'pond/wide.webp', 'pond/wide-small.webp',
  'assets/sounds/water-swish.mp3', 'assets/sounds/water-drop.mp3', 'assets/sounds/water-plop.mp3',
]);
for (const match of read('index.html').matchAll(/(?:href|src)="\/?([^":]+\.[a-z0-9]+)"/gi)) {
  files.add(match[1]);
}
for (const match of read('styles.css').matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
  files.add(match[1]);
}
function addMedia(src, variants) {
  if (!src) return;
  files.add(variants?.web || src);
  if (variants?.sm) files.add(variants.sm);
}
for (const project of projects) {
  files.add('work/' + project.id + '.html');
  const images = project.images.map(image => image.src);
  for (const src of [project.thumbnail, project.thumbnailWide, ...images]) {
    addMedia(src, project.copies?.[src]);
  }
}
for (const shot of shots) addMedia(shot.src, shot);
for (const member of crew) addMedia(member.image);

// Read only box headers, even for the large project films.
function completeMovie(path, size) {
  const file = openSync(path, 'r');
  const header = Buffer.alloc(16);
  const boxes = new Set();
  try {
    let offset = 0;
    while (offset < size) {
      const bytes = readSync(file, header, 0, header.length, offset);
      if (bytes < 8) return false;
      const length = header.readUInt32BE();
      boxes.add(header.toString('ascii', 4, 8));
      if (length === 1 && bytes < 16) return false;
      const span = length === 1 ? Number(header.readBigUInt64BE(8)) : length || size - offset;
      if (span < 8 || span > size - offset) return false;
      offset += span;
    }
    return boxes.has('ftyp') && boxes.has('moov') && boxes.has('mdat');
  } finally {
    closeSync(file);
  }
}

const missing = [...files].filter(name => {
  const path = join(root, name);
  const size = statSync(path, { throwIfNoEntry: false })?.size;
  return !size || (name.endsWith('.mp4') && !completeMovie(path, size));
});
if (missing.length) throw new Error('Missing or incomplete files:\n' + missing.join('\n'));
console.log('Verified', files.size, 'files for', projects.length, 'projects and', shots.length, 'journal entries.');
