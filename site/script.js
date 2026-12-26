/* ===========================================================================
   Turtlelime — portfolio
   Carried over from the previous design: the typewriter reveal (shared
   primitives below) and the button hover that retypes the label while a dark
   fill wipes in behind the caret.
   =========================================================================== */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
// The home page's film and panels are hidden on a project page and on the
// Works and Laboratory pages (html.is-project / is-works / is-lab, set by
// setupProjectView).
const isPondPage = () => !homeHidden() && !document.documentElement.classList.contains('is-info');
const homeHidden = () => /\bis-(project|works|lab|crew)\b/.test(document.documentElement.className);

/* ---- typewriter primitives -------------------------------------------
   The text is never inserted character by character: it is all in the DOM
   from the start and clipped, so the line's width is reserved (no reflow),
   the full string stays available to assistive tech, and each step is a
   paint rather than a layout. */

// Wraps each element's children in a clip-able span and adds the caret
// marker. The reveal is a percentage of the line's own width, so it stays
// right even if Proto Mono swaps in after the reveal has started.
function prepareTypeLines(elements) {
  return elements.map((el) => {
    let text = el.querySelector(':scope > .type__text');
    if (!text) {
      text = document.createElement('span');
      text.className = 'type__text';
      while (el.firstChild) text.appendChild(el.firstChild);
      el.appendChild(text);
    }
    let marker = el.querySelector(':scope > .type__marker');
    if (!marker) {
      marker = document.createElement('span');
      marker.className = 'type__marker';
      marker.setAttribute('aria-hidden', 'true');
      el.appendChild(marker);
    }
    text.style.clipPath = '';
    gsap.set(marker, { clearProps: 'all' });
    el.classList.add('type');
    el.style.setProperty('--type-reveal', '0%');
    el.style.setProperty('--type-caret', '0px');
    return { el, text, marker, chars: Math.max(text.textContent.trim().length, 1) };
  });
}

// Hands every property back once a reveal is over.
function releaseTypeLines(prepared) {
  prepared.forEach(({ el, text, marker }) => {
    el.style.removeProperty('--type-reveal');
    el.style.removeProperty('--type-caret');
    text.style.clipPath = 'none';
    marker.remove();
  });
}

// Every line types at the same rate (perChar), so only the length differs.
// Stepped, not continuous: discrete one-character jumps read as typing. The
// marker then retracts into the end of the line instead of blinking out.
// onFrame(line, t) lets a caller drive another visual off this exact tween
// (t = revealed fraction, 0–1).
function addTypeTweens(tl, prepared, { stagger = 0.075, at = 0, onFrame, marker = true, perChar = 0.028 } = {}) {
  prepared.forEach((line, i) => {
    const progress = { v: 0 };
    const duration = line.chars * perChar;
    const start = at + i * stagger;

    if (marker) tl.set(line.marker, { opacity: 1 }, start);
    tl.to(progress, {
      v: 1,
      duration,
      ease: `steps(${line.chars})`,
      onUpdate: () => {
        const t = progress.v;
        line.el.style.setProperty('--type-reveal', t * 100 + '%');
        if (marker) line.el.style.setProperty('--type-caret', t * line.text.offsetWidth + 'px');
        if (onFrame) onFrame(line, t);
      },
    }, start);
    if (marker) {
      tl.to(line.marker, { scaleX: 0, transformOrigin: 'right center', duration: 0.28, ease: 'power3.inOut' }, start + duration)
        .to(line.marker, { opacity: 0, duration: 0.18, ease: 'power2.out' }, start + duration + 0.1);
    }
  });
  return tl;
}

/* ---- page load reveal --------------------------------------------------- */

function setupTypewriter() {
  const root = document.documentElement;
  const done = () => root.classList.remove('type-armed');

  if (!window.gsap || prefersReducedMotion) return done();

  // Lines must be measured in the face they render in. Start at once when
  // Proto Mono is already there, otherwise wait for just that face (capped).
  const FACE = '500 12px "Proto Mono"';
  const fonts = document.fonts;
  if (!fonts || !fonts.check || fonts.check(FACE)) return runTypewriter(done);
  Promise.race([fonts.load(FACE), new Promise((r) => setTimeout(r, 400))]).then(() => runTypewriter(done));
}

function runTypewriter(done) {
  // Reading order: header, centre column, footer. (Not the project rows —
  // those arrive with their cards.)
  const lines = [
    ...document.querySelectorAll('.menu-btn__label, .ident > *'),
    ...document.querySelectorAll('.info .info__label, .info li, .info .info__value'),
    ...document.querySelectorAll('.footer'),
  ];
  if (!lines.length) return done();

  const prepared = prepareTypeLines(lines);
  done(); // everything is clipped to zero width now, so nothing shows yet

  const tl = gsap.timeline({ onComplete: () => releaseTypeLines(prepared) });
  addTypeTweens(tl, prepared, { stagger: 0.075 });
  // The project rows don't type: they arrive with their cards (see
  // playProjectsEntrance).
}

/* ---- button hover: retype + dark fill wipe ------------------------------
   The fill (the button's ::before) wipes in trailing the retyping label:
   --pill-wipe is its right inset, shrinking from the full width to 0 as the
   caret advances across the label. */

function setupHoverRetypeButtons(buttons) {
  if (!window.gsap || prefersReducedMotion || !canHover) return;
  const busy = new WeakSet();

  buttons.forEach((button) => {
    // Icon-only buttons (MENU) have nothing to retype; their dark fill
    // simply fades in from the stylesheet.
    const label = button.querySelector('.menu-btn__label');
    if (!label) return;
    button.addEventListener('pointerenter', () => {
      // Ignored rather than restarted, so two tweens never fight over one line.
      if (busy.has(button) || document.documentElement.classList.contains('type-armed')) return;
      busy.add(button);
      const prepared = prepareTypeLines([label]);
      const box = button.getBoundingClientRect().width;
      const tl = gsap.timeline({
        onComplete: () => {
          releaseTypeLines(prepared);
          button.style.removeProperty('--pill-wipe');
          button.classList.remove('is-wiping');
          busy.delete(button);
        },
      });
      button.classList.add('is-wiping');
      button.style.setProperty('--pill-wipe', box + 'px');
      addTypeTweens(tl, prepared, {
        marker: false, // the wipe itself is the "typing" cue
        onFrame: (line, t) => {
          button.style.setProperty('--pill-wipe', Math.max(box * (1 - t), 0) + 'px');
        },
      });
    });
  });
}

/* ---- clock: [India][HH:MM:SS] ---------------------------------------- */

function updateClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const now = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  el.textContent = `[${now}]`;
}

/* ---- projects ------------------------------------------------------------
   One row per project from content/projects.js (generated by the local
   admin). Hover turns the row's text black (CSS); a click opens the
   project's image under its row and closes any other. */

// A gallery item that's a video (mp4 / webm) rather than a photo.
const isVideo = (src) => /\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(String(src || ''));

// ---- Thumbnails (homepage cards, Works cards) can be photos or videos.
// A video thumbnail plays silently on a loop while it's on screen; with
// reduced motion it holds its first frame.
const thumbSeen = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => entries.forEach((en) => {
    const v = en.target;
    if (!v.isConnected) { thumbSeen.unobserve(v); return; }
    // Some of it actually showing — a folded-away card still counts as
    // "intersecting", at zero area — and not in a closed homepage card
    // (setupProjects pauses and plays those as they close and open).
    if (en.isIntersecting && en.intersectionRatio > 0 && !prefersReducedMotion &&
        !v.closest('.projects__item:not(.is-open)')) {
      const pr = v.play(); if (pr) pr.catch(() => {});
    } else v.pause();
  }), { threshold: [0, 0.02] })
  : null;
// An empty <img> or <video> for a thumbnail at src (setThumb fills it).
function makeThumb(src) {
  if (!isVideo(src)) {
    const img = document.createElement('img');
    img.decoding = 'async';
    return img;
  }
  const v = document.createElement('video');
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  v.preload = 'auto';
  v.disablePictureInPicture = true;
  return v;
}
// Starts a thumbnail loading; it gets .is-loaded (and done() is called)
// once there's something to show. done() is also called if it fails.
function setThumb(el, src, alt, done, focus) {
  el.style.objectPosition = focus || ''; // the focal point, else the centre
  el.dataset.src = src; // what it shows (a video's src can carry a '#t')
  el.classList.remove('is-loaded');
  const ok = () => { el.classList.add('is-loaded'); if (done) done(); };
  const fail = () => { if (done) done(); };
  if (el.tagName === 'VIDEO') {
    if (alt) el.setAttribute('aria-label', alt);
    el.addEventListener('loadeddata', ok, { once: true });
    el.addEventListener('error', fail, { once: true });
    el.src = prefersReducedMotion ? `${src}#t=0.001` : src; // '#t' shows the first frame
    if (thumbSeen) thumbSeen.observe(el);
    return;
  }
  el.alt = alt || '';
  el.addEventListener('load', ok, { once: true });
  el.addEventListener('error', fail, { once: true });
  el.src = src;
  if (el.complete && el.naturalWidth) ok();
}

// Resolves once a picture can be shown in full: an image loaded and decoded,
// a video's first frame in (each marked .is-loaded when it is) — or after a
// few seconds at most, so a slow or broken file never holds things up.
function pictureReady(el) {
  return new Promise((resolve) => {
    let done = false;
    let watch = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (watch) watch.disconnect();
      if (el.tagName === 'IMG' && el.decode) el.decode().catch(() => {}).then(() => resolve());
      else resolve();
    };
    const timer = setTimeout(finish, 4000);
    if (el.classList.contains('is-loaded')) { finish(); return; }
    watch = new MutationObserver(() => { if (el.classList.contains('is-loaded')) finish(); });
    watch.observe(el, { attributes: true, attributeFilter: ['class'] });
  });
}

// Plays a picture's settle only once the picture is ready, so the effect
// never runs on an empty frame (which then pops in half-way). It starts no
// earlier than `at` seconds after `from` (a performance.now() time), keeping
// the one-after-another rhythm; `play(t)` adds its tweens to a fresh
// timeline. `still()` says whether it's still wanted when the picture
// arrives (the visitor may have moved on).
function settleWhenReady(pic, from, at, play, still) {
  (pic ? pictureReady(pic) : Promise.resolve()).then(() => { // no picture: nothing to wait for
    if (still && !still()) return;
    const wait = Math.max(0, at - (performance.now() - from) / 1000);
    play(gsap.timeline({ delay: wait }));
  });
}

function normalizeProjects(raw) {
  // Lighter copies of each file (tools/media.mjs, listed in content/projects.js
  // under "copies"): the small one on phones, the larger on desktop, else the
  // original.
  const phoneScreen = window.matchMedia('(max-width: 820px)').matches;
  return (Array.isArray(raw) ? raw : [])
    .filter((p) => p && p.title)
    .map((p, i) => {
      const copies = (p.copies && typeof p.copies === 'object') ? p.copies : {};
      const light = (src) => {
        const c = src && copies[src];
        return (c && ((phoneScreen && c.sm) || c.web)) || src;
      };
      const first = (p.images || []).find((img) => img && img.src && !isVideo(img.src)); // thumbnails are photos
      const fields = (p.fields || []).map(String).filter(Boolean);
      const images = (p.images || [])
        .filter((img) => img && img.src)
        .map((img) => ({
          src: String(img.src),
          alt: String(img.alt || p.title),
          clickToPlay: img.clickToPlay === true,
          poster: Number.isFinite(img.poster) && img.poster >= 0 ? img.poster : null, // its still, in seconds (admin)
        }));
      if (!images.length && p.cover) images.push({ src: String(p.cover), alt: String(p.title) });
      // The homepage thumbnail (set in the admin), else the first photo.
      const thumb = p.thumbnail || (first ? first.src : p.cover) || '';
      const thumbAlt = (images.find((img) => img.src === thumb) || {}).alt;
      // The Works page's 16:9 cards use their own thumbnail when one is set.
      const wide = p.thumbnailWide ? String(p.thumbnailWide) : '';
      const wideAlt = (images.find((img) => img.src === wide) || {}).alt;
      // Focal points (set in the admin) → object-position, so the crop keeps
      // them in view. The 16:9 one applies to whatever the 16:9 cards show;
      // with neither set there, a 16:9 crop of the 1:1 thumbnail uses its point.
      const pos = (f) => (f && Number.isFinite(+f.x) && Number.isFinite(+f.y) ? `${+f.x}% ${+f.y}%` : '');
      const focus = pos(p.thumbnailFocus);
      const focusWide = pos(p.thumbnailWideFocus) || (wide ? '' : focus);
      return {
        id: String(p.id || `project-${i + 1}`),
        title: String(p.title),
        field: fields[0] || '',
        fields,
        year: p.year ? String(p.year) : '',
        description: p.description ? String(p.description) : '',
        credits: (Array.isArray(p.credits) ? p.credits : [])
          .filter((c) => c && (c.role || (c.names && c.names.length)))
          .map((c) => ({
            role: String(c.role || ''),
            names: (Array.isArray(c.names) ? c.names : [])
              .map((n) => (typeof n === 'string' ? { name: n, url: '' } : { name: String((n && n.name) || ''), url: /^https?:\/\//i.test((n && n.url) || '') ? String(n.url) : '' }))
              .filter((n) => n.name),
          })),
        featured: 'featured' in p ? Boolean(p.featured) : true, // on the homepage list
        image: light(thumb),
        alt: thumbAlt || String(p.title),
        imageWide: light(wide),
        altWide: wideAlt || thumbAlt || String(p.title),
        focus,
        focusWide,
        images: images.map((img) => ({ ...img, src: light(img.src) })), // the project page's gallery
      };
    });
}

function renderProjects(list, projects) {
  const frag = document.createDocumentFragment();
  projects.forEach((p, i) => {
    const item = document.createElement('li');
    item.className = 'projects__item';
    item.dataset.index = String(i);
    item.dataset.id = p.id;

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'projects__row';
    row.setAttribute('aria-expanded', 'false');
    row.setAttribute('aria-controls', `project-media-${i}`);
    // Name on the left, category on the right (no year here: it's on the
    // Works page and the project page).
    [p.title, p.field].forEach((text) => {
      const span = document.createElement('span');
      span.textContent = text;
      row.appendChild(span);
    });

    const media = document.createElement('div');
    media.className = 'projects__media';
    media.id = `project-media-${i}`;
    media.hidden = true;
    const inner = document.createElement('div');
    inner.className = 'projects__media-inner';
    const cover = document.createElement('div');
    cover.className = 'projects__cover';
    cover.appendChild(makeThumb(p.image)); // filled when the card first opens
    inner.appendChild(cover);
    media.appendChild(inner);

    item.append(row, media);
    frag.appendChild(item);
  });
  list.replaceChildren(frag);
}

/* Feeds the panel's width formula in styles.css (.projects): the total
   height of the rows (plus the gaps between them) and the narrowest the
   panel may get before the row texts would collide. Re-measured once the
   web font has loaded, since both depend on it. */
function measureProjectsPanel(panel, list) {
  const rows = [...list.querySelectorAll('.projects__row')];
  if (!panel || !rows.length) return;
  if (!rows[0].offsetHeight) return; // hidden (a project page is showing): keep the last values
  const listGap = parseFloat(getComputedStyle(list).rowGap) || 0;
  const rowsHeight = rows.reduce((sum, row) => sum + row.offsetHeight, 0) + listGap * (rows.length - 1);

  const rs = getComputedStyle(rows[0]);
  const rowChrome = parseFloat(rs.paddingLeft) + parseFloat(rs.paddingRight);
  const textGap = parseFloat(rs.columnGap) || 0;
  const minRow = Math.max(...rows.map((row) => {
    const spans = [...row.children];
    const text = spans.reduce((sum, s) => sum + s.getBoundingClientRect().width, 0);
    return text + textGap * (spans.length - 1) + rowChrome;
  }));
  const ps = getComputedStyle(panel);
  const panelChrome = parseFloat(ps.paddingLeft) + parseFloat(ps.paddingRight)
    + parseFloat(ps.borderLeftWidth) + parseFloat(ps.borderRightWidth);

  panel.style.setProperty('--projects-rows', `${Math.ceil(rowsHeight)}px`);
  panel.style.setProperty('--projects-min', `${Math.ceil(minRow + panelChrome)}px`);
}

function setupProjects(list, projects) {
  const panel = list.closest('.projects');
  let openItem = null;
  let lastItem = null;     // the card a visitor last closed, where scrolling carries on from
  let parkedItem = null;   // the card folded away while the menu is open
  let onUserOpen = null;   // called when a visitor opens a card (click or scroll)

  measureProjectsPanel(panel, list);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => measureProjectsPanel(panel, list));
  }

  function close(item) {
    const row = item.querySelector('.projects__row');
    const media = item.querySelector('.projects__media');
    item.classList.remove('is-open');
    row.setAttribute('aria-expanded', 'false');
    const video = media.querySelector('video');
    if (video) video.pause();
    // hidden only once collapsed, so the close animates.
    const hide = () => { if (!item.classList.contains('is-open')) media.hidden = true; };
    if (prefersReducedMotion) hide(); else setTimeout(hide, 600);
  }

  function open(item) {
    const p = projects[Number(item.dataset.index)];
    const row = item.querySelector('.projects__row');
    const media = item.querySelector('.projects__media');
    const thumb = media.querySelector('img, video');
    if (thumb && !thumb.dataset.src && p.image) setThumb(thumb, p.image, p.alt, null, p.focus);
    media.hidden = false;
    void media.offsetHeight; // commit the collapsed state so the open transitions
    item.classList.add('is-open');
    row.setAttribute('aria-expanded', 'true');
    openItem = item;
    if (thumb && thumb.tagName === 'VIDEO' && !prefersReducedMotion) {
      const pr = thumb.play(); if (pr) pr.catch(() => {});
    }
    // Keep the opened image in view when the panel has to scroll.
    if (panel.scrollHeight > panel.clientHeight) {
      setTimeout(() => item.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' }), 560);
    }
  }

  list.addEventListener('click', (e) => {
    const row = e.target.closest('.projects__row');
    if (!row) return;
    const item = row.closest('.projects__item');
    // A click on the open card folds it away; its row turns grey again.
    if (openItem === item) {
      close(item);
      openItem = null;
      lastItem = item;
      return;
    }
    if (openItem) close(openItem);
    open(item);
    userOpened();
  });

  playProjectsEntrance(list);

  // The thumbnails load when a card first opens; fetch the photos ahead,
  // once the page has settled, so a card never unfolds onto an empty frame
  // with its picture popping in after. (Videos still load on opening.)
  const warmThumbs = () => setTimeout(() => {
    list.querySelectorAll('.projects__item').forEach((item) => {
      const p = projects[Number(item.dataset.index)];
      const thumb = item.querySelector('.projects__media img');
      if (p && thumb && !thumb.dataset.src && p.image) setThumb(thumb, p.image, p.alt, null, p.focus);
    });
  }, 1200);
  if (document.readyState === 'complete') warmThumbs(); else window.addEventListener('load', warmThumbs, { once: true });

  const phoneLayout = window.matchMedia('(max-width: 820px)');
  setupWheelStepping(list, (dir) => {
    const items = [...list.querySelectorAll('.projects__item')];
    if (!items.length) return;
    const n = items.length;
    const current = items.indexOf(openItem || lastItem);
    // Loops: past the last card comes the first, before the first the last.
    // Nothing open: scrolling carries on from the card last closed, else
    // down opens the first card and up the last. Phones: with every card
    // closed, a swipe up always starts again from the first card.
    const fresh = !openItem && dir > 0 && phoneLayout.matches;
    const next = current < 0 || fresh ? (dir > 0 ? 0 : n - 1) : (current + dir + n) % n;
    if (next === current && openItem) return; // a single project has nowhere to go
    if (openItem) close(openItem);
    open(items[next]);
    userOpened();
  });

  // A tap outside the mobile project list folds the open card back up.
  document.addEventListener('click', (event) => {
    if (!phoneLayout.matches || !openItem || homeHidden() || document.documentElement.classList.contains('is-info')) return;
    if (!(event.target instanceof Element) || event.target.closest('.projects, .menu-panel, a, button')) return;
    if (document.getElementById('menuToggle')?.getAttribute('aria-expanded') === 'true') return;
    close(openItem);
    lastItem = openItem;
    openItem = null;
  });

  function userOpened() {
    parkedItem = null;
    if (onUserOpen) onUserOpen();
  }

  return {
    // Fold the open card's image away (the menu is opening), remembering it.
    collapse() {
      if (!openItem) return;
      parkedItem = openItem;
      close(openItem);
      openItem = null;
    },
    // Unfold it again (the menu closed) unless another card was opened since.
    restore() {
      if (parkedItem && !openItem) open(parkedItem);
      parkedItem = null;
    },
    set onUserOpen(fn) { onUserOpen = fn; },
  };
}

/* ---- projects entrance -----------------------------------------------------
   On load the cards float up into the panel one at a time, starting with
   the bottom row, and the panel grows upward to make room for each one —
   so the first row arrives last at the top. Each
   card opens up its own height (pushing the panel up) while its contents
   rise in from below. */

const PROJECTS_ENTRANCE = {
  start: 0.15,    // s after load
  fade: 0.7,      // s for the panel itself to fade / rise in
  stagger: 0.16,  // s between cards
  grow: 1.1,      // s for a card to open up its height
  childStagger: 0.08, // s between a card's row and its image
  rise: 24,       // px the contents travel up
  ease: 'expo.out', // fast start, firm settle — no slow ease-in
};

// When card k (0 = the first to arrive, the bottom row) starts to arrive.
function projectsEntranceAt(k) {
  return PROJECTS_ENTRANCE.start + 0.1 + k * PROJECTS_ENTRANCE.stagger;
}

function playProjectsEntrance(list) {
  if (!window.gsap || prefersReducedMotion) return;
  const panel = list.closest('.projects');
  const items = [...list.children];
  if (!items.length) return;
  const contents = items.flatMap((item) => [...item.children]);
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0;

  gsap.set(panel, { autoAlpha: 0, y: 16 });
  // Collapsed: no height, and a negative margin cancels the list's gap so
  // an empty slot takes no room at all.
  items.forEach((item, i) => gsap.set(item, { height: 0, overflow: 'hidden', marginTop: i ? -gap : 0 }));
  gsap.set(contents, { y: PROJECTS_ENTRANCE.rise, autoAlpha: 0 });

  const tl = gsap.timeline({
    delay: PROJECTS_ENTRANCE.start,
    onComplete: () => gsap.set([panel, ...items, ...contents], { clearProps: 'transform,opacity,visibility,height,overflow,marginTop' }),
  });
  tl.to(panel, { autoAlpha: 1, y: 0, duration: PROJECTS_ENTRANCE.fade, ease: PROJECTS_ENTRANCE.ease }, 0);
  // Bottom row first: the panel is anchored at the bottom, so each new card
  // pushes it up.
  [...items].reverse().forEach((item, k) => {
    const at = projectsEntranceAt(k) - PROJECTS_ENTRANCE.start;
    tl.to(item, { height: 'auto', marginTop: 0, duration: PROJECTS_ENTRANCE.grow, ease: PROJECTS_ENTRANCE.ease }, at);
    tl.to(item.children, {
      y: 0, autoAlpha: 1, duration: PROJECTS_ENTRANCE.grow * 0.8, ease: PROJECTS_ENTRANCE.ease, stagger: PROJECTS_ENTRANCE.childStagger,
    }, at + PROJECTS_ENTRANCE.childStagger);
  });
}

/* ---- scroll → next / previous card ---------------------------------------
   Each scroll gesture moves the open card by one: down opens the next card,
   up the previous one, looping round at either end. A trackpad or Magic Mouse sends a long train of wheel
   events for one swipe (including the inertia tail), so the first event over
   the threshold steps once and the rest of that gesture is swallowed. The
   gesture counts as over after a short pause, or when the wheel speeds up
   again (a fresh swipe started during the previous one's inertia).
   On phones a swipe up or down steps the same way (the homepage there
   doesn't scroll). Short, wide windows keep scrolling normally. */

const WHEEL = {
  threshold: 30, // px of accumulated delta before a step
  quietMs: 180,  // pause that ends a gesture
  minGapMs: 350, // never step faster than this
};

function setupWheelStepping(list, step) {
  const stacked = window.matchMedia('(max-width: 820px), (max-height: 600px)');
  let acc = 0;
  let locked = false;
  let lastStep = 0;
  let lastMag = 0;
  let quietTimer = 0;

  window.addEventListener('wheel', (e) => {
    if (stacked.matches || e.ctrlKey) return; // ctrl+wheel is pinch-zoom
    if (homeHidden() || document.documentElement.classList.contains('is-info')) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
    if (Math.abs(dy) < Math.abs(e.deltaX)) return; // horizontal swipe
    e.preventDefault();

    const now = performance.now();
    const mag = Math.abs(dy);
    // A clear speed-up after the inertia has been decaying = a new swipe.
    if (locked && now - lastStep > WHEEL.minGapMs && mag > lastMag * 1.6 && mag > 8) locked = false;
    lastMag = mag;

    clearTimeout(quietTimer);
    quietTimer = setTimeout(() => { locked = false; acc = 0; }, WHEEL.quietMs);

    if (locked) return;
    if (Math.sign(dy) !== Math.sign(acc)) acc = 0;
    acc += dy;
    if (Math.abs(acc) < WHEEL.threshold || now - lastStep < WHEEL.minGapMs) return;
    step(acc > 0 ? 1 : -1);
    acc = 0;
    locked = true;
    lastStep = now;
  }, { passive: false });

  // Phones: the homepage doesn't scroll, so a swipe does what the wheel
  // does on desktop — one card per swipe: up opens the next card, down the
  // previous. It steps as soon as the finger has travelled far enough, not
  // on lifting it.
  const phone = window.matchMedia('(max-width: 820px)');
  let touch = null; // { x, y, done } for the finger down now
  window.addEventListener('touchstart', (e) => {
    touch = null;
    if (!phone.matches || homeHidden() || document.documentElement.classList.contains('is-info') || e.touches.length !== 1) return;
    if (insideScroller(e.target)) return; // e.g. the menu's text: it scrolls itself
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, done: false };
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (!touch) return;
    const t = e.touches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    if (Math.abs(dy) < Math.abs(dx)) return; // sideways
    if (e.cancelable) e.preventDefault(); // no pull-to-refresh or bounce
    if (touch.done || Math.abs(dy) < TOUCH_SWIPE.threshold) return;
    touch.done = true;
    step(dy < 0 ? 1 : -1);
  }, { passive: false });
  const lift = () => { touch = null; };
  window.addEventListener('touchend', lift, { passive: true });
  window.addEventListener('touchcancel', lift, { passive: true });
}

// Whether el sits in something that scrolls on its own (and has more to show).
function insideScroller(el) {
  for (let n = el instanceof Element ? el : null; n && n !== document.body; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true;
  }
  return false;
}

const TOUCH_SWIPE = {
  threshold: 40, // px a finger travels up or down before the card changes
};

/* ---- pointer label over an open image ------------------------------------ */

// The frosted tag that follows the pointer (Figma 116:38): "Explore" over an
// open project's thumbnail, "All Works" on a project page. update(e, text) shows
// it with that text at the pointer, or hides it when text is empty.
function createCursorTag() {
  const label = document.getElementById('cursorLabel');
  if (!label || !canHover) return { update() {}, hide() {}, get text() { return null; } };

  // Offsets from the pointer tip, as drawn in Figma: the label sits just
  // right of the arrow, vertically centred on it.
  const OFFSET_X = 21;
  const OFFSET_Y = -11;
  const move = window.gsap && !prefersReducedMotion
    ? { x: gsap.quickTo(label, 'x', { duration: 0.35, ease: 'power3.out' }),
        y: gsap.quickTo(label, 'y', { duration: 0.35, ease: 'power3.out' }) }
    : null;
  let shown = null; // the text showing, or null

  function place(e, jump) {
    const x = e.clientX + OFFSET_X;
    const y = e.clientY + OFFSET_Y;
    if (!move || jump) {
      if (window.gsap) gsap.set(label, { x, y }); else label.style.transform = `translate(${x}px, ${y}px)`;
      if (move) { move.x(x, x); move.y(y, y); }
    } else {
      move.x(x);
      move.y(y);
    }
  }

  return {
    update(e, text) {
      if (!text) { if (shown) this.hide(); return; }
      if (text !== shown) label.textContent = text;
      place(e, !shown); // jump straight to the pointer when it first appears
      if (!shown) label.classList.add('is-visible');
      shown = text;
    },
    hide() {
      label.classList.remove('is-visible');
      shown = null;
    },
    get text() { return shown; },
  };
}

function setupCursorLabel(list) {
  list.addEventListener('pointermove', (e) => {
    const img = e.target.closest('.projects__item.is-open .projects__media :is(img, video)');
    cursorTag.update(e, img ? 'Explore' : null);
  });
  list.addEventListener('pointerleave', () => cursorTag.hide());
}

/* ---- background video ---- */

// On load the film eases in: it fades up from the page colour while settling
// back from a slight zoom, alongside the rest of the page's entrance.
const BACKDROP_IN = { delay: 0.05, duration: 1.8, zoom: 1.06, ease: 'expo.out' };

function setupBackdropVideo() {
  const root = document.documentElement;
  const video = document.getElementById('bgVideo');
  const reveal = () => root.classList.remove('bg-pending');
  if (!video || !video.dataset.src) { reveal(); return null; }
  video.poster = video.dataset.poster;
  if (prefersReducedMotion) { reveal(); return video; } // poster only: nothing downloads
  video.muted = true;
  video.preload = 'auto';
  video.src = video.dataset.src;
  video.play().catch(() => {});

  if (window.gsap && root.classList.contains('bg-pending')) {
    gsap.set(video, { autoAlpha: 0, scale: BACKDROP_IN.zoom });
    reveal();
    gsap.to(video, {
      autoAlpha: 1,
      scale: 1,
      duration: BACKDROP_IN.duration,
      delay: BACKDROP_IN.delay,
      ease: BACKDROP_IN.ease,
      clearProps: 'opacity,visibility,transform',
    });
  } else {
    reveal();
  }
  return video;
}

/* ---- hover sound -----------------------------------------------------------
   A short click whenever the pointer moves onto a button: MENU and every
   project row except the card that is already open. Played through Web
   Audio, so rapid hovers across the rows overlap cleanly instead of cutting
   each other off.

   click.wav is the supplied "immersive control" button click with its
   15 ms of leading silence cut off (25 ms long in all), so the sound starts
   on the very first sample, and normalised to −1 dBFS. It
   is a WAV rather than an MP3 on purpose: MP3 decoders add their own
   padding at the start, which would bring part of that delay back.

   Browsers only allow sound after the visitor has interacted with the page
   (a click, tap or key press) — hovering alone does not count. Until then
   hovers are silent; the first interaction unlocks the sound for good. */

const HOVER_SOUND = {
  src: 'assets/sounds/click.wav',
  selector: '.menu-btn, .menu-panel__item, .projects__row, .about__contact, .work-card, .crew-card', // .menu-btn covers MENU and SOUND (the name in the header is silent)
  storageKey: 'turtlelime:sound-muted', // the visitor's on / off choice
  volume: 0.18, // 0–1; the WAV itself is normalised to −1 dBFS
  pitch: 7,     // semitones above the original (0 = as recorded, 12 = an octave up)
  minGapMs: 25, // don't stack clicks closer than this (a fast sweep still clicks per row)
};

/* ---- video sound ---------------------------------------------------------
   Gallery videos play silently. Only a video clicked open large (the
   mediaViewer) plays with its sound, faded in, and fades out as it closes.
   (A video without a soundtrack just stays quiet.) The click that opens it
   is what lets the browser play sound. The sound button's "off"
   (setupInterfaceSound) silences it too, and nothing plays while the tab is in
   the background. */

const VIDEO_SOUND = {
  fade: 0.4, // s to fade a video's sound in or out
};

function createVideoSound() {
  const claims = new Map(); // who wants which video heard: 'viewer'
  let heard = null;         // the video playing with its sound
  let muted = false;
  try { muted = localStorage.getItem(HOVER_SOUND.storageKey) === 'true'; } catch {}
  let allowed = !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
  const fades = !!window.gsap && !prefersReducedMotion;

  function wanted() {
    return claims.get('viewer') || null;
  }
  function silence(v) {
    if (window.gsap) gsap.killTweensOf(v, 'volume');
    if (v.muted) return;
    if (!fades) { v.muted = true; return; }
    gsap.to(v, { volume: 0, duration: VIDEO_SOUND.fade, ease: 'power1.out', onComplete: () => { v.muted = true; v.volume = 1; } });
  }
  function voice(v) {
    if (window.gsap) gsap.killTweensOf(v, 'volume');
    const playing = !v.paused;
    if (v.muted) { v.volume = fades ? 0 : 1; v.muted = false; }
    // A browser that still won't allow the sound pauses the video instead:
    // back to playing silently.
    if (playing && v.paused) {
      v.muted = true;
      v.volume = 1;
      const pr = v.play(); if (pr) pr.catch(() => {});
      return;
    }
    if (fades) gsap.to(v, { volume: 1, duration: VIDEO_SOUND.fade, ease: 'power1.in' });
    else v.volume = 1;
  }
  function apply() {
    const next = allowed && !muted && !document.hidden ? wanted() : null;
    if (heard && heard !== next) silence(heard);
    heard = next;
    if (next) voice(next);
  }

  // The first click, tap or key press lets the sound start (applied inside
  // that gesture, which Safari needs).
  const unlock = () => {
    if (allowed) return;
    allowed = true;
    apply();
  };
  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'].forEach((type) =>
    window.addEventListener(type, unlock, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', apply);

  return {
    // owner wants video v heard (or nothing, with null).
    claim(owner, v) {
      v = v || null;
      if ((claims.get(owner) || null) === v) return;
      claims.set(owner, v);
      apply();
    },
    // The sound button turned off (true) or on (false).
    setMuted(next) {
      muted = !!next;
      apply();
    },
  };
}

/* ---- pond sound ---------------------------------------------------------
   Both renderers send one event per ripple gesture over open water. Share
   the interface AudioContext so one gesture unlocks all the site's sounds. */
function setupPondSound(ctx, isMuted) {
  const pond = document.getElementById('pond');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  const clips = {};
  let loading = false, wake = null, previous = null, lastTap = -Infinity, variation = 0;

  async function load(name) {
    try {
      const response = await fetch('assets/sounds/water-' + name + '.wav');
      if (!response.ok) throw new Error(response.statusText);
      const data = await response.arrayBuffer();
      clips[name] = await new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject));
    } catch (err) {
      console.warn('[sound] could not load water ' + name, err);
    }
  }

  function voice(buffer, pan, volume, loop) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const level = ctx.createGain();
    level.gain.value = volume;
    const stereo = ctx.createStereoPanner?.();
    if (stereo) {
      stereo.pan.value = pan;
      level.connect(stereo);
    }
    (stereo || level).connect(ctx.destination);
    const filter = loop ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = 'lowpass';
      filter.Q.value = -3;
      source.connect(filter);
    }
    (filter || source).connect(level);
    const sound = { source, level, stereo, filter };
    active.add(sound);
    source.onended = () => {
      if (wake === sound) wake = null;
      active.delete(sound);
      for (const node of [source, filter, level, stereo]) node?.disconnect();
    };
    return sound;
  }

  function stop() {
    previous = wake = null;
    lastTap = -Infinity;
    const now = ctx.currentTime;
    for (const { source, level } of active) {
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(0, now, .004);
      source.stop(now + .02);
    }
    active.clear();
  }

  function sync() {
    if (isMuted() || document.hidden || !isPondPage() || motion.matches) {
      stop();
    } else if (!loading) {
      loading = true;
      ['swish', 'drop', 'plop'].forEach(load);
    }
  }

  function splash(pan, t) {
    if (t - lastTap < 85) return;
    const buffer = (variation % 2 ? clips.plop : clips.drop) || clips.drop || clips.plop;
    if (!buffer) return;
    variation++;
    lastTap = t;
    const { source } = voice(buffer, pan, buffer === clips.plop ? .32 : .42, false);
    source.playbackRate.value = .94 + Math.random() * .12;
    source.start();
  }

  // Keep a single continuous swish during a stroke. Rescheduling its fade
  // and end on the audio clock also works when the render thread is busy.
  function swish(pan, speed) {
    if (!clips.swish) return;
    const now = ctx.currentTime;
    if (!wake || now >= wake.end) {
      wake = voice(clips.swish, pan, 0, true);
      wake.source.start(now, Math.random() * clips.swish.duration);
    }
    const { source, level, stereo, filter } = wake;
    stereo?.pan.setTargetAtTime(pan, now, .025);
    filter.frequency.setTargetAtTime(2700 + speed * 7800, now, .035);
    source.playbackRate.setTargetAtTime(.84 + speed * .32, now, .05);
    level.gain.cancelScheduledValues(now);
    level.gain.setTargetAtTime(.125 + speed * .39, now, .018);
    level.gain.setTargetAtTime(0, now + .105, .06);
    wake.end = now + .55;
    source.stop(wake.end);
  }

  pond.addEventListener('pond-ripple', ({ detail: e }) => {
    if (isMuted() || !isPondPage()) return;
    const x = e.clientX, y = e.clientY, t = e.timeStamp;
    const pan = .68 * (2 * x / innerWidth - 1);
    const dt = previous ? t - previous.t : 0;
    const speed = dt > 0 && dt < 210
      ? Math.min(1, Math.sqrt(Math.hypot(x - previous.x, y - previous.y) * 500 / (dt * Math.min(innerWidth, innerHeight))))
      : .2;
    previous = { x, y, t };
    if (e.type === 'pointerdown') {
      if (ctx.state === 'running') splash(pan, t);
      else ctx.resume().then(() => {
        // A touch browser may only unlock on finger-up. Never replay old taps.
        if (!isMuted() && !document.hidden && isPondPage() && !motion.matches && performance.now() - t < 300) splash(pan, t);
      }).catch(() => {});
    } else if (ctx.state === 'running') {
      swish(pan, speed);
    }
  });
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  window.addEventListener('blur', stop);
  window.addEventListener('pagehide', stop);
  sync();
  return sync;
}

function setupInterfaceSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  let buffer = null;
  let lastPlay = 0;
  let muted = false;
  try { muted = localStorage.getItem(HOVER_SOUND.storageKey) === 'true'; } catch {}

  // Made and loaded straight away. If the browser already allows sound for
  // this page (e.g. Chrome after earlier clicks on the site in this tab) it
  // starts "running" and the very first hover clicks. Otherwise it starts
  // suspended (Chrome logs a warning about that) until the first gesture.
  const ctx = new AudioCtx({ latencyHint: 'interactive' });
  const syncPond = setupPondSound(ctx, () => muted);
  const gain = ctx.createGain();
  gain.gain.value = HOVER_SOUND.volume;
  gain.connect(ctx.destination);
  fetch(HOVER_SOUND.src)
    .then((r) => r.arrayBuffer())
    .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)))
    .then((decoded) => { buffer = decoded; })
    .catch((err) => console.warn('[sound] could not load hover click', err));

  // ---- the sound on / off button ----
  // It shows "on" (the speaker with waves) only while sounds will actually
  // be heard: not muted AND the browser has let the audio start. So a
  // first-time visitor sees "off" (the cross), and one click on it (that
  // click is the unlock) turns it on.
  const toggle = document.getElementById('soundToggle');

  function render() {
    if (!toggle) return;
    toggle.hidden = !canHover && !isPondPage();
    const on = !muted && ctx.state === 'running';
    toggle.setAttribute('aria-pressed', String(on));
    toggle.setAttribute('aria-label', on ? 'Mute sound' : 'Turn sound on');
  }

  function setMuted(next) {
    muted = next;
    try { localStorage.setItem(HOVER_SOUND.storageKey, String(next)); } catch {}
    syncPond();
    videoSound.setMuted(next); // the gallery videos follow it
    render();
  }

  if (toggle) {
    toggle.addEventListener('click', () => {
      if (!muted && ctx.state === 'running') {
        setMuted(true);
        return;
      }
      setMuted(false);
      // This click is a user gesture, so the browser lets the audio start.
      ctx.resume().then(() => { render(); play(true); });
    });
  }
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  ctx.addEventListener?.('statechange', render);
  render();

  // Any other click or key press also unlocks the sound (Safari is stricter
  // than Chrome about which events qualify). Hovering and scrolling never do.
  const unlock = (e) => {
    if (toggle && e.target instanceof Node && toggle.contains(e.target)) return; // the toggle handles itself
    if (!muted && (canHover || isPondPage()) && ctx.state !== 'running') ctx.resume().catch(() => {});
  };
  ['pointerdown', 'pointerup', 'mousedown', 'click', 'keydown', 'keyup', 'touchend'].forEach((type) =>
    window.addEventListener(type, unlock, { passive: true, capture: true }));

  function play(force = false) {
    if (!buffer || muted || ctx.state !== 'running') return;
    const now = performance.now();
    if (!force && now - lastPlay < HOVER_SOUND.minGapMs) return;
    lastPlay = now;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 2 ** (HOVER_SOUND.pitch / 12);
    source.connect(gain);
    source.start(0);
  }

  // Delegated "pointerenter": fires once when the pointer moves onto a
  // button from outside it, not again for moves between its child spans.
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    const button = e.target instanceof Element && e.target.closest(HOVER_SOUND.selector);
    if (!button || (e.relatedTarget instanceof Node && button.contains(e.relatedTarget))) return;
    if (button.closest('.projects__item.is-open')) return; // already expanded: no click
    if (button.classList.contains('is-current')) return;   // the page you're on: no click
    play();
  });
}

/* ---- menu ------------------------------------------------------------------
   MENU opens the pages panel under the header (Figma 124:169) and folds
   the open project's image away; closing the menu unfolds it again. The
   menu closes on MENU, Escape, a click outside it, choosing WORKS (the page
   you're on), or opening a project. */

function setupMenu(projectsPanel, { onHome, onWorks, onLab, onCrew, onInfo, aboutPanel } = {}) {
  const toggle = document.getElementById('menuToggle');
  const panel = document.getElementById('menuPanel');
  if (!toggle || !panel) return;
  const socialToggle = document.getElementById('socialToggle');
  const socialLinks = document.getElementById('socialLinks');
  const setSocialOpen = (open) => {
    if (!socialToggle || !socialLinks) return;
    socialLinks.hidden = !open;
    socialToggle.setAttribute('aria-expanded', String(open));
    const chev = socialToggle.querySelector('.menu-social__chev');
    if (chev) chev.textContent = open ? '−' : '+';
  };
  const items = [...panel.querySelectorAll(':scope > .menu-panel__list > li > .menu-panel__item')];
  const animate = !!window.gsap && !prefersReducedMotion;
  let isOpen = false;

  function setOpen(next, { restoreProject = true } = {}) {
    if (next === isOpen) return;
    isOpen = next;
    toggle.setAttribute('aria-expanded', String(next));
    if (next) {
      setSocialOpen(false);
      // Fold away the open thumbnail (homepage) and the spin video (info).
      if (projectsPanel) projectsPanel.collapse();
      if (aboutPanel) aboutPanel.collapse();
      panel.hidden = false;
      if (animate) {
        gsap.killTweensOf([panel, ...items]);
        gsap.fromTo(panel, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'expo.out' });
        gsap.fromTo(items, { autoAlpha: 0, y: -6 },
          { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out', stagger: 0.04, delay: 0.04 });
      }
    } else {
      if (restoreProject && projectsPanel) projectsPanel.restore();
      if (restoreProject && aboutPanel) aboutPanel.restore();
      if (animate) {
        gsap.killTweensOf([panel, ...items]);
        gsap.to(panel, {
          autoAlpha: 0, y: -6, duration: 0.2, ease: 'power2.in',
          onComplete: () => { if (!isOpen) panel.hidden = true; },
        });
      } else {
        panel.hidden = true;
      }
    }
  }

  toggle.addEventListener('click', () => setOpen(!isOpen));

  panel.addEventListener('click', (e) => {
    const item = e.target.closest('.menu-panel__item');
    if (!item) return;
    // HOME is the home page (the featured projects); WORKS the page of all
    // the projects; JOURNAL the experimental shots; BIO the info page;
    // CONTACT is a mailto link (the browser opens the email) and INSTAGRAM
    // a link to Instagram in a new tab; for both the menu just closes.
    if (item.dataset.page === 'instagram') {
      setSocialOpen(socialLinks ? socialLinks.hidden : false);
    } else if (item.dataset.page === 'contact' || (item.dataset.page && item.dataset.page.startsWith('social-'))) {
      setSocialOpen(false);
      setOpen(false);
    } else if (item.dataset.page === 'home') {
      // Leaving the bio page: its panel stays folded as it fades out, as
      // when leaving for WORKS (setInfo), rather than unfolding first.
      setOpen(false, { restoreProject: !document.documentElement.classList.contains('is-info') });
      if (onHome) onHome();
    } else if (item.dataset.page === 'works' || item.dataset.page === 'lab' || item.dataset.page === 'crew') {
      // The home page is about to step aside: leave its panels folded.
      setOpen(false, { restoreProject: false });
      if (item.dataset.page === 'works' && onWorks) onWorks();
      if (item.dataset.page === 'lab' && onLab) onLab();
      if (item.dataset.page === 'crew' && onCrew) onCrew();
    } else if (item.dataset.page === 'info') {
      // The projects panel is about to step aside: keep its thumbnail
      // folded away rather than unfolding it as the menu closes.
      setOpen(false, { restoreProject: false });
      if (onInfo) onInfo();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!isOpen || !(e.target instanceof Element)) return;
    // Clicks on the projects are handled by them (opening one closes the menu).
    // The name (the link home) closes it itself, as HOME does.
    if (e.target.closest('#menuPanel, #menuToggle, .projects, #homeLink')) return;
    setOpen(false);
  });

  // Opening a project closes the menu, keeping that project open.
  if (projectsPanel) projectsPanel.onUserOpen = () => setOpen(false, { restoreProject: false });
}

/* ---- the name links home ---------------------------------------------------
   The identity block (TURTLELIME …) goes to the home page from anywhere, the
   same way as the menu's HOME (closing the menu if it's open). A click with
   a modifier key (new tab / window) is left to the browser. */

function setupHomeLink() {
  const link = document.getElementById('homeLink');
  const home = document.querySelector('.menu-panel__item[data-page="home"]');
  if (!link || !home) return;
  link.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    home.click();
  });
}

/* ---- crisp dithered video ---------------------------------------------------
   The info page's spin video is a dithered image: scattered 2 × 2-pixel dots.
   Shown scaled down, the browser smooths it, averaging neighbouring dots into
   blur and moiré, worse the smaller it gets. So every frame is redrawn on a
   canvas at the device's own pixel resolution with smoothing switched off:
   each screen pixel takes one whole dot. Because the dots are scattered (not
   a regular grid), that keeps the look of the dither — and its tones — at
   any size. Cropped to fill the box like object-fit: cover, centred. */

function setupDitherVideo(video, canvas) {
  const ctx = canvas && canvas.getContext('2d', { alpha: false });
  if (!video || !ctx) return;
  const box = canvas.parentElement;
  let raf = 0;
  let lastTime = -1;
  let steps = [];    // the larger in-between drawings, when drawn small: n×, n/2×, … 2× the canvas

  function resize() {
    const r = box.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function draw() {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh || video.readyState < 2) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / vw, ch / vh);
    const sw = cw / scale;
    const sh = ch / scale;
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;
    // Video pixels per screen pixel. Up to about two (one dither dot per
    // screen pixel), every dot is kept. Drawn smaller — as when the menu
    // shrinks the video, more so on a screen with fewer pixels than a
    // Retina one — that sampling would skip dots at random and the image
    // breaks up into grain. Then it's drawn at a size that keeps every dot
    // (n× the canvas, n a power of two) and halved step by step down to the
    // canvas: each halving averages every 2 × 2 dots exactly, like a
    // zoomed-out view of the larger picture. (One big reduction instead
    // isn't averaged evenly by every browser — Chrome on a PC skipped dots.)
    const k = 1 / scale;
    const n = k > 2.5 ? 2 ** Math.ceil(Math.log2(k / 2)) : 1;
    if (n < 2) {
      ctx.imageSmoothingEnabled = false; // reset by a resize, so set every time
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
    } else {
      const levels = Math.log2(n); // drawings at n×, n/2×, … 2× the canvas
      if (steps.length !== levels || steps[0].width !== cw * n || steps[0].height !== ch * n) {
        steps = [];
        for (let m = n; m >= 2; m /= 2) {
          const c = document.createElement('canvas');
          c.width = cw * m;
          c.height = ch * m;
          steps.push(c.getContext('2d', { alpha: false }));
        }
      }
      steps[0].imageSmoothingEnabled = false;
      steps[0].drawImage(video, sx, sy, sw, sh, 0, 0, cw * n, ch * n);
      const targets = [...steps.slice(1), ctx];
      targets.forEach((t, i) => {
        t.imageSmoothingEnabled = true;
        t.imageSmoothingQuality = 'low'; // 2:1 bilinear = the exact 2 × 2 average
        t.drawImage(steps[i].canvas, 0, 0, t.canvas.width, t.canvas.height);
      });
    }
    box.classList.add('dither-live');
  }

  // While playing, redraw whenever the video has moved on to a new frame.
  // (A plain animation loop rather than requestVideoFrameCallback: that one
  // relies on the video itself being composited, and here it's covered.)
  function loop() {
    if (video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      draw();
    }
    if (video.paused || video.ended) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (!raf) raf = requestAnimationFrame(loop);
  }

  video.addEventListener('play', start);
  ['loadeddata', 'seeked'].forEach((type) => video.addEventListener(type, draw));
  // While the box is animating to a new size, the canvas keeps its pixel
  // size and is simply shown smaller or larger: redrawing at every in-between
  // size would shift which dots are picked from frame to frame, and the
  // image would flicker. setupAboutPanel holds it ('dither:hold', with the
  // size to draw at, if any) and lets go once the box has its final size.
  let held = false;
  box.addEventListener('dither:hold', (e) => {
    const { hold = false, width, height } = e.detail || {};
    held = hold;
    if (width && height) {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      draw();
    } else if (!held) {
      resize();
      draw();
    }
  });
  new ResizeObserver(() => { if (held) return; resize(); draw(); }).observe(box);
  resize();
  draw();
}

// "syla india" → "Syla India" for the tab and search results (titles
// typed all in one case; mixed case is kept). As in tools/pages.mjs.
function niceTitle(t) {
  const s = String(t || '').trim();
  if (s !== s.toLowerCase() && s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s\-–—/(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

/* ---- info page: about panel -------------------------------------------------
   The spin video is the contact link: a "Contact" tag follows the pointer
   over it and a click opens an email (the link's mailto). While the menu is
   open — from the click — the video shrinks to half its size into the
   panel's bottom-left corner while the bio text fades and folds away, the
   panel closing in around it. When the menu closes it all reverses. collapse() / restore() are called by setupMenu (and restore()
   by the router when the info page appears). */

const ABOUT_FOLD = { duration: 0.56, ease: 'power3.out' }; // as the thumbnail's --dur-open / --ease-out
const ABOUT_TEXT_OUT = { duration: 0.2, ease: 'power2.out' };
const ABOUT_TEXT_IN = { duration: 0.4, ease: 'power2.out' };
const ABOUT_VIDEO_SCALE = 0.5; // the video's size while the menu is open
const ABOUT_PHONE_TOP = 80;    // px below --edge where the panel starts on phones (as the Journal's)

function setupAboutPanel() {
  const panel = document.getElementById('aboutPanel');
  if (!panel) return null;
  const text = panel.querySelector('.about__text');
  const fig = panel.querySelector('.about__portrait');
  const link = panel.querySelector('.about__contact');
  if (!text || !fig) return null;
  const animate = !!window.gsap && !prefersReducedMotion;
  const phone = window.matchMedia('(max-width: 820px)');
  const shown = () => getComputedStyle(panel).display !== 'none';
  let collapsed = false;
  let sized = false; // the collapsed sizes are set inline
  let tl = null;
  let full = null;   // the open layout's measurements

  if (link) {
    link.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      cursorTag.update(e, link.title || 'Contact');
    });
    link.addEventListener('pointerleave', () => cursorTag.hide());
  }

  function stop() { if (tl) tl.kill(); tl = null; }
  function clear() {
    if (window.gsap) {
      gsap.set(panel, { clearProps: 'width,overflow' });
      gsap.set(fig, { clearProps: 'width,height' });
      gsap.set(text, { clearProps: 'width,height,paddingTop,paddingBottom,marginTop' });
      gsap.set(text.children, { clearProps: 'opacity,transform' });
    }
    panel.classList.remove('is-collapsed');
    sized = false;
  }
  // Measures the open layout (call with nothing set inline).
  function measure() {
    const cs = getComputedStyle(text);
    full = {
      panelW: panel.offsetWidth,
      textW: text.offsetWidth,
      figW: fig.offsetWidth,
      figH: fig.offsetHeight,
      textH: text.offsetHeight,
      padT: cs.paddingTop,
      padB: cs.paddingBottom,
    };
  }
  // The menu-open sizes: the video at half size, the panel narrowed by what
  // it gave up; the panel is pinned bottom-left, so that's where it shrinks to.
  function small() {
    const figW = full.figW * ABOUT_VIDEO_SCALE;
    return {
      panel: { width: full.panelW - (full.figW - figW) },
      fig: { width: figW, height: full.figH * ABOUT_VIDEO_SCALE },
      text: { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: -5 }, // -5 cancels the panel's gap
    };
  }
  function applySmall() {
    const t = small();
    gsap.set(panel, t.panel);
    gsap.set(fig, t.fig);
    gsap.set(text, t.text);
    gsap.set(text.children, { opacity: 0 });
    panel.classList.add('is-collapsed');
    sized = true;
  }

  // Keeps the video's drawing at one size while it scales (setupDitherVideo).
  function holdDither(hold, width, height) {
    fig.dispatchEvent(new CustomEvent('dither:hold', { detail: { hold, width, height } }));
  }
  // While the panel changes width the text keeps its own, so it doesn't
  // re-wrap as it goes; the panel clips it.
  function pinText(width) {
    gsap.set(text, { width });
    gsap.set(panel, { overflow: 'hidden' });
  }

  function collapse() {
    if (collapsed) return;
    collapsed = true;
    cursorTag.hide();
    if (!shown() || !window.gsap) { panel.classList.add('is-collapsed'); return; }
    if (tl) stop();              // mid-restore: carry on from where it is
    else { clear(); measure(); } // open: measure it as it is
    if (!animate) { applySmall(); return; }
    const t = small();
    sized = true;
    holdDither(true);
    pinText(full.textW);
    // All at once, from the click: the video scales down as the text fades
    // and folds away.
    tl = gsap.timeline({
      onComplete: () => { tl = null; panel.classList.add('is-collapsed'); holdDither(false); },
    });
    tl.to(text.children, { opacity: 0, y: 8, stagger: 0.03, ...ABOUT_TEXT_OUT }, 0)
      .to(text, { ...t.text, ...ABOUT_FOLD }, 0)
      .to(fig, { ...t.fig, ...ABOUT_FOLD }, 0)
      .to(panel, { ...t.panel, ...ABOUT_FOLD }, 0);
  }

  function restore() {
    if (!collapsed) return;
    collapsed = false;
    stop();
    if (!sized || !full || !animate || !shown()) { clear(); holdDither(false); return; }
    panel.classList.remove('is-collapsed');
    // Drawn at full size from the start, so it's sharp as it grows.
    holdDither(true, full.figW, full.figH);
    pinText(full.textW);
    tl = gsap.timeline({ onComplete: () => { tl = null; clear(); holdDither(false); } });
    tl.to(panel, { width: full.panelW, ...ABOUT_FOLD }, 0)
      .to(fig, { width: full.figW, height: full.figH, ...ABOUT_FOLD }, 0)
      .to(text, { height: full.textH, paddingTop: full.padT, paddingBottom: full.padB, marginTop: 0, ...ABOUT_FOLD }, 0)
      .fromTo(text.children, { opacity: 0, y: 8 },
        { opacity: 1, y: 0, stagger: 0.05, ...ABOUT_TEXT_IN }, '-=0.2');
  }

  // Arriving on the bio page: the menu's fold played backwards. The panel
  // starts the way the open menu leaves it (the video at half size in the
  // bottom-left corner, the text folded away) and unfolds from there. The
  // caller fades the panel in alongside.
  function arrive() {
    if (!shown()) return;
    stop();
    clear();
    collapsed = false;
    fit();
    if (!animate) return;
    measure();
    applySmall();
    collapsed = true;
    restore();
  }

  // Phones: the panel starts where the Journal's does (and the open menu),
  // 80px below the screen's edge margin, whatever the screen's height. The
  // video takes up the difference: shorter on a short screen, taller on a
  // tall one (cropped from the centre, like before). Set as --about-video-h.
  function fit() {
    if (!phone.matches) {
      panel.classList.remove('is-fitted');
      panel.style.removeProperty('--about-video-h');
      return;
    }
    if (!shown() || collapsed || tl) return;
    const edge = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--edge')) || 20;
    const want = edge + ABOUT_PHONE_TOP;
    const h = Math.max(80, Math.round(fig.offsetHeight + panel.getBoundingClientRect().top - want));
    panel.style.setProperty('--about-video-h', `${h}px`);
    panel.classList.add('is-fitted');
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  phone.addEventListener('change', fit);

  // The window changed size: fit the panel again (phones), and while the
  // menu is open re-measure the open layout and set the collapsed sizes
  // again from it.
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!collapsed && !tl) { fit(); return; }
      if (!collapsed || tl || !sized || !shown()) return;
      clear();
      measure();
      applySmall();
    }, 100);
  });

  return { collapse, restore, arrive, fit };
}

/* ---- works page -------------------------------------------------------------
   Every project (Figma 132:2), at /works: a card each — its row (title,
   category, year) over its image — in two columns (one on phones). The
   frames follow the design's masonry, whatever the images' own shapes:
   left column square, 16:9, square, …; right column 16:9, square, 16:9, …;
   so each square sits beside a 16:9 and the columns come out level every
   two rows. Images fill their frames, cropped from the centre. Cards go
   left, right, left, … in order; on phones the single column alternates
   square and 16:9. A click on a card opens its project page; "Explore"
   follows the pointer over the images. Shown and animated by
   setupProjectView. */

const WORKS_FRAMES = { standard: '4 / 3', wide: '16 / 9' };

/* ---- smooth scrolling (desktop) ---------------------------------------------
   The pages that scroll (Works, a project's images, the Journal's feed)
   glide to where the wheel sends them instead of jumping a notch at a time:
   each wheel turn moves a target, and the page eases towards it. Mouse and
   trackpad alike; phones keep their own touch scrolling, and "reduce
   motion" keeps the plain wheel. Anything else that moves the page (the
   keyboard, the scroll bar, a jump back to the top) is followed, not
   fought. */
const SMOOTH_SCROLL = {
  ease: 110, // ms: how quickly the page catches up with the wheel (higher = floatier)
};
const smoothScrollers = new WeakMap();
const smoothWheel = window.matchMedia('(hover: hover) and (pointer: fine)');

function smoothScroll(el) {
  if (!el || smoothScrollers.has(el)) return;
  let target = 0;
  let pos = 0;
  let lastSet = -1;
  let raf = 0;
  let last = 0;
  const max = () => Math.max(0, el.scrollHeight - el.clientHeight);
  const scrollable = () => getComputedStyle(el).overflowY !== 'visible' && getComputedStyle(el).overflowY !== 'hidden' && max() > 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function tick(now) {
    // Moved by something else meanwhile (a reset to the top, the keyboard):
    // go along with it.
    if (Math.abs(el.scrollTop - lastSet) > 2) { stop(); return; }
    const dt = Math.min(64, now - last);
    last = now;
    pos += (target - pos) * (1 - Math.exp(-dt / SMOOTH_SCROLL.ease));
    if (Math.abs(target - pos) < 0.5) pos = target;
    el.scrollTop = pos;
    lastSet = el.scrollTop;
    raf = pos === target ? 0 : requestAnimationFrame(tick);
  }
  // Scrolls by dy, smoothly. False when it can't (nothing to scroll), so
  // the wheel can do something else.
  function by(dy) {
    if (!scrollable()) return false;
    if (raf && Math.abs(el.scrollTop - lastSet) > 2) stop(); // moved by something else: start from there
    if (!raf) { pos = el.scrollTop; target = pos; }
    target = Math.min(max(), Math.max(0, target + dy));
    if (prefersReducedMotion || !smoothWheel.matches) { el.scrollTop = target; return true; }
    if (!raf) { lastSet = el.scrollTop; last = performance.now(); raf = requestAnimationFrame(tick); }
    return true;
  }
  el.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented || !smoothWheel.matches || prefersReducedMotion) return; // ctrl+wheel is pinch-zoom
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
    if (Math.abs(dy) < Math.abs(e.deltaX)) return; // a sideways swipe
    if (by(dy)) e.preventDefault();
  }, { passive: false });
  smoothScrollers.set(el, by);
}
// For a wheel turned elsewhere on the page that should scroll el.
function smoothScrollBy(el, dy) {
  const by = smoothScrollers.get(el);
  if (by) by(dy); else el.scrollTop += dy;
}
// The Works cards arriving (setupWorksView → playIn): the rows come in
// quickly, then each picture settles — easing down from slightly zoomed in
// and coming into focus out of a blur — one card after another.
const WORKS_INTRO = {
  rows: 0.5,      // s for a row to fade / rise in
  rowRise: 10,    // px it rises
  rowStagger: 0.04,
  picAt: 0.12,    // s after the rows start that the first picture starts
  picStagger: 0.09,
  zoom: 1.14,     // the picture's starting scale
  settle: 1.5,    // s for it to ease down to its size
  blur: 16,       // px of blur it starts with
  focus: 1.1,     // s to come into focus
  fade: 0.6,      // s for it to fade in
};
// The header (and the sound button) sliding away as the Works page scrolls.
const WORKS_BAR = {
  out: 0.45,   // s to slide out
  in: 0.55,    // s to slide back
  top: 10,     // px from the top within which it always shows
  nudge: 6,    // px of scrolling up that brings it back
};

// ---- The header slides away ----
// On the Works page, and on phones on a project page: scrolling down the
// page, the header and the sound button slide up out of sight, so what's
// under them has the whole screen; scrolling back up (or reaching the top)
// slides them back in. Once the page has moved, a frosted veil sits under
// the header. One for the whole site: both pages share the same header.
function createHeaderBar() {
  const veil = document.getElementById('headerVeil');
  const bar = () => [document.querySelector('.top'), document.querySelector('.sound-btn:not([hidden])'), veil].filter(Boolean);
  const menuToggle = document.getElementById('menuToggle');
  const slide = !!window.gsap && !prefersReducedMotion;
  let barOut = false;
  let lastTop = 0;
  let upBy = 0;

  function setBar(out, instant) {
    if (out === barOut && !instant) return;
    barOut = out;
    const els = bar();
    // The menu hangs under the header: it closes with it.
    if (out && menuToggle && menuToggle.getAttribute('aria-expanded') === 'true') menuToggle.click();
    // Only the slide is stopped: the sound button may be fading in with the page.
    // The slide moves `top`, not a transform: a transform would cut the
    // header text off from the page behind it, and its "difference" blend
    // would show flat white until the slide ended.
    if (window.gsap) gsap.killTweensOf(els, 'top');
    if (!slide || instant) {
      els.forEach((el) => { el.style.top = ''; el.style.visibility = out ? 'hidden' : ''; });
      return;
    }
    els.forEach((el) => {
      el.style.visibility = '';
      if (!el.style.top) el.dataset.barTop = getComputedStyle(el).top; // its place, before any slide
      const home = parseFloat(el.dataset.barTop) || 0;
      if (out) {
        // Far enough up to leave the screen entirely.
        const now = parseFloat(getComputedStyle(el).top) || 0;
        const lift = el.getBoundingClientRect().bottom + 12;
        gsap.to(el, {
          top: now - lift, duration: WORKS_BAR.out, ease: 'power3.in',
          onComplete: () => { el.style.visibility = 'hidden'; },
        });
      } else {
        gsap.to(el, {
          top: home, duration: WORKS_BAR.in, ease: PROJECT_VIEW.ease,
          onComplete: () => { el.style.top = ''; },
        });
      }
    });
  }
  return {
    // The page scrolled to `top` px.
    scrolled(top) {
      const dy = top - lastTop;
      lastTop = top;
      // Things are under the header only once the page has moved.
      if (veil) veil.classList.toggle('is-on', top > 2);
      if (top <= WORKS_BAR.top) { upBy = 0; setBar(false); return; }
      if (dy > 0) { upBy = 0; setBar(true); return; }
      upBy -= dy;
      if (upBy >= WORKS_BAR.nudge) setBar(false);
    },
    // A fresh page, at its top: the header in place at once.
    reset() { lastTop = 0; upBy = 0; if (veil) veil.classList.remove('is-on'); setBar(false, true); },
    // Leaving the page: the header slides back for the next one.
    leave() { if (veil) veil.classList.remove('is-on'); if (barOut) setBar(false); },
  };
}
let headerBarOne = null;
const headerBar = () => headerBarOne || (headerBarOne = createHeaderBar());

function setupWorksView(projects, { onOpen } = {}) {
  const view = document.getElementById('worksView');
  if (!view) return null;
  const panel = view.querySelector('.works-view__panel');
  const footer = view.querySelector('.works-view__footer');
  const oneColumn = window.matchMedia('(max-width: 820px)');
  let loading = null;

  const cards = projects.map((p) => {
    const card = document.createElement('a');
    card.className = 'work-card';
    card.href = `#work/${encodeURIComponent(p.id)}`;
    card.dataset.id = p.id;
    const row = document.createElement('span');
    row.className = 'work-card__row';
    [['title', p.title], ['field', p.field], ['year', p.year]].forEach(([part, text]) => {
      const span = document.createElement('span');
      span.className = `work-card__${part}`;
      span.textContent = text;
      row.appendChild(span);
    });
    const media = document.createElement('span');
    media.className = 'work-card__media';
    card.append(row, media);
    return { el: card, img: null, media, p, wide: false };
  });
  // A card's image for its current frame: on a 16:9 card the project's 16:9
  // thumbnail if it has one; otherwise the same thumbnail is fitted inside.
  const srcFor = (c) => (c.wide && c.p.imageWide) || c.p.image;
  // Shows the right image once loading has started (and again after the
  // layout changes a card's frame).
  // (A photo and a video need different elements, so the element is swapped
  // when the kind changes.)
  function setImage(c, done) {
    const src = srcFor(c);
    const focus = c.wide ? c.p.focusWide : c.p.focus;
    if (c.img) c.img.style.objectPosition = focus || ''; // the same image can need another point
    if (!src || (c.img && c.img.dataset.src === src)) { if (done) done(); return; }
    if (!c.img || (c.img.tagName === 'VIDEO') !== isVideo(src)) {
      const el = makeThumb(src);
      if (c.img) c.img.replaceWith(el); else c.media.appendChild(el);
      c.img = el;
    }
    setThumb(c.img, src, c.wide && c.p.imageWide ? c.p.altWide : c.p.alt, done, focus);
  }

  function layout() {
    const n = oneColumn.matches ? 1 : 2;
    const cols = Array.from({ length: n }, () => {
      const col = document.createElement('div');
      col.className = 'works-view__col';
      return col;
    });
    cards.forEach((c, i) => {
      const col = i % n;
      const slot = Math.floor(i / n); // its place down the column
      // The left and single-column layouts start at 4:3, the right at 16:9.
      setFrame(c, (slot + col) % 2 !== 0);
      cols[col].appendChild(c.el);
    });
    panel.replaceChildren(...cols);
    balance();
  }
  function setFrame(c, wide) {
    c.wide = wide;
    c.media.style.aspectRatio = wide ? WORKS_FRAMES.wide : WORKS_FRAMES.standard;
    if (loading) setImage(c);
  }
  // Desktop: the pattern above can leave one column ending well below the
  // other — a blank space at the end of the page. So the longer column's
  // last card moves to the foot of the shorter one (at 4:3 or 16:9,
  // whichever leaves the ends closer), and again while that keeps helping.
  // Measured on the page, so only while the Works page shows.
  function balance() {
    if (oneColumn.matches || view.hidden) return;
    const [a, b] = panel.children;
    if (!a || !b) return;
    const gap = () => Math.abs(a.getBoundingClientRect().height - b.getBoundingClientRect().height);
    for (let k = 0; k < cards.length; k++) {
      const now = gap();
      const tall = a.getBoundingClientRect().height > b.getBoundingClientRect().height ? a : b;
      const short = tall === a ? b : a;
      const c = cards.find((x) => x.el === tall.lastElementChild);
      if (!c || tall.children.length < 2) return;
      const was = c.wide;
      let best = null;
      [was, !was].forEach((wide) => {
        c.wide = wide;
        c.media.style.aspectRatio = wide ? WORKS_FRAMES.wide : WORKS_FRAMES.standard;
        short.appendChild(c.el);
        const d = gap();
        if (d < now - 1 && (!best || d < best.d - 1)) best = { d, wide };
        tall.appendChild(c.el);
      });
      if (!best) { setFrame(c, was); return; }
      short.appendChild(c.el);
      setFrame(c, best.wide);
    }
  }
  layout();
  oneColumn.addEventListener('change', layout);
  // The card widths change with the window; the best ends can too.
  let balanceTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(balanceTimer);
    balanceTimer = setTimeout(() => { if (!view.hidden && !oneColumn.matches) layout(); }, 150);
  });

  // Starts the images loading (once); resolves when they're in, or after a
  // moment at most, so a slow image never holds the page back.
  function ready() {
    if (!loading) {
      const loads = cards.filter((c) => srcFor(c)).map((c) => new Promise((resolve) => setImage(c, resolve)));
      loading = Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 1200))]);
    }
    return loading;
  }

  // Warm up in the background, so the page is ready when it's opened.
  const warm = () => setTimeout(ready, 2500);
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });

  panel.addEventListener('click', (e) => {
    const card = e.target instanceof Element && e.target.closest('.work-card');
    if (!card || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc.: the link
    e.preventDefault();
    if (onOpen) onOpen(card.dataset.id);
  });
  panel.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const media = e.target instanceof Element && e.target.closest('.work-card__media');
    cursorTag.update(e, media ? 'Explore' : null);
  });
  panel.addEventListener('pointerleave', () => cursorTag.hide());

  // ---- pictures settle as they arrive ----
  // A picture waiting to arrive is hidden, zoomed in and blurred (styles.css,
  // .work-card.is-arriving); settling plays it back to normal. On the first
  // screen that happens as the page opens (playIn); further down, as each
  // card scrolls into view.
  const waiting = new Set();
  let visit = 0; // which opening of the page a settle belongs to
  function holdPicture(c) {
    c.el.classList.add('is-arriving');
    gsap.set(c.media, { autoAlpha: 0 });
    gsap.set(c.img, { scale: WORKS_INTRO.zoom, '--intro-blur': `${WORKS_INTRO.blur}px` });
  }
  function settlePicture(t, c, at) {
    const I = WORKS_INTRO;
    const img = c.img;
    t.to(c.media, { autoAlpha: 1, duration: I.fade, ease: 'power2.out' }, at);
    t.to(img, { scale: 1, duration: I.settle, ease: 'expo.out' }, at);
    t.to(img, { '--intro-blur': '0px', duration: I.focus, ease: 'power2.out' }, at);
    t.call(() => {
      gsap.set([c.media, img], { clearProps: 'opacity,visibility,transform' });
      img.style.removeProperty('--intro-blur');
      c.el.classList.remove('is-arriving');
    }, null, at + I.settle);
  }
  const arrivals = window.gsap && 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    // Cards coming into view together settle one after another, in order.
    const due = cards.filter((c) => waiting.has(c) && entries.some((en) => en.target === c.el && en.isIntersecting));
    if (!due.length) return;
    const from = performance.now();
    const v = visit;
    due.forEach((c, i) => {
      waiting.delete(c);
      arrivals.unobserve(c.el);
      settleWhenReady(c.img, from, i * WORKS_INTRO.picStagger, (t) => settlePicture(t, c, 0), () => v === visit);
    });
  }, { root: view, rootMargin: '0px 0px -40px 0px' }) : null;

  // ---- the header slides away (headerBar) ----
  view.addEventListener('scroll', () => headerBar().scrolled(view.scrollTop), { passive: true });
  smoothScroll(view);

  return {
    view,
    ready,
    // Image-led: the panel fades in and the rows arrive quickly; then, card
    // by card in reading order, each picture on screen settles (fades in,
    // eases down from slightly zoomed, sharpens out of a blur). Pictures
    // further down wait, and settle the same way as they scroll into view.
    playIn(t, at = 0) {
      const I = WORKS_INTRO;
      const rows = cards.map((c) => c.el.querySelector('.work-card__row'));
      t.fromTo(panel, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, at);
      t.fromTo(rows, { autoAlpha: 0, y: I.rowRise }, {
        autoAlpha: 1, y: 0, duration: I.rows, ease: 'power3.out', stagger: I.rowStagger,
      }, at + 0.05);
      // A fresh visit: forget what was waiting last time.
      waiting.forEach((c) => { if (arrivals) arrivals.unobserve(c.el); });
      waiting.clear();
      const bottom = view.getBoundingClientRect().bottom;
      const from = performance.now();
      const v = ++visit;
      let k = 0;
      cards.forEach((c) => {
        if (!c.img) return;
        holdPicture(c);
        if (c.media.getBoundingClientRect().top < bottom) {
          settleWhenReady(c.img, from, at + I.picAt + I.picStagger * k++, (tl) => settlePicture(tl, c, 0), () => v === visit);
        }
        else { waiting.add(c); if (arrivals) arrivals.observe(c.el); }
      });
      t.fromTo(footer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, at + 0.4);
      return [panel, footer, ...rows];
    },
    // Back to the top for the next visit, header in place.
    reset() { view.scrollTop = 0; headerBar().reset(); },
    // The page has just shown: lay the cards out for this window.
    shown() { layout(); },
    // Leaving the page: the header slides back for the next one.
    leave() { headerBar().leave(); },
  };
}

function setupCrewView(crew) {
  const view = document.getElementById('crewView');
  if (!view || !crew || !crew.length) return null;
  const panel = view.querySelector('.crew-view__panel');
  const footer = view.querySelector('.crew-view__footer');
  let loading = null;

  const titleBar = document.createElement('p');
  titleBar.className = 'crew-view__bar';
  titleBar.textContent = 'OUR CREW';

  const leadWrap = document.createElement('div');
  leadWrap.className = 'crew-view__lead';
  const grid = document.createElement('div');
  grid.className = 'crew-view__grid';

  const cards = crew.map((member, idx) => {
    const isLead = !!member.lead || idx === 0;
    const card = document.createElement('article');
    card.className = isLead ? 'crew-card crew-card--lead' : 'crew-card';

    const row = document.createElement('div');
    row.className = 'crew-card__row';
    const nameEl = document.createElement('span');
    nameEl.className = 'crew-card__name';
    nameEl.textContent = member.name;
    const roleEl = document.createElement('span');
    roleEl.className = 'crew-card__role';
    roleEl.textContent = member.role;
    row.append(nameEl, roleEl);

    const media = document.createElement('div');
    media.className = 'crew-card__media';
    media.setAttribute('role', 'button');
    media.setAttribute('tabindex', '0');
    media.setAttribute('aria-label', `${member.name} — ${member.role}. Open portrait`);
    const img = makeThumb(member.image);
    media.appendChild(img);

    const bio = document.createElement('p');
    bio.className = 'crew-card__bio';
    bio.textContent = member.bio;

    card.append(row, media, bio);
    (isLead ? leadWrap : grid).appendChild(card);
    return { el: card, img, media, member };
  });

  panel.replaceChildren(titleBar, leadWrap, grid);

  function ready() {
    if (!loading) {
      const loads = cards.map((c) => new Promise((resolve) =>
        setThumb(c.img, c.member.image, `${c.member.name} — ${c.member.role}`, resolve)));
      loading = Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 1200))]);
    }
    return loading;
  }

  const warm = () => setTimeout(ready, 2500);
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });

  let visit = 0;
  function holdPicture(c) {
    c.el.classList.add('is-arriving');
    gsap.set(c.media, { autoAlpha: 0 });
    gsap.set(c.img, { scale: WORKS_INTRO.zoom, '--intro-blur': `${WORKS_INTRO.blur}px` });
  }
  function settlePicture(t, c, at) {
    const I = WORKS_INTRO;
    t.to(c.media, { autoAlpha: 1, duration: I.fade, ease: 'power2.out' }, at);
    t.to(c.img, { scale: 1, duration: I.settle, ease: 'expo.out' }, at);
    t.to(c.img, { '--intro-blur': '0px', duration: I.focus, ease: 'power2.out' }, at);
    t.call(() => {
      gsap.set([c.media, c.img], { clearProps: 'opacity,visibility,transform' });
      c.img.style.removeProperty('--intro-blur');
      c.el.classList.remove('is-arriving');
    }, null, at + I.settle);
  }
  const waiting = new Set();
  const arrivals = window.gsap && 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    const due = cards.filter((c) => waiting.has(c) && entries.some((en) => en.target === c.el && en.isIntersecting));
    if (!due.length) return;
    const from = performance.now();
    const v = visit;
    due.forEach((c, i) => {
      waiting.delete(c);
      arrivals.unobserve(c.el);
      settleWhenReady(c.img, from, i * WORKS_INTRO.picStagger, (t) => settlePicture(t, c, 0), () => v === visit);
    });
  }, { root: view, rootMargin: '0px 0px -40px 0px' }) : null;

  const portraitView = (c) => (!c ? null : {
    from: c.media,
    src: c.member.image,
    alt: `${c.member.name} — ${c.member.role}`,
    size: c.img.naturalWidth && c.img.naturalHeight ? [c.img.naturalWidth, c.img.naturalHeight] : [16, 10],
  });
  const openPortrait = (c) => {
    const first = portraitView(c);
    if (!first) return;
    mediaViewer.open({
      ...first,
      gallery: { index: cards.indexOf(c), count: () => cards.length, at: (k) => portraitView(cards[k]) },
    });
  };
  cards.forEach((c) => {
    c.media.addEventListener('click', () => openPortrait(c));
    c.media.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPortrait(c); }
    });
    c.media.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') cursorTag.update(e, 'Enlarge');
    });
    c.media.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') cursorTag.hide();
    });
  });

  view.addEventListener('scroll', () => headerBar().scrolled(view.scrollTop), { passive: true });
  smoothScroll(view);

  return {
    view,
    ready,
    playIn(t, at = 0) {
      const I = WORKS_INTRO;
      const rows = cards.map((c) => c.el.querySelector('.crew-card__row'));
      t.fromTo(panel, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, at);
      t.fromTo(rows, { autoAlpha: 0, y: I.rowRise }, {
        autoAlpha: 1, y: 0, duration: I.rows, ease: 'power3.out', stagger: I.rowStagger,
      }, at + 0.05);
      waiting.forEach((c) => { if (arrivals) arrivals.unobserve(c.el); });
      waiting.clear();
      const bottom = view.getBoundingClientRect().bottom;
      const from = performance.now();
      const v = ++visit;
      let k = 0;
      cards.forEach((c) => {
        holdPicture(c);
        if (c.media.getBoundingClientRect().top < bottom) {
          settleWhenReady(c.img, from, at + I.picAt + I.picStagger * k++, (tl) => settlePicture(tl, c, 0), () => v === visit);
        } else {
          waiting.add(c);
          if (arrivals) arrivals.observe(c.el);
        }
      });
      t.fromTo(footer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, at + 0.4);
      return [panel, footer, ...rows];
    },
    reset() { view.scrollTop = 0; headerBar().reset(); },
    shown() {},
    leave() { headerBar().leave(); },
  };
}

/* ---- a photo or video enlarged ---------------------------------------------
   The Journal's shots and the project pages' images open large on a click
   or tap: over a frosted veil, the picture grows out of its place on the
   page to the largest it fits the screen (a margin all round), in colour,
   and shrinks back into its place on closing — a click or tap anywhere, or
   Escape. Videos carry on from the frame they were showing.
   Open, it moves on to the next or previous picture of the same gallery
   (the project's images, the Journal's strip or feed): the arrow keys or a
   sideways trackpad swipe on a computer, a sideways swipe of the finger on
   a phone. No counter or dots. Round the end it starts over. */

// A project video marked "play only when enlarged" in the admin (offered
// for videos longer than 30 s) is a film rather than a moving photo: on the
// project page it holds still ("Play" by the cursor), and enlarged it plays
// from the start (or where it was left) with a scrub bar.
const FILM = {
  poster: 2,       // s into the film for the still shown in the gallery (past any fade from black)
  idle: 2500,      // ms without moving before an enlarged film's controls fade away
  skip: 5,         // s the arrow keys jump
};
const clockOf = (t) => {
  t = Math.max(0, Math.floor(t || 0));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};

function createMediaViewer() {
  const motion = !!window.gsap && !prefersReducedMotion;
  const phone = window.matchMedia('(max-width: 820px)');
  const box = document.createElement('div');
  box.className = 'lab-viewer';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const veilBg = document.createElement('div');
  veilBg.className = 'lab-viewer__bg';
  box.appendChild(veilBg);
  // A film's controls: play / pause, the scrub bar, the time, full screen.
  const bar = document.createElement('div');
  bar.className = 'film-bar';
  bar.hidden = true;
  bar.innerHTML = '<button class="film-bar__toggle" type="button">Pause</button>'
    + '<div class="film-bar__track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0">'
    + '<div class="film-bar__fill"></div></div>'
    + '<span class="film-bar__time">0:00 / 0:00</span>'
    + '<button class="film-bar__full" type="button" aria-label="Full screen">'
    + '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">'
    + '<path class="film-bar__enter" d="M1 4.5V1h3.5M7.5 1H11v3.5M11 7.5V11H7.5M4.5 11H1V7.5"/>'
    + '<path class="film-bar__exit" d="M4.5 1v3.5H1M7.5 1v3.5H11M11 7.5H7.5V11M1 7.5h3.5V11"/>'
    + '</svg></button>';
  const toggleBtn = bar.querySelector('.film-bar__toggle');
  const fullBtn = bar.querySelector('.film-bar__full');
  const track = bar.querySelector('.film-bar__track');
  const fill = bar.querySelector('.film-bar__fill');
  const timeEl = bar.querySelector('.film-bar__time');
  box.appendChild(bar);
  const arrowSvg = (dir) =>
    `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dir < 0 ? '<path d="M11.5 7H2.5M6.5 3L2.5 7l4 4"/>' : '<path d="M2.5 7h9M7.5 3l4 4-4 4"/>'}</svg>`;
  const prevBtn = document.createElement('button');
  prevBtn.className = 'menu-btn lab-viewer__arrow lab-viewer__arrow--prev glass';
  prevBtn.type = 'button';
  prevBtn.hidden = true;
  prevBtn.setAttribute('aria-label', 'Previous image');
  prevBtn.innerHTML = arrowSvg(-1);
  const nextBtn = document.createElement('button');
  nextBtn.className = 'menu-btn lab-viewer__arrow lab-viewer__arrow--next glass';
  nextBtn.type = 'button';
  nextBtn.hidden = true;
  nextBtn.setAttribute('aria-label', 'Next image');
  nextBtn.innerHTML = arrowSvg(1);
  box.append(prevBtn, nextBtn);
  document.body.appendChild(box);
  const resume = new Map(); // a film's src → where it was left, while on the site
  let cur = null;          // { media, from, ratio, at, to, film } while a picture is open
  let finishClose = null;  // ends a closing that's under way, at once
  const rectOf = (r) => ({ left: r.left, top: r.top, width: r.width, height: r.height });
  const place = (el, r) => Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  // Full screen: the viewer itself (so the film keeps its own controls),
  // where the browser allows it; on iPhones, which only let a video go full
  // screen on its own, the phone's own player.
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const isFull = () => fsElement() === box;
  const canFullBox = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled)
    && !!(box.requestFullscreen || box.webkitRequestFullscreen);
  function exitFull() {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    try { return Promise.resolve(exit && exit.call(document)).catch(() => {}); } catch { return Promise.resolve(); }
  }
  function toggleFull() {
    if (!cur || !cur.film) return;
    if (isFull()) { exitFull(); return; }
    if (canFullBox) {
      try {
        const pr = (box.requestFullscreen || box.webkitRequestFullscreen).call(box);
        if (pr && pr.catch) pr.catch(() => {});
      } catch {}
    } else if (cur.media.webkitEnterFullscreen) {
      try { cur.media.webkitEnterFullscreen(); } catch {}
    }
  }
  function fitRect(ratio) {
    const m = isFull() ? 0 : phone.matches ? 10 : 30;
    const maxW = window.innerWidth - m * 2;
    const maxH = window.innerHeight - m * 2;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h };
  }
  // Starts a video. Should the phone refuse (sound it won't allow yet, or
  // asked a moment too early), it plays silently instead.
  function playOn(v) {
    const pr = v.play();
    if (pr) pr.catch(() => {
      if (!v.isConnected || (cur && cur.film && cur.media === v)) return;
      v.muted = true;
      const again = v.play(); if (again) again.catch(() => {});
    });
  }
  // The enlarged picture's element.
  function makeMedia({ src, alt = '', time = 0, film = false }) {
    const media = makeThumb(src);
    media.className = 'lab-viewer__media';
    media.draggable = false;
    media.src = src;
    if (media.tagName === 'VIDEO') {
      media.setAttribute('aria-label', alt);
      media.addEventListener('loadedmetadata', () => {
        if (film && cur && cur.media === media) { startFilm(src); return; }
        try { media.currentTime = time || 0; } catch {}
      }, { once: true });
      if (!prefersReducedMotion) playOn(media);
    } else {
      media.alt = alt;
    }
    return media;
  }
  const ratioOf = (from, size = []) => {
    if (size[0] && size[1]) return size[0] / size[1];
    const r = from.getBoundingClientRect();
    return r.width && r.height ? r.width / r.height : 1;
  };
  // from: the element it grows out of; src: the file; size: [w, h] (or just
  // the proportions) when known, else the element's shape; time: a video's
  // current time; film: a video to watch with its controls (see FILM).
  // gallery: the pictures it can move on to — { index, count(), at(i) },
  // at(i) giving the same kind of description for the i-th.
  function open({ from, src, alt = '', size = [], time = 0, film = false, gallery = null }) {
    if (cur || !from || !src) return;
    if (window.gsap) gsap.killTweensOf(bar);
    bar.hidden = true; // a film's controls, still fading from the last one
    const r = from.getBoundingClientRect();
    const ratio = ratioOf(from, size);
    const media = makeMedia({ src, alt, time, film });
    box.appendChild(media);
    box.hidden = false;
    from.style.visibility = 'hidden'; // it's the one growing out of its place
    held = from;
    const to = fitRect(ratio);
    cur = { media, from, ratio, at: performance.now(), to, src, film: false, gallery };
    const showGalleryArrows = !!(gallery && gallery.count() > 1);
    prevBtn.hidden = !showGalleryArrows;
    nextBtn.hidden = !showGalleryArrows;
    if (gallery) warmAround(gallery);
    if (media.tagName === 'VIDEO') videoSound.claim('viewer', media); // heard over the gallery
    if (!motion) { place(media, to); return; }
    gsap.fromTo(veilBg, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' });
    gsap.fromTo(media, rectOf(r), { ...to, duration: 0.7, ease: 'expo.out' });
  }
  // ---- on to the next (dir 1) or previous (-1) picture of the gallery,
  // as a strip: this one slides off to the side while the next slides in
  // from the other, both whole, side by side (no fading through each other).
  // The next waits until it's loaded and decoded (briefly at most), so it
  // never arrives blank; its neighbours load ahead. dragged: how far a
  // finger had already pulled this one (when there's no GSAP); swiped: on the move already (a
  // swipe), so it eases out rather than in and out. ----
  let leaving = [];  // pictures still sliding away
  // The page behind stays exactly as it was while moving through the
  // gallery (the picture first opened still the one missing from it), so
  // the blurred page under the veil doesn't change tone with each picture.
  // The swap waits for closing.
  let held = null;
  let waitingFor = null; // the next picture, until it's ready
  const ready = (media, ms) => Promise.race([
    media.tagName === 'VIDEO'
      ? new Promise((r) => { if (media.readyState >= 2) r(); else media.addEventListener('loadeddata', r, { once: true }); })
      : (media.decode ? media.decode().catch(() => {}) : new Promise((r) => { if (media.complete) r(); else media.addEventListener('load', r, { once: true }); })),
    new Promise((r) => setTimeout(r, ms)),
  ]);
  const warmed = new Set();
  function warmAround(g) {
    const n = g.count();
    [1, -1].forEach((d) => {
      const o = g.at((((g.index + d) % n) + n) % n);
      if (!o || !o.src || warmed.has(o.src) || isVideo(o.src)) return;
      warmed.add(o.src);
      const im = new Image();
      im.decoding = 'async';
      im.src = o.src;
      if (im.decode) im.decode().catch(() => {});
    });
  }
  function finishLeaving() {
    leaving.forEach((el) => {
      if (window.gsap) gsap.killTweensOf(el);
      if (el.tagName === 'VIDEO') el.pause();
      el.remove();
    });
    leaving = [];
  }
  function step(dir, dragged = 0, swiped = false) {
    const g = cur && cur.gallery;
    if (!g || isFull() || waitingFor) return false;
    const n = g.count();
    if (n < 2) return false;
    const index = (((g.index + dir) % n) + n) % n;
    const next = g.at(index);
    if (!next || !next.from || !next.src) return false;
    finishLeaving(); // a quick second press: the last move ends at once
    endFilm();
    const old = cur.media;
    if (window.gsap) gsap.killTweensOf(old);
    const from = window.gsap ? Number(gsap.getProperty(old, 'x')) || 0 : dragged; // where it is now (a finger, or still arriving)
    const oldRect = cur.to;
    g.index = index;
    const ratio = ratioOf(next.from, next.size);
    const media = makeMedia(next);
    // Held see-through, not hidden, until it's ready: phones won't start a
    // video that's hidden.
    media.style.opacity = '0';
    box.insertBefore(media, bar);
    const to = fitRect(ratio);
    place(media, to);
    cur = { media, from: next.from, ratio, at: performance.now(), to, src: next.src, film: false, gallery: g };
    videoSound.claim('viewer', media.tagName === 'VIDEO' ? media : null);
    leaving.push(old);
    warmAround(g);
    waitingFor = media;
    ready(media, 450).then(() => {
      if (waitingFor === media) waitingFor = null;
      if (!leaving.includes(old)) return; // closed meanwhile
      media.style.opacity = '';
      if (media.tagName === 'VIDEO' && media.paused && !prefersReducedMotion && cur && cur.media === media && !cur.film) playOn(media); // in case it was refused before it showed
      if (!motion) { finishLeaving(); return; }
      // Far enough that both leave / enter the screen whole.
      const D = window.innerWidth / 2 + Math.max(oldRect.width, to.width) / 2 + 24;
      const ease = swiped ? 'power3.out' : 'power3.inOut';
      const duration = swiped ? 0.6 : 0.7;
      gsap.fromTo(old, { x: from }, { x: from - dir * D, duration, ease, onComplete: finishLeaving });
      gsap.fromTo(media, { x: from + dir * D, autoAlpha: 1 }, { x: 0, duration, ease });
    });
    return true;
  }
  // Scrolls the page under the veil (whatever holds el) so el shows.
  function reveal(el) {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) {
        const r = el.getBoundingClientRect();
        const pr = p.getBoundingClientRect();
        if (r.top < pr.top) p.scrollTop += r.top - pr.top - 10;
        else if (r.bottom > pr.bottom) p.scrollTop += Math.min(r.bottom - pr.bottom + 10, r.top - pr.top - 10);
        return;
      }
    }
  }
  const onScreen = (r) => r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;

  // ---- a film enlarged: it plays from the start (or where it was left),
  // with its controls along its foot ----
  let ticking = 0;
  let idleTimer = 0;
  function startFilm(src) {
    const media = cur.media;
    cur.film = true;
    media.loop = false;
    try { media.currentTime = resume.get(src) || 0; } catch {}
    const pr = media.play(); if (pr) pr.catch(() => {}); // asked for with PLAY, so even with reduced motion
    track.setAttribute('aria-valuemax', String(Math.round(media.duration)));
    ['play', 'pause', 'ended'].forEach((ev) => media.addEventListener(ev, onState));
    fullBtn.hidden = !canFullBox && !media.webkitEnterFullscreen;
    placeBar(cur.to);
    syncBar();
    bar.hidden = false;
    // Once it has grown to its place.
    const wait = motion ? Math.max(0, 0.6 - (performance.now() - cur.at) / 1000) : 0;
    if (motion) gsap.fromTo(bar, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, delay: wait, ease: 'power2.out' });
    else gsap.set(bar, { autoAlpha: 1 });
    onState();
  }
  function placeBar(r) {
    const inset = phone.matches ? 8 : 15;
    Object.assign(bar.style, {
      left: `${r.left + inset}px`,
      width: `${r.width - inset * 2}px`,
      bottom: `${window.innerHeight - (r.top + r.height) + inset}px`,
    });
  }
  function syncBar() {
    if (!cur || !cur.film) return;
    const v = cur.media;
    const d = v.duration || 0;
    fill.style.transform = `scaleX(${d ? Math.min(1, v.currentTime / d) : 0})`;
    timeEl.textContent = `${clockOf(v.currentTime)} / ${clockOf(d)}`;
    track.setAttribute('aria-valuenow', String(Math.round(v.currentTime)));
    track.setAttribute('aria-valuetext', clockOf(v.currentTime));
  }
  function tick() {
    ticking = 0;
    syncBar();
    if (cur && cur.film && !cur.media.paused) ticking = requestAnimationFrame(tick);
  }
  function onState() {
    if (!cur || !cur.film) return;
    const paused = cur.media.paused;
    toggleBtn.textContent = paused ? 'Play' : 'Pause';
    toggleBtn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    if (cur.media.ended) resume.delete(cur.src);
    if (!paused && !ticking) ticking = requestAnimationFrame(tick);
    syncBar();
    wake();
  }
  function togglePlay() {
    if (!cur || !cur.film) return;
    const v = cur.media;
    if (v.paused) { const pr = v.play(); if (pr) pr.catch(() => {}); } else v.pause();
  }
  function seekTo(t) {
    if (!cur || !cur.film) return;
    const v = cur.media;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, t));
    syncBar();
    wake();
  }
  // The controls show while the pointer moves (or the film is paused) and
  // fade away after a moment of stillness while it plays.
  function wake() {
    if (!cur || !cur.film) return;
    clearTimeout(idleTimer);
    bar.classList.remove('is-idle');
    box.classList.remove('is-idle');
    if (!cur.media.paused && !dragging) {
      idleTimer = setTimeout(() => {
        if (!cur || !cur.film || cur.media.paused || dragging || bar.contains(document.activeElement) && document.activeElement !== toggleBtn) return;
        bar.classList.add('is-idle');
        box.classList.add('is-idle');
        cursorTag.hide();
      }, FILM.idle);
    }
  }
  let dragging = false;
  const timeAt = (e) => {
    const r = track.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (cur.media.duration || 0);
  };
  track.addEventListener('pointerdown', (e) => {
    if (!cur || !cur.film) return;
    e.preventDefault();
    dragging = true;
    track.classList.add('is-dragging');
    try { track.setPointerCapture(e.pointerId); } catch {}
    seekTo(timeAt(e));
  });
  track.addEventListener('pointermove', (e) => { if (dragging && cur) seekTo(timeAt(e)); });
  const endDrag = () => { if (!dragging) return; dragging = false; track.classList.remove('is-dragging'); wake(); };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  track.addEventListener('lostpointercapture', endDrag);
  toggleBtn.addEventListener('click', () => togglePlay());
  fullBtn.addEventListener('click', () => { toggleFull(); wake(); });
  // Clicks on the controls stay with them (a click elsewhere closes).
  bar.addEventListener('click', (e) => e.stopPropagation());
  bar.addEventListener('pointermove', (e) => { e.stopPropagation(); cursorTag.hide(); wake(); });
  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); step(1); });
  prevBtn.addEventListener('pointermove', (e) => { e.stopPropagation(); cursorTag.hide(); });
  nextBtn.addEventListener('pointermove', (e) => { e.stopPropagation(); cursorTag.hide(); });
  function endFilm() {
    if (!cur || !cur.film) return;
    const v = cur.media;
    ['play', 'pause', 'ended'].forEach((ev) => v.removeEventListener(ev, onState));
    if (!v.ended && v.currentTime > 1) resume.set(cur.src, v.currentTime); else resume.delete(cur.src);
    cancelAnimationFrame(ticking);
    ticking = 0;
    clearTimeout(idleTimer);
    dragging = false;
    box.classList.remove('is-idle');
    bar.classList.remove('is-idle');
    if (window.gsap) {
      gsap.killTweensOf(bar);
      gsap.to(bar, { autoAlpha: 0, duration: 0.2, ease: 'power2.out', onComplete: () => { if (!cur || !cur.film) bar.hidden = true; } });
    } else bar.hidden = true;
  }

  function close(instant) {
    if (!cur) { if (instant && finishClose) finishClose(); return; }
    // Out of full screen first, so it shrinks back into its place on the page.
    if (isFull()) {
      const was = cur;
      exitFull().then(() => requestAnimationFrame(() => { if (cur === was) close(instant); }));
      return;
    }
    endFilm();
    finishLeaving();
    waitingFor = null;
    const { media, from } = cur;
    cur = null;
    media.style.opacity = '';
    if (held && held !== from) { held.style.visibility = ''; from.style.visibility = 'hidden'; }
    held = null;
    // Its place on the page brought into view (under the veil, just before
    // it fades), so it shrinks back to where it belongs.
    reveal(from);
    cursorTag.hide();
    videoSound.claim('viewer', null); // fades out as it shrinks back
    const done = () => {
      finishClose = null;
      if (window.gsap) gsap.killTweensOf([media, veilBg]);
      if (media.tagName === 'VIDEO') media.pause();
      media.remove();
      box.hidden = true;
      from.style.visibility = '';
    };
    finishClose = done;
    if (instant || !motion) { done(); return; }
    gsap.killTweensOf(media);
    gsap.to(veilBg, { autoAlpha: 0, duration: 0.45, ease: 'power2.out' });
    const home = from.getBoundingClientRect();
    // Its place out of sight (the Journal's strip doesn't follow along):
    // it just fades away.
    if (!onScreen(home)) { gsap.to(media, { autoAlpha: 0, scale: 0.96, x: 0, duration: 0.4, ease: 'power2.out', onComplete: done }); return; }
    gsap.to(media, { ...rectOf(home), x: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out', onComplete: done });
  }
  // (Not the click that follows the very tap that opened it.)
  // A click on a film plays or pauses it (a tap first brings back its
  // hidden controls).
  box.addEventListener('click', (e) => {
    if (!cur || performance.now() - cur.at <= 350 || performance.now() - swipedAt < 400) return;
    if (cur.film && e.target === cur.media) {
      if (box.classList.contains('is-idle') && !canHover) { wake(); return; }
      togglePlay();
      if (canHover) cursorTag.update(e, cur.media.paused ? 'Play' : 'Pause');
      return;
    }
    close();
  });
  box.addEventListener('pointermove', (e) => {
    if (cur && cur.film) wake();
    if (e.pointerType === 'touch') return;
    if (cur && cur.film && e.target === cur.media) cursorTag.update(e, cur.media.paused ? 'Play' : 'Pause');
    else cursorTag.update(e, 'Close');
  });
  box.addEventListener('pointerleave', () => cursorTag.hide());
  // Escape closes the picture only (caught first, so it doesn't also leave the page).
  // A film: Space plays or pauses it, the arrows skip back or on.
  window.addEventListener('keydown', (e) => {
    if (!cur) return;
    // The arrows: the next or previous picture (in a film they skip instead).
    if (!cur.film && cur.gallery && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!e.repeat || performance.now() - cur.at > 300) step(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (cur.film && (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'f' || e.key === 'F')) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.key === 'f' || e.key === 'F') { toggleFull(); wake(); }
      else if (e.key === ' ') { if (document.activeElement !== toggleBtn && document.activeElement !== fullBtn) togglePlay(); }
      else seekTo(cur.media.currentTime + (e.key === 'ArrowRight' ? FILM.skip : -FILM.skip));
      return;
    }
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    close();
  }, true);
  const refit = () => {
    if (!cur) return;
    if (window.gsap) gsap.killTweensOf(cur.media);
    cur.to = fitRect(cur.ratio);
    place(cur.media, cur.to);
    if (cur.film) placeBar(cur.to);
  };
  window.addEventListener('resize', refit);

  // A sideways trackpad swipe: one picture per swipe. The swipe's own
  // after-glide keeps sending smaller and smaller moves; those are let
  // pass, until a fresh, stronger push (a new swipe) or a pause.
  let swipeAcc = 0;
  let swipeLocked = false;
  let swipeAt = 0;
  let swipeMag = 0;
  let swipeQuiet = 0;
  box.addEventListener('wheel', (e) => {
    if (!cur || e.ctrlKey) return;
    e.preventDefault(); // the page underneath stays put (and the browser's back-swipe doesn't fire)
    if (!cur.gallery || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const dx = e.deltaX * (e.deltaMode === 1 ? 16 : 1);
    const now = performance.now();
    const mag = Math.abs(dx);
    if (swipeLocked && now - swipeAt > 250 && mag > swipeMag * 1.6 && mag > 8) swipeLocked = false;
    swipeMag = mag;
    clearTimeout(swipeQuiet);
    swipeQuiet = setTimeout(() => { swipeLocked = false; swipeAcc = 0; }, 160);
    if (swipeLocked) return;
    if (Math.sign(dx) !== Math.sign(swipeAcc)) swipeAcc = 0;
    swipeAcc += dx;
    if (Math.abs(swipeAcc) < 40) return;
    step(swipeAcc > 0 ? 1 : -1, 0, true);
    swipeAcc = 0;
    swipeLocked = true;
    swipeAt = now;
  }, { passive: false });

  // A finger: the picture follows it sideways; let go far or fast enough and
  // the next one comes in, else it settles back. (A tap still closes.)
  let touch = null;
  let swipedAt = 0;
  box.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !cur || !cur.gallery || touch || bar.contains(e.target) || prevBtn.contains(e.target) || nextBtn.contains(e.target)) return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false, t: performance.now(), vx: 0 };
  });
  box.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerId !== touch.id || !cur) return;
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    if (!touch.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      touch.on = true;
      try { box.setPointerCapture(e.pointerId); } catch {}
      if (window.gsap) gsap.killTweensOf(cur.media);
    }
    const now = performance.now();
    touch.vx = (dx - touch.dx) / Math.max(1, now - touch.t);
    touch.t = now;
    touch.dx = dx;
    cur.media.style.transform = `translateX(${dx}px)`;
    if (window.gsap) gsap.set(cur.media, { x: dx });
  });
  const letGo = (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    const t = touch;
    touch = null;
    if (!t.on || !cur) return;
    swipedAt = performance.now();
    const far = Math.abs(t.dx) > Math.min(90, window.innerWidth * 0.2);
    const flick = Math.abs(t.vx) > 0.45 && Math.abs(t.dx) > 25 && Math.sign(t.vx) === Math.sign(t.dx);
    if (e.type === 'pointerup' && (far || flick) && step(t.dx < 0 ? 1 : -1, t.dx, true)) return;
    if (window.gsap) gsap.to(cur.media, { x: 0, duration: 0.45, ease: 'expo.out' });
    else cur.media.style.transform = '';
  };
  box.addEventListener('pointerup', letGo);
  box.addEventListener('pointercancel', letGo);

  // Into or out of full screen: edge to edge, or back to its margins.
  const onFullChange = () => {
    const full = isFull();
    box.classList.toggle('is-full', full);
    fullBtn.setAttribute('aria-label', full ? 'Exit full screen' : 'Full screen');
    refit();
    if (cur && cur.film) wake();
  };
  document.addEventListener('fullscreenchange', onFullChange);
  document.addEventListener('webkitfullscreenchange', onFullChange);
  return {
    open,
    close,
    get isOpen() { return !!cur; },
    contains: (el) => box.contains(el),
  };
}

/* ---- laboratory page -------------------------------------------------------
   Personal and experimental single shots (Figma 134:54), at /journal: a strip
   of portrait frames standing on the bottom of the panel, over the large
   LABORATORY title. Heights follow the design's rhythm — tall, short, mid,
   short, tallest, short — each frame the same portrait shape, the image
   cropped to fill it. The strip slides sideways and loops for ever: the
   wheel (anywhere on the page), a drag or swipe (with a little momentum),
   or the arrow keys. It eases towards where it's sent, so every input
   glides. "Drag" follows the pointer over it. Shown and animated by
   setupProjectView. */

const LAB = {
  frame: 310.517 / 376.038,                // a shot's width / height until its own is known (Figma)
  maxWidth: 0.85,                          // of the strip's width, at most (very wide shots shrink)
  heights: [0.69, 0.439, 0.588, 0.439, 0.744, 0.439], // of the strip's height, repeating (591.5, 376, 504, 376, 638, 376 of 857)
  gap: 5,                                  // px between shots
  ease: 0.09,                              // share of the remaining way covered per frame
  momentum: 260,                           // ms of release speed carried on after a drag
  start: 0.37,                             // the first shot starts this much cut off at the left (Figma)
  glide: 520,                              // px the strip glides in from on arrival
  desktopScale: 1.05,                      // shots 5% larger on desktop
  phoneScale: 1.3,                         // and 30% larger on phones (no title above them there)
};

// The feed's columns (setupLabView): which shots go in which column so the
// columns end as nearly level as they can, every shot keeping its shape.
// `hs` are the shots' heights at the column width. First each shot goes to
// the shortest column, in order (so they read left to right, top down);
// then shots are moved or swapped between columns while that brings the
// shortest and tallest closer, tried again from a few shuffled starts (the
// same ones every time, so the feed is always laid out alike). The first
// third keep their places, so the top of the feed stays in order. Each
// column lists its shots in order.
function balanceColumns(hs, n, gap) {
  const m = hs.length;
  const keep = Math.ceil(m / 3);
  const at = new Array(m); // the column of each shot
  const sum = new Array(n).fill(0);
  hs.forEach((h, i) => {
    let c = 0;
    for (let k = 1; k < n; k++) if (sum[k] < sum[c] - 1) c = k;
    at[i] = c;
    sum[c] += h + gap;
  });
  // Level first; then, between equally level, columns closer together.
  const cost = (s) => {
    const min = Math.min(...s);
    return (Math.max(...s) - min) * 1e6 + s.reduce((a, x) => a + (x - min) * (x - min), 0) / 1e3;
  };
  // The best single move or swap, made until none helps.
  function improve(where, s) {
    let best = cost(s);
    for (let round = 0; round < 300; round++) {
      let pick = null;
      for (let i = keep; i < m; i++) {
        const a = where[i];
        for (let b = 0; b < n; b++) {
          if (b === a) continue;
          s[a] -= hs[i] + gap; s[b] += hs[i] + gap;
          const c1 = cost(s);
          if (c1 < best - 1e-6) { best = c1; pick = [i, b, -1]; }
          s[a] += hs[i] + gap; s[b] -= hs[i] + gap;
        }
        for (let j = i + 1; j < m; j++) {
          const b = where[j];
          if (b === a || hs[i] === hs[j]) continue;
          s[a] += hs[j] - hs[i]; s[b] += hs[i] - hs[j];
          const c2 = cost(s);
          if (c2 < best - 1e-6) { best = c2; pick = [i, b, j]; }
          s[a] -= hs[j] - hs[i]; s[b] -= hs[i] - hs[j];
        }
      }
      if (!pick) break;
      const [i, b, j] = pick;
      const a = where[i];
      s[a] -= hs[i] + gap; s[b] += hs[i] + gap; where[i] = b;
      if (j >= 0) { s[b] -= hs[j] + gap; s[a] += hs[j] + gap; where[j] = a; }
    }
    return best;
  }
  let bestAt = at.slice();
  let bestSum = sum.slice();
  let bestCost = improve(bestAt, bestSum);
  let seed = 7;
  const rand = (k) => { seed = (seed * 16807) % 2147483647; return seed % k; };
  for (let start = 0; start < 40 && m > keep; start++) {
    const where = bestAt.slice();
    const s = bestSum.slice();
    for (let k = 0; k < 4; k++) {
      const i = keep + rand(m - keep);
      const b = rand(n);
      s[where[i]] -= hs[i] + gap; s[b] += hs[i] + gap; where[i] = b;
    }
    const c = improve(where, s);
    if (c < bestCost - 1e-6) { bestCost = c; bestAt = where; bestSum = s; }
  }
  const cols = Array.from({ length: n }, () => []);
  bestAt.forEach((c, i) => cols[c].push(i)); // in order, top down
  return cols;
}

function setupLabView(shots) {
  const view = document.getElementById('labView');
  if (!view) return null;
  const track = view.querySelector('.lab-view__track');
  const panel = view.querySelector('.lab-view__panel');
  const title = view.querySelector('.lab-view__title');
  const footer = view.querySelector('.lab-view__footer');
  const list = shots.filter((sh) => sh && sh.src);
  // Each shot keeps its own proportions (width / height): saved by the
  // admin, else measured when the file arrives (then the strip re-lays out).
  const ratios = list.map((sh) => (sh.w > 0 && sh.h > 0 ? sh.w / sh.h : 0));
  let relayout = 0;
  function measured(el) {
    const i = Number(el.dataset.shot);
    const w = el.naturalWidth || el.videoWidth;
    const h = el.naturalHeight || el.videoHeight;
    if (!w || !h || Number.isNaN(i)) return;
    const r = w / h;
    if (ratios[i] && Math.abs(ratios[i] - r) / r < 0.01) return;
    ratios[i] = r;
    if (!relayout) relayout = requestAnimationFrame(() => { relayout = 0; build(); layoutGrid(); });
  }
  let items = [];   // { el, img, x, w }, in strip order
  let loop = 0;     // the length of one full turn of the strip
  let pos = 0;      // where the strip is drawn
  let target = 0;   // where it's heading
  let raf = 0;
  let lastT = 0;
  let active = false;
  let loading = false;

  const mod = (a, n) => ((a % n) + n) % n;

  // Lays the shots out for the strip's current size: enough copies of the
  // list to fill the width with room to spare, so the loop never shows a
  // gap; an even count, so the tall / short rhythm runs on across the seam.
  function build() {
    const W = track.clientWidth;
    // The heights are shares of the strip's height — or, on tall narrow
    // screens (phones), of a little more than its width, so the tallest
    // shot takes about 70% of the width rather than all of it.
    const H = Math.round(Math.min(track.clientHeight, W * 1.15));
    if (!H || !W || !list.length) return;
    view.style.setProperty('--lab-strip', `${H}px`); // places the title above it
    const scale = window.matchMedia('(max-width: 820px)').matches ? LAB.phoneScale : LAB.desktopScale;
    // Heights follow the tall / short rhythm; widths follow each shot's
    // proportions (a very wide one is shrunk to fit the strip's width).
    const sizes = (n) => Array.from({ length: n }, (_, j) => {
      const r = ratios[j % list.length] || LAB.frame;
      let h = Math.round(H * LAB.heights[j % LAB.heights.length] * scale);
      let w = Math.round(h * r);
      if (w > W * LAB.maxWidth) { w = Math.round(W * LAB.maxWidth); h = Math.round(w / r); }
      return { h, w };
    });
    const turn = (sz) => sz.reduce((sum, s) => sum + s.w + LAB.gap, 0);
    const widest = (sz) => Math.max(...sz.map((s) => s.w));
    let count = list.length;
    for (let sz = sizes(count); turn(sz) < W + 2 * widest(sz) || count % 2; sz = sizes(count)) count += list.length;
    const sz = sizes(count);

    if (items.length !== count) {
      waiting.clear(); // new elements: nothing held
      const frag = document.createDocumentFragment();
      items = sz.map((_, j) => {
        const shot = list[j % list.length];
        const el = document.createElement('figure');
        el.className = 'lab-shot';
        // A photo or a video (makeThumb); videos play silently while on
        // screen. Filled in once loading starts (load).
        const img = makeThumb(shot.src);
        img.dataset.alt = j < list.length ? (shot.alt || '') : ''; // the copies are decoration
        if (j >= list.length) el.setAttribute('aria-hidden', 'true');
        img.draggable = false;
        // The lighter copy for this screen when there is one (tools/media.mjs:
        // sm on phones, web on desktop), else the original.
        img.dataset.want = (window.matchMedia('(max-width: 820px)').matches && shot.sm) || shot.web || shot.src;
        img.dataset.shot = String(j % list.length);
        el.appendChild(img);
        frag.appendChild(el);
        return { el, img, x: 0, w: 0 };
      });
      track.replaceChildren(frag);
    }
    let x = 0;
    items.forEach((it, j) => {
      it.x = x;
      it.w = sz[j].w;
      it.el.style.width = `${sz[j].w}px`;
      it.el.style.height = `${sz[j].h}px`;
      x += sz[j].w + LAB.gap;
    });
    loop = x;
    if (phone.matches && !dragging) { target = snapped(target); wake(); }
    draw();
  }

  function load(img) {
    if (feedOnly()) return; // the strip isn't shown: nothing to fetch for it
    if (!img.dataset.src) setThumb(img, img.dataset.want, img.dataset.alt, () => measured(img));
  }
  // Lets the shots load: each only once it's on screen or within a screen's
  // width of it (draw), so a phone isn't fetching every video at once.
  function ready() {
    loading = true;
    if (active) draw();
  }

  // Each shot sits at its place in the strip plus the strip's offset,
  // wrapped round: off the left edge, it comes back in at the right.
  // On phones (no hover to bring out the colour), the shot nearest the
  // middle of the strip is shown in colour (.is-centre).
  const phone = window.matchMedia('(max-width: 820px)');
  // Phones show the feed only (no strip, no switching).
  const feedOnly = () => phone.matches && !!view.querySelector('.lab-view__grid');
  let centred = null;
  function draw() {
    if (!loop) return;
    const mid = track.clientWidth / 2;
    let best = null;
    let bestD = Infinity;
    let due = null;
    items.forEach((it) => {
      const x = mod(it.x + pos + it.w, loop) - it.w;
      it.el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      const d = Math.abs(x + it.w / 2 - mid);
      if (d < bestD) { bestD = d; best = it; }
      if (waiting.size && waiting.has(it) && x < mid * 2 - 40 && x + it.w > 40) (due || (due = [])).push({ it, x });
      if (loading && !it.img.dataset.src && x < mid * 4 && x + it.w > -mid * 2) load(it.img); // near the screen
    });
    if (due) arrive(due);
    const want = phone.matches ? best : null;
    if (want !== centred) {
      if (centred) centred.el.classList.remove('is-centre');
      if (want) want.el.classList.add('is-centre');
      centred = want;
    }
  }

  // Phones: the strip always comes to rest with one shot centred — the
  // place `t` is heading for, moved to the nearest such rest.
  function snapped(t) {
    if (!phone.matches || !loop) return t;
    const mid = track.clientWidth / 2;
    let bestD = Infinity;
    items.forEach((it) => {
      const x = mod(it.x + t + it.w, loop) - it.w;
      const d = mid - (x + it.w / 2);
      if (Math.abs(d) < Math.abs(bestD)) bestD = d;
    });
    return Number.isFinite(bestD) ? t + bestD : t;
  }

  // ---- shots settle as they arrive ----
  // Like the Works cards (WORKS_INTRO): a shot waiting to arrive is hidden,
  // slightly zoomed in and blurred (styles.css, .lab-shot.is-arriving), and
  // settling eases it back — fading in, easing down to its size, coming into
  // focus — once its picture has loaded. The shots on screen settle one
  // after another as the page opens; the rest as the strip brings them in.
  const waiting = new Set();
  let visit = 0;
  function holdShot(it) {
    it.el.classList.add('is-arriving');
    gsap.set(it.el, { autoAlpha: 0 });
    gsap.set(it.img, { scale: WORKS_INTRO.zoom, '--intro-blur': `${WORKS_INTRO.blur}px` });
  }
  function settleShot(t, it) {
    const I = WORKS_INTRO;
    t.to(it.el, { autoAlpha: 1, duration: I.fade, ease: 'power2.out' }, 0);
    t.to(it.img, { scale: 1, duration: I.settle, ease: 'expo.out' }, 0);
    t.to(it.img, { '--intro-blur': '0px', duration: I.focus, ease: 'power2.out' }, 0);
    t.call(() => {
      gsap.set(it.el, { clearProps: 'opacity,visibility' }); // (its transform is the strip's)
      gsap.set(it.img, { clearProps: 'transform' });
      it.img.style.removeProperty('--intro-blur');
      it.el.classList.remove('is-arriving');
    }, null, I.settle);
  }
  // Settles the given shots ({ it, x }) left to right, a beat apart.
  function arrive(due, delay = 0) {
    const from = performance.now();
    const v = visit;
    due.sort((a, b) => a.x - b.x).forEach(({ it }, k) => {
      waiting.delete(it);
      settleWhenReady(it.img, from, delay + WORKS_INTRO.picStagger * k, (t) => settleShot(t, it), () => v === visit);
    });
  }

  function tick(t) {
    const dt = lastT ? Math.min(64, t - lastT) : 16.7;
    lastT = t;
    if (!dragging) pos += (target - pos) * (1 - Math.pow(1 - LAB.ease, dt / 16.7));
    if (!dragging && Math.abs(target - pos) < 0.05) pos = target;
    draw();
    if (dragging || pos !== target) raf = requestAnimationFrame(tick);
    else { raf = 0; lastT = 0; }
  }
  function wake() {
    if (prefersReducedMotion) { pos = target; draw(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  const step = () => (items[0] ? items[0].w * 0.75 + LAB.gap : 300); // an average shot

  // The wheel, anywhere on the page while the Laboratory shows.
  window.addEventListener('wheel', (e) => {
    if (!active || e.ctrlKey) return;
    if (mediaViewer.isOpen) { e.preventDefault(); return; } // a shot is open: the strip stays put
    const menu = e.target instanceof Element && e.target.closest('.menu-panel');
    if (menu) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    // Feed view: the grid scrolls as a page does (the wheel outside it
    // scrolls it too).
    if (feed) {
      if (!(e.target instanceof Element && grid.contains(e.target))) { smoothScrollBy(grid, e.deltaY * unit); e.preventDefault(); }
      return;
    }
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
    target -= d;
    wake();
    e.preventDefault();
  }, { passive: false });

  // Drag / swipe, with the release speed carried on a little.
  let dragging = false;
  let dragId = null;
  let startX = 0;
  let startPos = 0;
  let lastX = 0;
  let lastMoveT = 0;
  let speed = 0; // px per ms
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragId = e.pointerId;
    startX = lastX = e.clientX;
    startPos = pos;
    lastMoveT = performance.now();
    speed = 0;
  });
  track.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId) return;
    if (!dragging) {
      if (Math.abs(e.clientX - startX) < 4) return;
      dragging = true;
      try { track.setPointerCapture(e.pointerId); } catch {} // keeps the drag when the pointer leaves the strip
      track.classList.add('is-dragging');
      wake();
    }
    const now = performance.now();
    const dt = Math.max(1, now - lastMoveT);
    speed = speed * 0.6 + ((e.clientX - lastX) / dt) * 0.4;
    lastX = e.clientX;
    lastMoveT = now;
    pos = target = startPos + (e.clientX - startX);
  });
  const release = (e) => {
    if (e.pointerId !== dragId) return;
    dragId = null;
    if (!dragging) {
      // A tap or click, not a drag: open the shot.
      if (e.type === 'pointerup') {
        const el = e.target instanceof Element && e.target.closest('.lab-shot');
        const it = el && items.find((x) => x.el === el);
        if (it) openShot(it);
      }
      return;
    }
    dragging = false;
    justDragged = true; // the click that ends a drag doesn't switch the view
    setTimeout(() => { justDragged = false; }, 0);
    track.classList.remove('is-dragging');
    if (performance.now() - lastMoveT < 80) target = pos + speed * LAB.momentum; // flicked, not held still
    target = snapped(target); // phones: to rest with a shot centred
    wake();
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);

  // Arrow keys, while the Laboratory shows (not while typing anywhere).
  document.addEventListener('keydown', (e) => {
    if (!active || feed || mediaViewer.isOpen || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable]')) return;
    target += e.key === 'ArrowLeft' ? step() : -step();
    wake();
    e.preventDefault();
  });

  // Left / right navigation buttons for moving images horizontally in Journal.
  const prevArrow = view.querySelector('#labPrev');
  const nextArrow = view.querySelector('#labNext');
  const nudgeStrip = (dir) => {
    if (!active || feed || mediaViewer.isOpen) return;
    target = snapped(target + dir * step());
    wake();
  };
  if (prevArrow) prevArrow.addEventListener('click', (e) => { e.stopPropagation(); nudgeStrip(1); });
  if (nextArrow) nextArrow.addEventListener('click', (e) => { e.stopPropagation(); nudgeStrip(-1); });

  new ResizeObserver(() => { if (active) build(); }).observe(track);

  // ---- feed view (desktop) ----
  // "Feed view" follows the pointer on the page (anywhere but a shot); a
  // click there swaps the strip for every shot in a masonry grid that
  // scrolls, the line about the page fading away. Then "Slider view" (and a
  // click) brings the strip back. Shots open large from either.
  const grid = view.querySelector('.lab-view__grid');
  smoothScroll(grid);
  const gridInner = grid && grid.querySelector('.lab-view__grid-inner');
  const bar = view.querySelector('.lab-view__bar');
  let feed = false;
  let feedTl = null;
  let feedVisit = 0;
  let justDragged = false;
  let toTop = false; // a new visit: the feed starts from its top
  let tiles = []; // { el, img }, one per shot, in order
  const feedable = () => canHover && !phone.matches && !!grid; // desktop: either view
  const columns = (W) => (W >= 1500 ? 5 : W >= 1050 ? 4 : W >= 600 ? 3 : 2);

  // Each tile loads once it's near the grid's visible part.
  const nearGrid = grid && 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      nearGrid.unobserve(en.target);
      const t = tiles.find((x) => x.el === en.target);
      if (t) loadTile(t);
    }), { root: grid, rootMargin: '600px 0px' })
    : null;
  function loadTile(t) {
    if (!t.img.dataset.src) setThumb(t.img, t.img.dataset.want, t.img.dataset.alt, () => measured(t.img));
  }

  // Every shot at the column width, in columns ending as level as they can
  // (balanceColumns).
  function layoutGrid() {
    if (!grid || grid.hidden) return;
    if (bar) view.style.setProperty('--lab-bar', `${bar.offsetHeight}px`);
    if (tiles.length !== list.length) {
      tiles = list.map((shot, i) => {
        const el = document.createElement('figure');
        el.className = 'lab-shot lab-tile';
        const img = makeThumb(shot.src);
        img.draggable = false;
        img.dataset.alt = shot.alt || '';
        img.dataset.want = (phone.matches && shot.sm) || shot.web || shot.src;
        img.dataset.shot = String(i);
        el.appendChild(img);
        return { el, img };
      });
      gridInner.replaceChildren(...tiles.map((t) => t.el));
      tiles.forEach((t) => (nearGrid ? nearGrid.observe(t.el) : loadTile(t)));
    }
    const W = gridInner.clientWidth;
    if (!W) return;
    const n = columns(W);
    const colW = (W - LAB.gap * (n - 1)) / n;
    const hs = tiles.map((t, i) => Math.round(colW / (ratios[i] || LAB.frame)));
    const cols = balanceColumns(hs, n, LAB.gap);
    let tallest = 0;
    cols.forEach((col, c) => {
      const left = Math.round((colW + LAB.gap) * c);
      const width = Math.round((colW + LAB.gap) * (c + 1) - LAB.gap) - left;
      let top = 0;
      col.forEach((i) => {
        const s = tiles[i].el.style;
        s.left = `${left}px`;
        s.top = `${top}px`;
        s.width = `${width}px`;
        s.height = `${hs[i]}px`;
        top += hs[i] + LAB.gap;
      });
      tallest = Math.max(tallest, top - LAB.gap);
    });
    gridInner.style.height = `${Math.max(0, tallest)}px`;
  }
  // A window made narrower or wider: phones' feed-only, or back to the strip.
  if (grid) new ResizeObserver(() => {
    if (feed) { if (feedable() || feedOnly()) layoutGrid(); else setFeed(false, true); }
    else if (active && feedOnly()) setFeed(true, true);
  }).observe(grid.parentElement);

  // The tiles in the grid's first screen, starting to load.
  function firstTiles() {
    const H = grid.clientHeight;
    const first = tiles.filter((t) => t.el.offsetTop < H);
    first.forEach(loadTile);
    return first;
  }
  // Held like the strip's shots, but see-through rather than hidden, so a
  // tile still counts as under the pointer (its tag and click) while it
  // settles.
  function holdTiles(few) {
    few.forEach((t) => {
      t.el.classList.add('is-arriving');
      gsap.set(t.el, { opacity: 0 });
      gsap.set(t.img, { scale: WORKS_INTRO.zoom, '--intro-blur': `${WORKS_INTRO.blur}px` });
    });
  }
  // …then settling one after another, top down, from `delay` seconds.
  function settleTiles(few, delay, stagger) {
    const v = feedVisit;
    const from = performance.now();
    few.sort((a, b) => a.el.offsetTop - b.el.offsetTop || a.el.offsetLeft - b.el.offsetLeft).forEach((t, k) => {
      settleWhenReady(t.img, from, delay + WORKS_INTRO.picStagger * stagger * k, (tl) => settleShot(tl, t), () => v === feedVisit && feed);
    });
  }

  // Into the feed: the line and the strip fade out, then the tiles on
  // screen settle in one after another (as the strip's shots do). Out: the
  // grid fades and the strip and the line come back.
  function setFeed(on, instant) {
    if (on === feed || !grid) return;
    feed = on;
    feedVisit++;
    if (feedTl) { feedTl.progress(1).kill(); feedTl = null; }
    const animate = !instant && !!window.gsap && !prefersReducedMotion;
    if (on) {
      grid.hidden = false;
      grid.scrollTop = 0;
      layoutGrid();
      const first = firstTiles();
      if (!animate) { view.classList.add('is-feed'); return; }
      holdTiles(first);
      feedTl = gsap.timeline();
      feedTl.to(title, { autoAlpha: 0, y: -24, duration: 0.45, ease: 'power2.out' }, 0);
      feedTl.to(track, { autoAlpha: 0, duration: 0.35, ease: 'power2.out' }, 0);
      feedTl.call(() => { view.classList.add('is-feed'); gsap.set([title, track], { clearProps: 'opacity,visibility,transform' }); });
      settleTiles(first, 0.2, 0.6);
    } else {
      view.classList.remove('is-feed');
      const done = () => {
        grid.hidden = true;
        // Any tile still settling is shown as it is (its place stays).
        tiles.forEach((t) => {
          if (window.gsap) { gsap.killTweensOf([t.el, t.img]); gsap.set(t.el, { clearProps: 'opacity,visibility' }); gsap.set(t.img, { clearProps: 'transform' }); }
          t.el.classList.remove('is-arriving');
          t.img.style.removeProperty('--intro-blur');
        });
      };
      if (!animate) {
        if (window.gsap) gsap.set([grid, title, track], { clearProps: 'opacity,visibility,transform' });
        done();
        return;
      }
      feedTl = gsap.timeline();
      feedTl.to(grid, { autoAlpha: 0, duration: 0.3, ease: 'power2.out' }, 0);
      feedTl.call(() => { done(); gsap.set(grid, { clearProps: 'opacity,visibility' }); }, null, 0.3);
      feedTl.fromTo(track, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, 0.2);
      feedTl.fromTo(title, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: PROJECT_VIEW.ease }, 0.2);
      feedTl.call(() => gsap.set([track, title], { clearProps: 'opacity,visibility,transform' }));
    }
  }

  // The tag at the pointer: "Enlarge" over a shot, else the other view;
  // nothing while dragging the strip.
  const tagFor = (el) => (dragging || mediaViewer.isOpen ? null
    : el && el.closest('.lab-shot') ? 'Enlarge'
    : el && el.closest('a, button') ? null
    : feedable() ? (feed ? 'Slider view' : 'Feed view') : null);
  view.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    cursorTag.update(e, tagFor(e.target instanceof Element ? e.target : null));
  });
  view.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') cursorTag.hide(); });
  // The menu closes on pointerdown, so note whether this click was the one
  // closing it (capture), which shouldn't also switch the view.
  let menuWasOpen = false;
  document.addEventListener('pointerdown', () => {
    const m = document.getElementById('menuToggle');
    menuWasOpen = !!m && m.getAttribute('aria-expanded') === 'true';
  }, true);
  view.addEventListener('click', (e) => {
    if (!active || mediaViewer.isOpen || e.button !== 0) return;
    const el = e.target instanceof Element ? e.target : null;
    if (!el) return;
    const tile = el.closest('.lab-tile');
    if (tile) { const t = tiles.find((x) => x.el === tile); if (t) openShot(t); return; }
    if (!feedable() || justDragged || menuWasOpen || el.closest('.lab-shot, a, button')) return;
    setFeed(!feed);
    // The tag changes with the view, for what's now under the pointer (no
    // need to move first).
    cursorTag.update(e, tagFor(document.elementFromPoint(e.clientX, e.clientY)));
  });

  // ---- a shot enlarged (mediaViewer) ----
  // A tap or click on a shot (not a drag) opens it large and in colour.
  // From there the other shots follow in the order they're in: along the
  // strip, or through the feed.
  function shotView(it) {
    if (!it || !it.img.dataset.want) return null;
    const i = Number(it.img.dataset.shot);
    const w = it.img.naturalWidth || it.img.videoWidth;
    const h = it.img.naturalHeight || it.img.videoHeight;
    return {
      from: it.el,
      src: it.img.dataset.want,
      alt: (list[i] && list[i].alt) || '',
      size: w && h ? [w, h] : [ratios[i] || LAB.frame, 1], // not loaded yet: its proportions
      time: it.img.currentTime || 0,
    };
  }
  function openShot(it) {
    const first = shotView(it);
    if (!first) return;
    const group = it.el.classList.contains('lab-tile') ? tiles : items;
    mediaViewer.open({
      ...first,
      gallery: { index: group.indexOf(it), count: () => group.length, at: (k) => shotView(group[k]) },
    });
  }
  const closeShot = (instant) => mediaViewer.close(instant);

  // Warm up in the background, so the shots are in when the page opens.
  const warm = () => setTimeout(() => { build(); ready(); }, 3000);
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });

  return {
    view,
    setActive(on) {
      active = on;
      if (on && toTop && grid) { toTop = false; grid.scrollTop = 0; layoutGrid(); }
      if (on) { build(); ready(); }
      else { closeShot(true); cursorTag.hide(); }
    },
    // Back to the start (the first shot partly cut off at the left).
    reset() {
      // Each visit opens on the strip (on phones: the feed, from its top).
      setFeed(feedOnly(), true);
      toTop = true; // (the page is hidden still: done once it shows, setActive)
      build();
      // Phones open on the first shot, centred; desktop with it partly cut off.
      if (phone.matches && items[0]) pos = target = track.clientWidth / 2 - items[0].w / 2;
      else pos = target = items[0] ? -items[0].w * LAB.start : 0;
      draw();
    },
    // The panel fades up and the title rises; the strip glides in from the
    // right into its place.
    playIn(t, at = 0) {
      t.fromTo(panel, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: PROJECT_VIEW.ease }, at);
      // The feed (phones): the tiles on screen settle in turn.
      if (feed) {
        layoutGrid();
        t.fromTo(footer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, at + 0.3);
        if (!prefersReducedMotion) {
          feedVisit++;
          const first = firstTiles();
          holdTiles(first);
          settleTiles(first, at + WORKS_INTRO.picAt, 1);
        }
        return [panel, footer];
      }
      t.fromTo(title, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: PROJECT_VIEW.ease }, at + 0.1);
      t.fromTo(track, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, at + 0.15);
      t.fromTo(footer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, at + 0.3);
      if (!prefersReducedMotion) {
        // Every shot held; those on screen once the strip is in place settle
        // in turn, the rest as they come into view.
        visit++;
        waiting.clear();
        const W = track.clientWidth;
        const onScreen = [];
        items.forEach((it) => {
          holdShot(it);
          const x = mod(it.x + target + it.w, loop) - it.w;
          if (x < W && x + it.w > 0) onScreen.push({ it, x }); else waiting.add(it);
        });
        arrive(onScreen, at + WORKS_INTRO.picAt);
        t.call(() => { pos = target + LAB.glide; draw(); wake(); }, null, at + 0.1);
      }
      return [panel, title, track, footer];
    },
  };
}

/* ---- project page ---------------------------------------------------------
   Opened from a project's thumbnail ("Explore"), at #work/<id>, so the back
   button and direct links work. It's a view of this same page rather than a
   separate HTML file: the header stays put, and the sound stays unlocked.
   In: the home page's pieces fade out, the image panel slides in from the
   right with its images settling into place (like the Works cards), and the details type in like
   the rest of the site. Out (WORKS, Escape, back): the reverse. */

const PROJECT_VIEW = {
  out: 0.3,     // s for the page being left to fade out
  panel: 0.8,   // s for the image panel to slide in
  shift: 48,    // px it slides from
  ease: 'expo.out',
};

function setupProjectView(projects, list, projectsPanel, aboutPanel, works, lab, crew) {
  const view = document.getElementById('projectView');
  if (!view) return null;
  const root = document.documentElement;
  const info = view.querySelector('.project-view__info');
  const gallery = view.querySelector('.project-view__gallery');
  const scroller = view.querySelector('.project-view__scroll');
  smoothScroll(scroller);
  smoothScroll(view); // the stacked small-screen layout scrolls the view itself
  // Phones: the project scrolls in its own layer under the header, which
  // slides away and back as on the Works page (headerBar).
  const phoneLayout = window.matchMedia('(max-width: 820px)');
  view.addEventListener('scroll', () => {
    if (root.classList.contains('is-project') && phoneLayout.matches) headerBar().scrolled(view.scrollTop);
  }, { passive: true });
  // The stacked small-screen layout scrolls the whole page, not the panel.
  const stacked = window.matchMedia('(max-width: 820px), (max-height: 600px)');
  const titleEl = view.querySelector('.project-view__title');
  const fieldsEl = view.querySelector('.project-view__fields');
  const yearEl = view.querySelector('.project-view__year');
  const descEl = view.querySelector('.project-view__desc');
  const creditsEl = view.querySelector('.project-view__credits');
  const footerEl = document.querySelector('.footer'); // the home page's footer, kept on project pages
  // The home page's title (as in index.html; a page opened at a project's
  // address starts with that project's title instead).
  const homeTitle = 'Turtlelime — Independent Creative Studio';
  const worksView = works ? works.view : null;
  const labView = lab ? lab.view : null;
  const crewView = crew ? crew.view : null;
  const animate = !!window.gsap && !prefersReducedMotion;
  let current = null;   // the project showing, or null
  let section = null;   // 'works' (/works), 'lab' (/journal) or 'crew' (/crew), else null
  let infoOn = false;   // the info page (/info): the about panel instead of the projects
  let tl = null;
  const name = homeTitle.split(' — ')[0];
  const pageTitle = () => (section === 'works' ? `Our Project — ${name}`
    : section === 'lab' ? `Studio Stories — ${name}`
    : section === 'crew' ? `Our Crew — ${name}`
    : infoOn ? `Meet Tully — ${name}` : homeTitle);
  // Five layers: home (or info), Our Project, Studio Stories, Our Crew, a project.
  const layer = () => (current ? 'project' : section || 'home');
  const currentPage = () => (current ? 'project' : section || (infoOn ? 'info' : 'home'));
  const layerEls = (l) => (l === 'project' ? [info, gallery]
    : l === 'works' ? [worksView]
    : l === 'lab' ? [labView]
    : l === 'crew' ? [crewView]
    : [...document.querySelectorAll('.backdrop, .info, .projects, .about, .footer')]);
  const soundBtn = () => document.querySelector('.sound-btn:not([hidden])'); // hidden on project pages only

  // The menu marks the page you're on: HOME, WORKS (the Works page and the
  // project pages) or INFO.
  function setMenuCurrent(page) {
    document.querySelectorAll('.menu-panel__item').forEach((item) => {
      const on = item.dataset.page === page;
      item.classList.toggle('is-current', on);
      if (on) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    });
  }

  // Swaps the projects panel and the about panel (both live on the home
  // page): the one leaving fades down, the other rises in.
  function setInfo(on, withMotion) {
    if (on === infoOn) return;
    infoOn = on;
    if (!current) document.title = pageTitle();
    const from = document.querySelector(on ? '.projects' : '.about');
    const to = document.querySelector(on ? '.about' : '.projects');
    const swap = () => {
      // The info page always arrives with its video unfolded (the menu that
      // led here may have folded it).
      if (on && aboutPanel) aboutPanel.restore();
      root.classList.toggle('is-info', on);
      if (on) { if (aboutPanel) aboutPanel.fit(); return; }
      // Back to the projects, however the visitor got here (WORKS, Escape,
      // the back button): unfold the thumbnail the menu folded away, and
      // measure the panel again — it can't be measured while hidden.
      if (projectsPanel) projectsPanel.restore();
      measureProjectsPanel(to, document.getElementById('projectList'));
    };
    if (!withMotion || !animate || !from || !to) { swap(); return; }
    if (tl) tl.progress(1).kill();
    tl = gsap.timeline();
    // The bio panel leaves as it does for the other pages (show): a plain
    // fade, in place.
    if (on) tl.to(from, { autoAlpha: 0, y: 8, duration: 0.25, ease: 'power2.out' });
    else tl.to(from, { autoAlpha: 0, duration: PROJECT_VIEW.out, ease: 'power2.out' });
    tl.call(() => { swap(); gsap.set(from, { clearProps: 'opacity,visibility,transform' }); });
    if (on && aboutPanel) {
      // The bio panel unfolds like the menu closing (setupAboutPanel).
      tl.call(() => aboutPanel.arrive());
      tl.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' });
    } else {
      tl.fromTo(to, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: PROJECT_VIEW.ease });
    }
    tl.call(() => gsap.set(to, { clearProps: 'opacity,visibility,transform' }));
  }

  // Addresses: /work/<id>, /works, /journal, /info (tools/pages.mjs serves
  // each). Links from before them (#work/<id>, #works, #journal, #lab,
  // #info) still open their page, and the address is brought up to date.
  const LEGACY = { '#works': '/works', '#journal': '/journal', '#lab': '/journal', '#crew': '/crew', '#info': '/info' };
  function upgradeAddress() {
    const h = location.hash;
    const m = h.match(/^#work\/(.+)$/);
    const to = m ? `/work/${m[1]}` : LEGACY[h];
    if (to) history.replaceState(history.state, '', to + location.search);
  }
  const idFromPath = () => {
    const m = location.pathname.match(/^\/work\/([^/]+)\/?$/);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch { return null; }
  };
  const pathIs = (page) => location.pathname.replace(/\/$/, '') === `/${page}`;

  function fill(p) {
    titleEl.textContent = p.title;
    fieldsEl.replaceChildren(...p.fields.map((f) => {
      const line = document.createElement('p');
      line.textContent = f;
      return line;
    }));
    yearEl.textContent = p.year;
    yearEl.hidden = !p.year;
    descEl.textContent = p.description;
    descEl.hidden = !p.description;
    // Credits: two columns, the first half on the left (as in Figma).
    const half = Math.ceil(p.credits.length / 2);
    const column = (list) => {
      const col = document.createElement('div');
      col.className = 'project-view__credits-col';
      list.forEach((c) => {
        const credit = document.createElement('p');
        credit.className = 'project-view__credit';
        if (c.role) {
          const role = document.createElement('span');
          role.className = 'project-view__credit-role';
          role.textContent = `${c.role}:`;
          credit.append(role);
        }
        c.names.forEach((n) => {
          // A name with a portfolio link opens it in a new tab.
          const name = document.createElement(n.url ? 'a' : 'span');
          name.className = 'project-view__credit-name';
          name.textContent = n.name;
          if (n.url) { name.href = n.url; name.target = '_blank'; name.rel = 'noopener'; }
          credit.append(name);
        });
        col.append(credit);
      });
      return col;
    };
    creditsEl.replaceChildren(...(p.credits.length ? [column(p.credits.slice(0, half)), column(p.credits.slice(half))] : []));
    creditsEl.hidden = !p.credits.length;
    shots = p.images;
    sources.forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); }); // the last project's videos
    sources.clear();
    onScreen.clear();
    waitingShots.forEach((box) => { if (shotArrivals) shotArrivals.unobserve(box); });
    waitingShots.clear();
    shotVisit++;
    scroller.replaceChildren(...makeShots());
    scroller.scrollTop = 0;
    view.scrollTop = 0; // phones: the project scrolls in its own layer (styles.css; see applyLayer)
    document.title = `${niceTitle(p.title)} — Turtlelime`;
  }

  // ---- The gallery: the project's images, once each, one under another;
  // the panel (desktop) or the page (stacked) scrolls through them. Each
  // image sits in its own frame, so it can settle into it like the Works
  // cards do (see "images settle" below).
  let shots = [];
  function makeShots() {
    return shots.map((img, i) => {
      const box = document.createElement('div');
      box.className = 'project-view__shot';
      if (isVideo(img.src)) { makeVideo(img, i, box); return box; }
      const el = document.createElement('img');
      el.alt = img.alt;
      el.decoding = 'async';
      el.loading = 'lazy'; // fetched as it nears the screen, not all at once
      el.addEventListener('load', () => el.classList.add('is-loaded'), { once: true });
      el.src = img.src;
      if (el.complete && el.naturalWidth) el.classList.add('is-loaded');
      box.appendChild(el);
      return box;
    });
  }
  // Videos play silently on a loop, like moving photos, only while on
  // screen; with reduced motion they hold their first frame. Each plays in a
  // <video> kept off the page (sources) and shows through a canvas, drawn
  // from it every frame while it plays. A film (longer than FILM.minDuration)
  // holds still instead ("Play" by the cursor): a click watches it enlarged.
  const sources = new Map(); // data-shot → the <video> that plays it
  const isFilmSrc = (v) => !!v && v.dataset.film === '1';
  function makeVideo(img, i, box) {
    // A film is known from the admin's setting: it shows (with its play
    // button) at once, its still fading in when it arrives.
    if (img.clickToPlay) box.classList.add('is-film');
    let src = sources.get(i);
    if (!src) {
      src = document.createElement('video');
      src.muted = true;
      src.loop = true;
      src.playsInline = true;
      src.setAttribute('muted', '');
      src.setAttribute('playsinline', '');
      // Just its size up front; the film itself loads once it plays (on screen).
      src.preload = 'metadata';
      src.src = img.src;
      if (img.clickToPlay) src.dataset.film = '1';
      if (img.poster != null) src.dataset.poster = String(img.poster);
      ['loadeddata', 'seeked', 'play'].forEach((ev) => src.addEventListener(ev, paintSoon));
      sources.set(i, src);
    }
    const el = document.createElement('canvas');
    el.dataset.shot = String(i);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', img.alt || '');
    // The canvas takes the video's shape (and so its height in the gallery)
    // once the file's header arrives; at most 1600 px wide inside.
    // It counts as loaded (and shows) once there's a first frame to draw.
    const ready = () => {
      if (isFilmSrc(src)) {
        box.classList.add('is-film');
        el.style.aspectRatio = `${src.videoWidth} / ${src.videoHeight}`; // its shape, before its still arrives
        if (!src.paused) src.pause();
        // Its still: the frame picked in the admin, else a moment in (past
        // any fade from black).
        if (!src.dataset.still) {
          src.dataset.still = '1';
          const at = src.dataset.poster ? Number(src.dataset.poster) : FILM.poster;
          try { src.currentTime = Math.max(0, Math.min(at, src.duration - 0.1)); } catch {}
        }
      }
      const k = Math.min(1, 1600 / (src.videoWidth || 1600));
      el.width = Math.max(1, Math.round(src.videoWidth * k));
      el.height = Math.max(1, Math.round(src.videoHeight * k));
      const shown = () => {
        el.getContext('2d').drawImage(src, 0, 0, el.width, el.height);
        el.classList.add('is-loaded');
        paintSoon();
      };
      if (src.readyState >= 2) shown(); else src.addEventListener('loadeddata', shown, { once: true });
    };
    const play = document.createElement('span');
    play.className = 'project-view__play';
    play.setAttribute('aria-hidden', 'true');
    play.textContent = 'Play';
    box.append(el, play);
    if (src.readyState >= 1) ready(); else src.addEventListener('loadedmetadata', ready, { once: true });
    if (videoSeen) videoSeen.observe(el);
    return el;
  }
  const onScreen = new Set(); // the canvases in view
  // Plays a video while it's in view, pauses it otherwise.
  function syncCopies(shot) {
    const src = sources.get(Number(shot));
    if (!src) return;
    const seen = [...onScreen].some((c) => c.dataset.shot === String(shot));
    if (seen && src.paused && !prefersReducedMotion && !isFilmSrc(src)) { const pr = src.play(); if (pr) pr.catch(() => {}); }
    else if (!seen && !src.paused) src.pause();
    paintSoon();
  }
  // Draws each video's current frame into its canvas while on or near the
  // screen, every frame while any video plays.
  let painting = 0;
  function paint() {
    if (painting) cancelAnimationFrame(painting);
    painting = 0;
    if (!sources.size) return;
    const h = window.innerHeight;
    scroller.querySelectorAll('canvas[data-shot]').forEach((c) => {
      const src = sources.get(Number(c.dataset.shot));
      if (!src || src.readyState < 2) return;
      const r = c.getBoundingClientRect();
      if (r.bottom < -200 || r.top > h + 200 || !r.height) return;
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    });
    if ([...sources.values()].some((v) => !v.paused)) painting = requestAnimationFrame(paint);
  }
  function paintSoon() { if (!painting) painting = requestAnimationFrame(paint); }

  const videoSeen = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      const ids = new Set(); // the videos (by data-shot) to play or pause
      entries.forEach((en) => {
        const c = en.target;
        if (!c.isConnected) { videoSeen.unobserve(c); onScreen.delete(c); return; }
        if (en.isIntersecting) onScreen.add(c); else onScreen.delete(c);
        ids.add(c.dataset.shot);
      });
      ids.forEach((id) => syncCopies(id));
    })
    : null;

  // ---- images settle ----
  // Like the Works cards (WORKS_INTRO): an image waiting to arrive is
  // hidden, slightly zoomed in and blurred (styles.css,
  // .project-view__shot.is-arriving), and settling eases it back — fading
  // in, easing down to its size, coming into focus. The images on the first
  // screen settle one after another as the project opens; the rest wait,
  // and settle as they scroll into view.
  const waitingShots = new Set();
  let shotVisit = 0; // which opening of a project a settle belongs to
  const shotPic = (box) => box.firstElementChild;
  // What a shot waits for before settling in: its picture — except a film,
  // which settles at once (its play button showing) and fills in after.
  const shotWait = (box) => (box.classList.contains('is-film') ? null : shotPic(box));
  function holdShot(box) {
    box.classList.add('is-arriving');
    gsap.set(box, { autoAlpha: 0 });
    gsap.set(shotPic(box), { scale: WORKS_INTRO.zoom, '--intro-blur': `${WORKS_INTRO.blur}px` });
  }
  function settleShot(t, box, at) {
    const I = WORKS_INTRO;
    const pic = shotPic(box);
    t.to(box, { autoAlpha: 1, duration: I.fade, ease: 'power2.out' }, at);
    t.to(pic, { scale: 1, duration: I.settle, ease: 'expo.out' }, at);
    t.to(pic, { '--intro-blur': '0px', duration: I.focus, ease: 'power2.out' }, at);
    t.call(() => {
      gsap.set([box, pic], { clearProps: 'opacity,visibility,transform' });
      pic.style.removeProperty('--intro-blur');
      box.classList.remove('is-arriving');
    }, null, at + I.settle);
  }
  const shotArrivals = animate && 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    const due = [...scroller.children].filter((box) => waitingShots.has(box) &&
      entries.some((en) => en.target === box && en.isIntersecting));
    if (!due.length) return;
    const from = performance.now();
    const v = shotVisit;
    due.forEach((box, i) => {
      waitingShots.delete(box);
      shotArrivals.unobserve(box);
      settleWhenReady(shotWait(box), from, i * WORKS_INTRO.picStagger, (t) => settleShot(t, box, 0), () => v === shotVisit);
    });
  }, { rootMargin: '0px 0px -40px 0px' }) : null;
  // Holds every image, then settles those on screen from `at` on.
  function arriveShots(t, at) {
    if (!animate) return;
    waitingShots.forEach((box) => { if (shotArrivals) shotArrivals.unobserve(box); });
    waitingShots.clear();
    const box0 = scroller.getBoundingClientRect();
    const bottom = stacked.matches ? window.innerHeight : Math.min(box0.bottom, window.innerHeight);
    const from = performance.now();
    const v = ++shotVisit;
    let k = 0;
    [...scroller.children].forEach((box) => {
      if (!shotPic(box)) return;
      holdShot(box);
      if (box.getBoundingClientRect().top < bottom) {
        settleWhenReady(shotWait(box), from, at + WORKS_INTRO.picStagger * k++, (tl) => settleShot(tl, box, 0), () => v === shotVisit);
      }
      else { waitingShots.add(box); if (shotArrivals) shotArrivals.observe(box); }
    });
  }


  // Details type in; the description (a wrapped paragraph) rises in.
  function playIn(t, at) {
    const lines = [titleEl, ...fieldsEl.children, yearEl].filter((el) => !el.hidden);
    const prepared = prepareTypeLines(lines);
    addTypeTweens(t, prepared, { stagger: 0.09, at });
    const typed = Math.max(...prepared.map((l, i) => i * 0.09 + l.chars * 0.028)) + 0.5;
    t.call(() => releaseTypeLines(prepared), null, at + typed);
    t.fromTo(descEl, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: PROJECT_VIEW.ease }, at + 0.35);
    t.fromTo(creditsEl, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: PROJECT_VIEW.ease }, at + 0.5);
    t.fromTo(gallery, { autoAlpha: 0, x: PROJECT_VIEW.shift }, { autoAlpha: 1, x: 0, duration: PROJECT_VIEW.panel, ease: PROJECT_VIEW.ease }, at);
    arriveShots(t, at + 0.12);
    if (footerEl) t.fromTo(footerEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, at + 0.4);
  }

  function applyLayer(l) {
    const wasProject = root.classList.contains('is-project');
    root.classList.toggle('is-project', l === 'project');
    view.hidden = l !== 'project';
    // Phones: the project scrolls in its own layer (styles.css); each
    // visit starts at its top, not where the last project was left, with
    // the header in place. (Put back at once on leaving too: the next
    // page's entrance would stop a slide halfway.)
    view.scrollTop = 0;
    if (l === 'project' || wasProject) headerBar().reset();
    if (worksView) {
      root.classList.toggle('is-works', l === 'works');
      worksView.hidden = l !== 'works';
      if (l === 'works') works.shown(); // measured once it's on the page
      if (l !== 'works') works.leave();
    }
    if (labView) {
      root.classList.toggle('is-lab', l === 'lab');
      labView.hidden = l !== 'lab';
      lab.setActive(l === 'lab');
    }
    if (crewView) {
      root.classList.toggle('is-crew', l === 'crew');
      crewView.hidden = l !== 'crew';
      if (l === 'crew') crew.shown();
      if (l !== 'crew') crew.leave();
    }
  }

  // Moves to a layer ('home', 'works', 'lab', 'crew' or 'project' with its project p): the
  // page being left fades out, then the new one comes in — a project's
  // details type in beside its sliding image panel, the Works/Crew cards rise
  // into their panel, the home page fades back.
  function show(next, p, withMotion) {
    mediaViewer.close(true); // a picture open over the page closes with it
    const prev = layer();
    current = next === 'project' ? p : null;
    section = next === 'works' || next === 'lab' || next === 'crew' ? next : null;
    cursorTag.hide();
    if (tl) tl.progress(1).kill();
    const ready = next === 'works' && works ? works.ready() : next === 'crew' && crew ? crew.ready() : null;

    const sound = soundBtn();
    const soundOut = sound && next === 'project' && prev !== 'project';
    const soundIn = sound && prev === 'project' && next !== 'project';
    const leaving = [...layerEls(prev), ...(soundOut ? [sound] : [])];
    const swap = () => {
      if (next === 'project') fill(p);
      else document.title = pageTitle();
      if (next === 'works' && prev !== 'works') works.reset();
      if (next === 'lab' && prev !== 'lab') lab.reset();
      if (next === 'crew' && prev !== 'crew') crew.reset();
      applyLayer(next);
      // Back on the home page, however the visitor got here: unfold what the
      // menu folded away.
      if (next === 'home') {
        if (projectsPanel) projectsPanel.restore();
        if (aboutPanel && infoOn) aboutPanel.restore();
        if (!infoOn) measureProjectsPanel(document.querySelector('.projects'), document.getElementById('projectList'));
      }
      // Start the films again now that they show: phones don't play a
      // video that was hidden when it was asked to (render asks earlier).
      syncVideo();
    };

    // The Works page stays hidden until its images are in, then the cards
    // rise in.
    const worksIn = () => {
      gsap.set(worksView, { autoAlpha: 0 });
      ready.then(() => {
        gsap.set(worksView, { clearProps: 'opacity,visibility' });
        if (layer() !== 'works') return;
        tl = gsap.timeline();
        const animated = works.playIn(tl, 0);
        if (soundIn) tl.fromTo(sound, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0);
        tl.call(() => gsap.set(animated, { clearProps: 'opacity,visibility,transform' }));
      });
    };

    // The Laboratory: the title rises, the strip glides in from the right.
    const labIn = () => {
      tl = gsap.timeline();
      const animated = lab.playIn(tl, 0);
      if (soundIn) tl.fromTo(sound, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0);
      tl.call(() => gsap.set(animated, { clearProps: 'opacity,visibility,transform' }));
    };

    const crewIn = () => {
      gsap.set(crewView, { autoAlpha: 0 });
      ready.then(() => {
        gsap.set(crewView, { clearProps: 'opacity,visibility' });
        if (layer() !== 'crew') return;
        tl = gsap.timeline();
        const animated = crew.playIn(tl, 0);
        if (soundIn) tl.fromTo(sound, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0);
        tl.call(() => gsap.set(animated, { clearProps: 'opacity,visibility,transform' }));
      });
    };

    if (!withMotion || !animate) {
      swap();
      if (animate) gsap.set([...leaving, ...layerEls(next), info, gallery, descEl], { clearProps: 'opacity,visibility,transform' });
      if (next === 'project' && animate) { tl = gsap.timeline(); arriveShots(tl, 0); } // a direct link: the images still settle in
      if (next === 'works' && animate) worksIn(); // a direct link: the cards still rise in
      if (next === 'lab' && animate) labIn();
      if (next === 'crew' && animate) crewIn();
      return;
    }
    tl = gsap.timeline();
    tl.to(leaving, { autoAlpha: 0, duration: PROJECT_VIEW.out, ease: 'power2.out' });
    tl.call(() => {
      swap();
      gsap.set(leaving, { clearProps: 'opacity,visibility,transform' });
      if (soundOut) gsap.set(sound, { clearProps: 'opacity,visibility' });
      // Built only now, so it animates the new page's elements.
      if (next === 'project') {
        gsap.set(info, { clearProps: 'opacity,visibility' });
        tl = gsap.timeline({
          onComplete: () => gsap.set([gallery, descEl, footerEl].filter(Boolean), { clearProps: 'opacity,visibility,transform' }),
        });
        playIn(tl, 0);
      } else if (next === 'works') {
        worksIn();
      } else if (next === 'lab') {
        labIn();
      } else if (next === 'crew') {
        crewIn();
      } else {
        const back = [...layerEls('home'), ...(soundIn ? [sound] : [])];
        tl = gsap.timeline();
        tl.fromTo(back, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' });
        if (infoOn && aboutPanel) aboutPanel.arrive(); // unfolds like the menu closing
        else tl.fromTo('.projects', { y: 16 }, { y: 0, duration: 0.6, ease: PROJECT_VIEW.ease }, '<');
        tl.call(() => gsap.set(back, { clearProps: 'opacity,visibility,transform' }));
      }
    });
  }

  function render(withMotion) {
    upgradeAddress();
    const id = idFromPath();
    const p = id ? projects.find((x) => x.id === id) : null;
    const wantWorks = !p && !!worksView && pathIs('works');
    const wantLab = !p && !!labView && pathIs('journal');
    const wantCrew = !p && !!crewView && pathIs('crew');
    const wantInfo = !p && !wantWorks && !wantLab && !wantCrew && pathIs('info');
    if (p) {
      if (p !== current) show('project', p, withMotion);
    } else if (wantWorks || wantLab || wantCrew) {
      const next = wantWorks ? 'works' : wantLab ? 'lab' : 'crew';
      if (layer() !== next) show(next, null, withMotion);
    } else if (layer() !== 'home') {
      // Leaving a project, Works, Studio Stories or Our Crew: put the right panel in
      // place first, unseen, then the home page fades back in with it.
      setInfo(wantInfo, false);
      show('home', null, withMotion);
    } else {
      setInfo(wantInfo, withMotion);
    }
    setMenuCurrent(p || wantWorks ? 'works' : wantLab ? 'lab' : wantCrew ? 'crew' : wantInfo ? 'info' : 'home');
    syncVideo();
  }

  // The info page's spin video plays only while that page shows (and not
  // at all for visitors who asked for reduced motion: they see its first
  // frame).
  function syncVideo() {
    const video = document.querySelector('.about__video');
    if (video) {
      if (infoOn && layer() === 'home' && !prefersReducedMotion) video.play().catch(() => {});
      else video.pause();
    }
    const bg = document.getElementById('bgVideo');
    if (currentPage() === 'info') {
      if (!bg.poster) setupBackdropVideo();
      else if (!prefersReducedMotion) bg.play().catch(() => {});
    } else {
      bg.pause();
      root.classList.remove('bg-pending');
    }
  }

  // Each visit is a history entry (so the browser's back button works),
  // noting the page it came from.
  function navigate(to, state) {
    history.pushState({ ...state, from: currentPage() }, '', to);
    render(true);
  }

  function open(id) {
    if (current && current.id === id) return;
    navigate(`/work/${encodeURIComponent(id)}`, { project: id });
  }

  function goInfo() {
    if (currentPage() === 'info') return;
    navigate('/info', { page: 'info' });
  }

  function goWorks() {
    if (currentPage() === 'works') return;
    navigate('/works', { page: 'works' });
  }

  // "All Works" on a project page: to the Works page — back to it when the
  // project was opened from there (so it's where it was left), else onto it.
  function goAllWorks() {
    if (current && history.state && history.state.from === 'works') history.back();
    else goWorks();
  }

  function goLab() {
    if (currentPage() === 'lab') return;
    navigate('/journal', { page: 'lab' });
  }

  function goCrew() {
    if (currentPage() === 'crew') return;
    navigate('/crew', { page: 'crew' });
  }

  function goHome() {
    if (currentPage() === 'home') return;
    // Straight back when this page was opened from the home page, so the
    // browser's back button doesn't then return the visitor here.
    if (history.state && history.state.from === 'home') history.back();
    else navigate('/', { page: 'home' });
  }

  // "Back" / Escape on a project page: to the Works page if it was opened
  // from there, else home. Escape on the Works or info page: home.
  function goBack() {
    if (current && history.state && history.state.from === 'works') history.back();
    else goHome();
  }

  window.addEventListener('popstate', () => render(true));
  window.addEventListener('hashchange', () => render(true)); // an old #… link

  // "Explore": a click (or tap) on the open project's thumbnail. A row
  // itself only opens its thumbnail (setupProjects), on phones too.
  if (list) {
    list.addEventListener('click', (e) => {
      const img = e.target.closest('.projects__item.is-open .projects__media :is(img, video)');
      if (img) open(img.closest('.projects__item').dataset.id);
    });
  }

  // Escape goes back home (unless it's closing the menu: that listener runs
  // after this one, so the menu is still open here).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || currentPage() === 'home') return;
    const menu = document.getElementById('menuToggle');
    if (menu && menu.getAttribute('aria-expanded') === 'true') return;
    goBack();
  });

  // The wheel scrolls the images from anywhere on the page, not only over
  // the panel (desktop layout; the stacked layout scrolls the page).
  window.addEventListener('wheel', (e) => {
    if (!current || stacked.matches || e.ctrlKey) return;
    if (mediaViewer.isOpen) { e.preventDefault(); return; } // a picture is open: the gallery stays put
    if (e.target instanceof Node && scroller.contains(e.target)) return; // native scroll
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
    smoothScrollBy(scroller, dy);
    e.preventDefault();
  }, { passive: false });

  // "All Works": the cursor tag says so anywhere on the project page except
  // over the images (and the menu), and a click there opens the Works page.
  const NO_BACK = '.project-view__gallery, .menu-btn, .menu-panel, .ident, .project-view__credit a'; // .ident: the name is the link home; credit links open portfolios
  const menuOpen = () => {
    const menu = document.getElementById('menuToggle');
    return !!menu && menu.getAttribute('aria-expanded') === 'true';
  };
  document.addEventListener('pointermove', (e) => {
    if (!current || e.pointerType === 'touch' || mediaViewer.isOpen) return;
    // "Enlarge" over an image (a click opens it large).
    const overShot = !menuOpen() && e.target instanceof Element && e.target.closest('.project-view__shot');
    if (overShot) {
      // A film carries its own play button: no tag follows the cursor there.
      if (overShot.classList.contains('is-film')) cursorTag.hide();
      else cursorTag.update(e, 'Enlarge');
      return;
    }
    const off = menuOpen() || !(e.target instanceof Element) || e.target.closest(NO_BACK);
    cursorTag.update(e, off ? null : 'All Works');
  });
  document.documentElement.addEventListener('pointerleave', () => { if (current) cursorTag.hide(); });
  // A click outside the open menu only closes the menu. The menu closes on
  // pointerdown, before the click arrives, so note its state first (capture).
  let menuWasOpen = false;
  document.addEventListener('pointerdown', () => { menuWasOpen = menuOpen(); }, true);
  document.addEventListener('click', (e) => {
    // Wherever the tag shows (mouse / trackpad only; on touch screens a tap
    // on empty space shouldn't leave the page). Never the click that opened
    // this page: it lands on the homepage's thumbnail, inside .projects.
    if (!current || !canHover || menuWasOpen || menuOpen()) return;
    if (!(e.target instanceof Element) || e.target.closest(`${NO_BACK}, .projects, .works-view, .lab-viewer`)) return;
    goAllWorks();
  });

  // A click or tap on a gallery image opens it large (mediaViewer), and
  // from there the project's other images follow, in the gallery's order.
  function shotView(box) {
    const pic = box && box.firstElementChild;
    if (!pic) return null;
    const shot = shots[[...scroller.children].indexOf(box)];
    if (!shot) return null;
    const src = pic.tagName === 'CANVAS' ? sources.get(Number(pic.dataset.shot)) : null; // a video plays off the page
    return {
      from: box,
      src: shot.src,
      alt: shot.alt || '',
      size: src ? [src.videoWidth, src.videoHeight] : [pic.naturalWidth, pic.naturalHeight],
      time: src && !isFilmSrc(src) ? src.currentTime : 0, // a film starts over (or where it was left)
      film: isFilmSrc(src),
    };
  }
  scroller.addEventListener('click', (e) => {
    if (!current || mediaViewer.isOpen) return;
    const box = e.target instanceof Element && e.target.closest('.project-view__shot');
    const first = shotView(box);
    if (!first) return;
    const boxes = [...scroller.querySelectorAll('.project-view__shot')].filter((b) => shotView(b));
    mediaViewer.open({
      ...first,
      gallery: { index: boxes.indexOf(box), count: () => boxes.length, at: (k) => shotView(boxes[k]) },
    });
  });

  // The spin video is the original, full-quality file (10 MB): fetch it in
  // the background once the page has settled, so it's ready by the time
  // someone opens INFO without slowing the homepage's first load.
  const spin = document.querySelector('.about__video');
  if (spin) {
    const warm = () => setTimeout(() => { if (spin.preload !== 'auto') { spin.preload = 'auto'; spin.load(); syncVideo(); } }, 2000);
    if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });
  }

  render(false); // a direct link to a project (or /info) opens it at once
  // Landing straight on the bio page: the panel unfolds like the menu
  // closing, as it does when arriving from another page.
  if (infoOn && !current && animate) {
    gsap.fromTo('.about', { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.3, delay: 0.15, ease: 'power2.out', clearProps: 'opacity,visibility',
        onStart: () => { if (aboutPanel) aboutPanel.arrive(); } });
  }
  return { open, goHome, goInfo, goWorks, goLab, goCrew };
}

/* ---- boot ---------------------------------------------------------------- */

// Ticks just after each whole second, so the seconds change on time.
updateClock();
(function tickClock() {
  setTimeout(() => { updateClock(); tickClock(); }, 1000 - (Date.now() % 1000) + 5);
}());

const projectList = document.getElementById('projectList');
const cursorTag = createCursorTag();
const videoSound = createVideoSound();
const mediaViewer = createMediaViewer();

// Every project has a page; only the featured ones are in the homepage list.
const allProjects = normalizeProjects(typeof PROJECTS !== 'undefined' ? PROJECTS : []);
const projects = allProjects.filter((p) => p.featured);
let projectsPanel = null;
if (projectList && !projects.length) projectList.closest('.projects').hidden = true; // nothing featured
if (projectList && projects.length) {
  renderProjects(projectList, projects);
  projectsPanel = setupProjects(projectList, projects);
  setupCursorLabel(projectList);
}
const aboutPanel = setupAboutPanel();
let projectView = null;
const worksView = setupWorksView(allProjects, { onOpen: (id) => projectView && projectView.open(id) });
const labView = setupLabView(typeof LAB_SHOTS !== 'undefined' ? LAB_SHOTS : []);
const crewView = setupCrewView(typeof CREW !== 'undefined' ? CREW : []);
projectView = setupProjectView(allProjects, projectList, projectsPanel, aboutPanel, worksView, labView, crewView);
setupDitherVideo(document.querySelector('.about__video'), document.querySelector('.about__canvas'));
setupMenu(projectsPanel, {
  aboutPanel,
  onHome: () => projectView && projectView.goHome(),
  onWorks: () => projectView && projectView.goWorks(),
  onLab: () => projectView && projectView.goLab(),
  onCrew: () => projectView && projectView.goCrew(),
  onInfo: () => projectView && projectView.goInfo(),
});

setupHomeLink();
setupInterfaceSound();

// After the rows exist and the clock has its real time, so both type in.
setupTypewriter();
setupHoverRetypeButtons(document.querySelectorAll('.menu-btn'));
