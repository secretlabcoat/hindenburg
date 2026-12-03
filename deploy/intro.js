/* Brief title-to-voyage introduction. Reuses in-game maps, portraits and item icons. */
const HINDENBURG_INTRO_KEY = 'hindenburg_intro_seen';
const HINDENBURG_INTRO_FACES = [
  'Manard Toxu', 'Helen Karens', 'Captain Swanson Kyle', 'Emilio Estavant',
  'Colonel Landry Stoppard', 'Vaunice Charles', 'Potter McNare', 'Damina Vontette',
  'Snardy Vontette', 'Oreo Malloy', 'Bunny Treemont'
];
const HINDENBURG_INTRO_ITEMS = [
  {name: 'Notebook', icon: '📓', desc: 'A few empty pages, waiting. It fills itself in as you meet people.'},
  {name: 'Key', icon: '🗝️', desc: 'An unmarked brass key. Which lock does it fit?'},
  {name: 'Scrap of paper', icon: '📜', desc: 'A torn scrap bearing the words “Lakehurst — May 6”.'}
];

let hindenburgIntroIndex = 0;
let hindenburgIntroMode = 'start';
let hindenburgIntroOnDone = null;
let hindenburgIntroRestoreTitle = false;
let hindenburgIntroReady = false;

function hindenburgIntroSeen() {
  try { return localStorage.getItem(HINDENBURG_INTRO_KEY) === '1'; } catch (err) { return false; }
}

function hindenburgMarkIntroSeen() {
  try { localStorage.setItem(HINDENBURG_INTRO_KEY, '1'); } catch (err) {}
}

function hindenburgIntroArt(id) {
  const pack = typeof HINDENBURG_ART !== 'undefined' ? HINDENBURG_ART : null;
  return (pack && pack.images && pack.images[id]) || '';
}

function hindenburgIntroPortrait(name) {
  const id = typeof hindenburgCastId === 'function' ? hindenburgCastId(name) : '';
  const pack = (typeof CAST_PACK !== 'undefined' && id && CAST_PACK[id]) || null;
  return (pack && pack.portrait) || '';
}

function hindenburgIntroDeck(deckId, marker) {
  const plan = typeof DECK_PLAN !== 'undefined' ? DECK_PLAN : (typeof window !== 'undefined' ? window.hindenburgPlan : null);
  if (!plan || typeof hindenburgDeckSvg !== 'function') return '';
  let svg = hindenburgDeckSvg(plan, deckId, marker || null);
  if (!svg) return '';
  const boxes = [];
  Object.values(plan.places || {}).forEach(p => {
    if (p.deck !== deckId) return;
    (p.rects && p.rects.length ? p.rects : [{x: p.x, y: p.y, w: p.w, h: p.h}]).forEach(r => boxes.push(r));
  });
  (plan.stubs || []).forEach(s => {
    if (s.deck === deckId) boxes.push(s);
  });
  if (boxes.length) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    boxes.forEach(r => {
      x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y);
      x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h);
    });
    const pad = 12;
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    svg = svg.replace(/viewBox="[^"]*"/, 'viewBox="' + x0 + ' ' + y0 + ' ' + (x1 - x0) + ' ' + (y1 - y0) + '"');
  }
  return svg;
}

// Who the player has met: live game state in play, the saved game when the
// introduction is replayed from the title, and nobody on a fresh voyage.
function hindenburgIntroMet() {
  const out = new Set();
  if (hindenburgIntroMode === 'start') return out;
  let source = typeof ai !== 'undefined' ? ai : null;
  if (hindenburgIntroRestoreTitle) {
    try {
      const saved = JSON.parse(localStorage.getItem('hindenburg_save_v1') || 'null');
      source = saved && saved.ai ? saved.ai : null;
    } catch (err) { source = null; }
  }
  if (source) Object.keys(source).forEach(n => { if (source[n] && source[n].met) out.add(n); });
  return out;
}

function hindenburgIntroSlides() {
  const shipSrc = hindenburgIntroArt('promenade_far') || hindenburgIntroArt('lounge_windows');
  const washSrc = hindenburgIntroArt('washroom_stall');
  const airship = document.querySelector('.titlecard .airship');
  const airshipHtml = airship ? airship.innerHTML : '';
  let marker = null;
  const plan = typeof DECK_PLAN !== 'undefined' ? DECK_PLAN : null;
  if (plan && plan.nodes && plan.nodes.washroom_stall) {
    marker = {node: 'washroom_stall', place: plan.nodes.washroom_stall.place};
  }
  const met = hindenburgIntroMet();
  const faces = HINDENBURG_INTRO_FACES.map(name => {
    const src = hindenburgIntroPortrait(name);
    if (!met.has(name)) {
      return '<figure class="intro-face is-unmet" data-unmet="1" aria-label="Someone you have not met yet">' +
        (src ? '<img src="' + src + '" alt="">' : '<span class="intro-blank"></span>') +
        '<figcaption><strong>?</strong></figcaption></figure>';
    }
    const role = (typeof HINDENBURG_ROLES !== 'undefined' && HINDENBURG_ROLES[name]) || '';
    const img = src ? '<img src="' + src + '" alt="">' : '';
    return '<figure class="intro-face" data-met="' + name + '">' + img + '<figcaption><strong>' + name + '</strong>' +
      (role ? '<span>' + role + '</span>' : '') + '</figcaption></figure>';
  }).join('');
  const items = HINDENBURG_INTRO_ITEMS.map(item => {
    return '<figure class="intro-item"><span class="intro-item-icon" aria-hidden="true">' + item.icon +
      '</span><figcaption><strong>' + item.name + '</strong><span>' + item.desc + '</span></figcaption></figure>';
  }).join('');
  const mapA = hindenburgIntroDeck('A');
  const mapB = hindenburgIntroDeck('B', marker);
  const mapK = hindenburgIntroDeck('K');
  return [
    {
      title: 'The 6th of May, 1937',
      body: '<p>You are aboard the airship Hindenburg without a ticket, and only you know what is going to happen. Find a way to be believed — or a way off.</p>',
      art: '<div class="intro-hero">' +
        (shipSrc ? '<img class="intro-photo" src="' + shipSrc + '" alt="The promenade windows">' : (airshipHtml ? '<div class="intro-airship">' + airshipHtml + '</div>' : '')) +
        '</div>'
    },
    {
      title: 'Aboard the ship',
      body: '<p>You\'ve been hiding in the B-deck shower. The decks above and the keel below are yours to explore.</p>',
      art: '<div class="intro-maps">' +
        (mapA ? '<figure><figcaption>A deck</figcaption>' + mapA + '</figure>' : '') +
        (mapB ? '<figure><figcaption>B deck</figcaption>' + mapB + '</figure>' : '') +
        (mapK ? '<figure class="intro-map-keel"><figcaption>Keel</figcaption>' + mapK + '</figure>' : '') +
        '</div>'
    },
    {
      title: 'Those aboard',
      body: '<p>Speak with the passengers and the crew; faces fill in as you meet them. Somewhere aboard are a Chief Steward, a Purser, a Captain and a First Officer who hold authority.</p>',
      art: '<div class="intro-faces">' + faces + '</div>'
    },
    {
      title: 'What you carry',
      body: '<p>Your notebook keeps track of everything. Other papers may come to hand as you go.</p>',
      art: '<div class="intro-items">' + items + '</div>'
    },
    {
      title: 'How to go about it',
      body: '<p>Tap doors to move, people to talk, and the map to see the decks. Get someone with authority to believe you before the ship reaches Lakehurst.</p>',
      art: '<div class="intro-how">' +
        (washSrc ? '<img class="intro-photo intro-photo-how" src="' + washSrc + '" alt="The B-deck washroom">' : '') +
        '<ul class="intro-how-keys"><li><span>← ↑ →</span> Turn and look</li><li><span>Door</span> Tap to enter</li><li><span>Map</span> Open it to see the decks</li></ul>' +
        '</div>'
    }
  ];
}

function hindenburgIntroRoot() {
  return document.getElementById('introoverlay');
}

function hindenburgIntroSync() {
  const root = hindenburgIntroRoot();
  if (!root) return;
  const slides = hindenburgIntroSlides();
  const max = slides.length;
  if (hindenburgIntroIndex < 0) hindenburgIntroIndex = 0;
  if (hindenburgIntroIndex >= max) hindenburgIntroIndex = max - 1;
  const slide = slides[hindenburgIntroIndex];
  const title = root.querySelector('#intro-title');
  const body = root.querySelector('.intro-body');
  const art = root.querySelector('.intro-art');
  const count = root.querySelector('.intro-count');
  const dots = root.querySelector('.intro-dots');
  const back = root.querySelector('#intro-back');
  const next = root.querySelector('#intro-next');
  const skip = root.querySelector('#intro-skip');
  if (title) title.textContent = slide.title;
  if (body) body.innerHTML = slide.body;
  if (art) art.innerHTML = slide.art || '';
  if (count) count.textContent = (hindenburgIntroIndex + 1) + ' of ' + max;
  if (dots) {
    dots.innerHTML = slides.map((_, i) =>
      '<span class="' + (i === hindenburgIntroIndex ? 'is-on' : '') + '"' +
      (i === hindenburgIntroIndex ? ' aria-current="step"' : '') + '></span>'
    ).join('');
  }
  const progress = root.querySelector('.intro-progress');
  if (progress) progress.setAttribute('aria-label', 'Slide ' + (hindenburgIntroIndex + 1) + ' of ' + max);
  if (back) back.disabled = hindenburgIntroIndex <= 0;
  const last = hindenburgIntroIndex >= max - 1;
  if (next) next.textContent = last ? (hindenburgIntroMode === 'start' ? 'Step aboard' : 'Close') : 'Next';
  if (skip) skip.hidden = last && hindenburgIntroMode === 'start';
  root.dataset.slide = String(hindenburgIntroIndex);
}

function hindenburgCloseIntro() {
  const root = hindenburgIntroRoot();
  if (root) root.hidden = true;
  document.body.classList.remove('intro-open');
  document.removeEventListener('keydown', hindenburgIntroKeys);
  if (hindenburgIntroRestoreTitle) {
    const title = document.querySelector('#titleoverlay');
    if (title) title.hidden = false;
  }
  const done = hindenburgIntroOnDone;
  hindenburgIntroOnDone = null;
  hindenburgIntroRestoreTitle = false;
  if (typeof done === 'function') done();
}

function hindenburgFinishIntro() {
  if (hindenburgIntroMode === 'start') hindenburgMarkIntroSeen();
  hindenburgCloseIntro();
}

function hindenburgIntroKeys(e) {
  const root = hindenburgIntroRoot();
  if (!root || root.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    hindenburgFinishIntro();
  } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
    e.preventDefault();
    if (hindenburgIntroIndex >= hindenburgIntroSlides().length - 1) hindenburgFinishIntro();
    else { hindenburgIntroIndex += 1; hindenburgIntroSync(); }
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    if (hindenburgIntroIndex > 0) { hindenburgIntroIndex -= 1; hindenburgIntroSync(); }
  }
}

function hindenburgOpenIntro(opts) {
  if (typeof document === 'undefined') return;
  opts = opts || {};
  hindenburgEnsureIntro();
  hindenburgIntroMode = opts.mode || 'replay';
  hindenburgIntroOnDone = opts.onDone || null;
  hindenburgIntroRestoreTitle = !!opts.restoreTitle;
  hindenburgIntroIndex = 0;
  const root = hindenburgIntroRoot();
  if (!root) return;
  const title = document.querySelector('#titleoverlay');
  if (title && !title.hidden) {
    title.hidden = true;
    hindenburgIntroRestoreTitle = true;
  }
  root.hidden = false;
  document.body.classList.add('intro-open');
  hindenburgIntroSync();
  document.addEventListener('keydown', hindenburgIntroKeys);
  const next = root.querySelector('#intro-next');
  if (next && next.focus) try { next.focus(); } catch (err) {}
  if (typeof window !== 'undefined') window.hindenburgIntroIndex = 0;
}

function hindenburgEnsureIntro() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('intro-css')) return;
  const css = document.createElement('style');
  css.id = 'intro-css';
  css.textContent = `
.introoverlay{position:fixed;inset:0;z-index:120;background:radial-gradient(ellipse at 50% 20%,#5b5146,#15110f 74%);display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top)) 12px max(56px,env(safe-area-inset-bottom));}
.introoverlay[hidden]{display:none!important}
.introcard{width:min(820px,100%);max-height:100%;overflow:hidden;border:6px ridge #b28a53;background:linear-gradient(#30261f,#130f0d);padding:16px 18px 14px;color:#eadcc4;box-shadow:0 15px 50px #000;display:flex;flex-direction:column;gap:10px}
.intro-progress{display:flex;align-items:center;justify-content:space-between;gap:10px;color:#c4ab80;font:13px Georgia,serif;letter-spacing:.04em}
.intro-dots{display:flex;gap:6px}
.intro-dots span{width:8px;height:8px;border-radius:50%;background:#5a4a38;border:1px solid #a7834f;display:block}
.intro-dots span.is-on{background:#e7cf9f}
.introcard h2{font:clamp(22px,5vw,34px) Georgia,serif;letter-spacing:2px;color:#e7cf9f;margin:0;text-align:center}
.intro-body{color:#cbb792;line-height:1.5;font:16px/1.5 Georgia,serif;text-align:center}
.intro-body p{margin:0 0 .7em}
.intro-body p:last-child{margin-bottom:0}
.intro-art{margin:2px 0;flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column}
.intro-art>*{min-height:0;max-height:100%}
.intro-progress, .introcard h2, .intro-body, .intro-nav{flex-shrink:0}
.intro-hero{position:relative;border:1px solid #8c6939;background:#211916;overflow:hidden;min-height:110px}
.intro-photo{display:block;width:100%;height:auto;max-height:28vh;object-fit:cover;object-position:center}
.intro-airship{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);width:min(260px,70%);line-height:0;filter:drop-shadow(0 4px 8px #000a);pointer-events:none}
.intro-airship svg{width:100%;height:auto}
.intro-maps{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.intro-maps figure,.intro-items figure,.intro-face{margin:0}
.intro-maps figure{background:#211916;border:1px solid #8c6939;padding:6px}
.intro-maps figcaption,.intro-face figcaption{color:#e7cf9f;font:12px Georgia,serif;text-align:center;margin-bottom:4px}
.intro-maps svg{display:block;width:100%;height:auto;max-height:28vh}
.intro-map-keel{grid-column:1 / -1}
.intro-map-keel svg{max-height:16vh}
.intro-faces{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
.intro-face{background:#211916;border:1px solid #8c6939;padding:6px 4px 5px;text-align:center}
.intro-face img{display:block;width:100%;aspect-ratio:1;object-fit:cover;object-position:top;background:#1a1510}
.intro-face figcaption{display:flex;flex-direction:column;gap:1px;margin-top:4px;line-height:1.2}
.intro-face strong{font:11px Georgia,serif;color:#f3e2c0}
.intro-face span{font:10px Georgia,serif;color:#c4ab80}
.intro-face.is-unmet img{filter:brightness(0) contrast(1.2);opacity:.92}
.intro-face.is-unmet .intro-blank{display:block;width:100%;aspect-ratio:1;background:#0b0907}
.intro-face.is-unmet{border-color:#4a3a28}
.intro-face.is-unmet strong{color:#7b6a52}
.intro-items{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.intro-item{background:#211916;border:1px solid #8c6939;padding:10px 8px;text-align:center}
.intro-item-icon{font-size:36px;line-height:1.1;display:block}
.intro-item figcaption{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.intro-item strong{color:#e7cf9f;font:14px Georgia,serif}
.intro-item span{color:#cbb792;font:12px/1.4 Georgia,serif}
.intro-how{display:grid;grid-template-columns:1.1fr .9fr;gap:8px;align-items:stretch}
.intro-photo-how{max-height:22vh;border:1px solid #8c6939}
.intro-how-keys{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;justify-content:center;gap:8px}
.intro-how-keys li{display:flex;align-items:center;gap:8px;color:#cbb792;font:14px Georgia,serif;background:#211916;border:1px solid #8c6939;padding:8px 10px}
.intro-how-keys span{display:inline-block;min-width:64px;text-align:center;color:#f3e2c0;border:1px solid #a7834f;padding:4px 6px;background:#2a1f18}
.intro-nav{display:flex;gap:8px;justify-content:space-between;align-items:center;margin-top:4px;position:sticky;bottom:0;background:linear-gradient(#1a1410,#130f0d);padding-top:8px;z-index:1}
.intro-nav button{background:linear-gradient(#806039,#34251b);color:#f6e6c9;border:2px solid #c39c5e;padding:11px 16px;font:18px Georgia,serif;cursor:pointer;min-height:44px;min-width:88px}
.intro-nav button.secondary,.intro-nav #intro-skip{background:#2a1f18;font-size:16px}
.intro-nav button:disabled{opacity:.35;cursor:default}
.intro-nav #intro-skip{margin-right:auto}
body.intro-open #soundbtn{z-index:130}
#titleoverlay #music-credit{font:11px Georgia,serif;color:#a89470;letter-spacing:.04em;margin:8px 0 0;line-height:1.35}
body.intro-open{overflow:hidden}
@media (max-width:700px){
  .introcard{padding:10px 8px 8px;border-width:4px;gap:8px}
  .intro-body{font-size:15px}
  .intro-maps{grid-template-columns:1fr 1fr;gap:4px}
  .intro-maps figure{padding:3px}
  .intro-maps svg{max-height:14vh}
  .intro-map-keel{grid-column:1 / -1}
  .intro-map-keel svg{max-height:8vh}
  .intro-faces{grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:4px}
  .intro-face{padding:4px 3px 3px}
  .intro-face strong{font-size:10px}
  .intro-face span{font-size:9px}
  .intro-items{grid-template-columns:1fr;gap:6px}
  .intro-item{display:grid;grid-template-columns:48px 1fr;align-items:center;text-align:left;gap:8px;padding:8px}
  .intro-how{grid-template-columns:1fr;gap:6px}
  .intro-how-keys li{padding:6px 8px}
  .intro-photo{max-height:16vh}
  .intro-photo-how{max-height:14vh}
  .intro-nav button{font-size:16px;padding:10px 12px;min-width:72px}
}
`;
  document.head.append(css);
  const root = document.createElement('div');
  root.id = 'introoverlay';
  root.className = 'introoverlay';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'intro-title');
  root.innerHTML = '<div class="introcard">' +
    '<div class="intro-progress" aria-live="polite"><span class="intro-count">1 of 5</span><div class="intro-dots" aria-hidden="true"></div></div>' +
    '<div class="intro-art"></div>' +
    '<h2 id="intro-title"></h2>' +
    '<div class="intro-body"></div>' +
    '<div class="intro-nav">' +
    '<button type="button" id="intro-back">Back</button>' +
    '<button type="button" id="intro-skip" class="secondary">Skip</button>' +
    '<button type="button" id="intro-next">Next</button>' +
    '</div></div>';
  document.body.append(root);
  root.querySelector('#intro-back').onclick = function () {
    if (hindenburgIntroIndex > 0) {
      hindenburgIntroIndex -= 1;
      if (typeof window !== 'undefined') window.hindenburgIntroIndex = hindenburgIntroIndex;
      hindenburgIntroSync();
    }
  };
  root.querySelector('#intro-next').onclick = function () {
    if (hindenburgIntroIndex >= hindenburgIntroSlides().length - 1) hindenburgFinishIntro();
    else {
      hindenburgIntroIndex += 1;
      if (typeof window !== 'undefined') window.hindenburgIntroIndex = hindenburgIntroIndex;
      hindenburgIntroSync();
    }
  };
  root.querySelector('#intro-skip').onclick = function () { hindenburgFinishIntro(); };
}

function hindenburgInstallIntro() {
  if (hindenburgIntroReady || typeof document === 'undefined') return;
  hindenburgIntroReady = true;
  hindenburgEnsureIntro();
  if (typeof newGame === 'function' && !newGame.hindenburgIntroWrapped) {
    const previousNew = newGame;
    newGame = function () {
      const proceed = function () { previousNew(); };
      if (typeof beginAudio === 'function') beginAudio();
      const title = document.querySelector('#titleoverlay');
      if (title) title.hidden = true;
      if (hindenburgIntroSeen()) proceed();
      else hindenburgOpenIntro({mode: 'start', onDone: proceed, restoreTitle: false});
    };
    newGame.hindenburgIntroWrapped = true;
  }
  const card = document.querySelector('#titleoverlay .titlecard');
  if (card && !document.getElementById('intro-replay')) {
    const b = document.createElement('button');
    b.id = 'intro-replay';
    b.type = 'button';
    b.className = 'secondary';
    b.textContent = 'View introduction';
    b.onclick = function () {
      if (typeof beginAudio === 'function') beginAudio();
      hindenburgOpenIntro({mode: 'replay', restoreTitle: true});
    };
    const hint = card.querySelector('p[style]');
    if (hint) card.insertBefore(b, hint);
    else card.append(b);
  }
  if (card && !document.getElementById('music-credit')) {
    const credit = document.createElement('p');
    credit.id = 'music-credit';
    credit.textContent = 'Music: Angela Gheorghiu, Habanera from Carmen (Bizet)';
    card.append(credit);
  }
  const settings = document.getElementById('settings');
  if (settings && !document.getElementById('intro-replay-settings')) {
    const b = document.createElement('button');
    b.id = 'intro-replay-settings';
    b.type = 'button';
    b.textContent = 'View introduction';
    b.onclick = function () {
      settings.classList.remove('open');
      hindenburgOpenIntro({mode: 'replay', restoreTitle: false});
    };
    settings.append(b);
  }
  if (typeof window !== 'undefined') {
    window.hindenburgOpenIntro = hindenburgOpenIntro;
    window.hindenburgIntroSeen = hindenburgIntroSeen;
    window.hindenburgIntroSlides = hindenburgIntroSlides;
  }
}

if (typeof document !== 'undefined') hindenburgInstallIntro();
