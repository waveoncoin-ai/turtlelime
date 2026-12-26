const databaseName = 'turtlelime-bio';
const storeName = 'media';
const mediaKey = 'meet-tully';

async function bioMediaTransaction(mode, request) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open(databaseName, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(storeName);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const result = request(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(result.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

async function prepareFile(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  if (extension !== 'gif' && extension !== 'mp4') {
    throw new Error('Choose a GIF (.gif) or an MP4 (.mp4).');
  }
  const type = extension === 'gif' ? 'image/gif' : 'video/mp4';
  const blob = file.slice(0, file.size, type);
  if (extension === 'gif') {
    const header = new TextDecoder().decode(await blob.slice(0, 6).arrayBuffer());
    if (header !== 'GIF87a' && header !== 'GIF89a') {
      throw new Error('This file is not a valid GIF.');
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const element = document.createElement(extension === 'gif' ? 'img' : 'video');
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => finish(false), 15000);
      function finish(valid) {
        clearTimeout(timeout);
        element.onloadedmetadata = element.onload = element.onerror = null;
        if (valid) resolve();
        else reject(new Error('This browser could not open that file. Try another GIF or MP4.'));
      }
      if (extension === 'gif') {
        element.onload = () => finish(element.naturalWidth > 0);
      } else {
        element.preload = 'metadata';
        element.onloadedmetadata = () => finish(element.videoWidth > 0);
      }
      element.onerror = () => finish(false);
      element.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
  return { blob, name: file.name, id: crypto.randomUUID() };
}

const preview = document.querySelector('[data-bio-preview]');
const input = document.getElementById('bioMediaFile');
const status = document.getElementById('bioMediaStatus');
const fallback = preview.querySelector('img');
const updates = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(databaseName) : null;
let media = fallback, currentUrl, currentId;
let refreshId = 0;

function visible() {
  return !document.hidden && (input || document.documentElement.matches(
    '.is-info:not(.is-project, .is-works, .is-lab, .is-crew)'
  ));
}

function updatePlayback() {
  if (media.tagName !== 'VIDEO') return;
  if (visible()) media.play().catch(() => {});
  else media.pause();
}

function show(record) {
  if (record?.id !== currentId) {
    if (media.tagName === 'VIDEO') media.pause();
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentId = record?.id;
    currentUrl = null;
    media = fallback;
    if (record) {
      currentUrl = URL.createObjectURL(record.blob);
      const isVideo = record.blob.type === 'video/mp4';
      media = document.createElement(isVideo ? 'video' : 'img');
      if (isVideo) {
        media.muted = true;
        media.loop = true;
        media.playsInline = true;
        media.setAttribute('aria-label', fallback.alt);
      } else {
        media.alt = fallback.alt;
      }
      media.addEventListener('error', () => {
        if (currentId === record.id) show();
      }, { once: true });
      media.src = currentUrl;
    }
    preview.replaceChildren(media);
  }
  updatePlayback();
}

async function refresh() {
  const id = ++refreshId;
  if (!visible()) {
    updatePlayback();
    return;
  }
  try {
    const record = await bioMediaTransaction('readonly', store => store.get(mediaKey));
    if (id === refreshId) show(record);
  } catch {
    if (id === refreshId) show();
  }
}

if (input) {
  const drop = input.closest('label');
  const report = (message, error = false) => {
    status.textContent = message;
    status.toggleAttribute('data-error', error);
  };

  async function save(file) {
    if (!file || input.disabled) return;
    input.disabled = true;
    report('Checking ' + file.name + '…');
    try {
      const record = await prepareFile(file);
      try {
        await bioMediaTransaction('readwrite', store => store.put(record, mediaKey));
      } catch {
        throw new Error('The browser could not save that file. Try a smaller file or free up browser storage.');
      }
      refreshId++;
      show(record);
      updates?.postMessage('changed');
      report(file.name + ' was saved in this browser. Open /info to see it on Meet Tully.');
    } catch (error) {
      report(error.message, true);
    } finally {
      input.disabled = false;
      input.value = '';
    }
  }

  input.addEventListener('change', () => save(input.files[0]));
  drop.addEventListener('dragover', (event) => {
    event.preventDefault();
    drop.setAttribute('data-dragging', '');
  });
  drop.addEventListener('dragleave', () => drop.removeAttribute('data-dragging'));
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    drop.removeAttribute('data-dragging');
    save(event.dataTransfer.files[0]);
  });
} else {
  // The site's client-side router marks Meet Tully with a class.
  let onInfo = visible();
  new MutationObserver(() => {
    const next = visible();
    if (next === onInfo) return;
    onInfo = next;
    refresh();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

updates?.addEventListener('message', refresh);
document.addEventListener('visibilitychange', refresh);
window.addEventListener('pageshow', refresh);
refresh();
