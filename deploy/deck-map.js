/* Deck plans for the permanent game. Geometry is a schematic of the
   walkable nodes, not a measured airship. Bow is up. */
function hindenburgDeckSvg(plan, deckId, marker) {
  const places = Object.entries(plan.places).filter(([, p]) => p.deck === deckId);
  const deck = plan.decks.find(d => d.id === deckId);
  const w = plan.width, h = plan.height;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let shapes = '';
  let gaps = '';
  let lines = '';
  let labels = '';
  const onDeck = id => plan.places[id] && plan.places[id].deck === deckId;
  const span = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
  const rectsOf = p => (p && p.rects && p.rects.length) ? p.rects : [{x: p.x, y: p.y, w: p.w, h: p.h}];
  const doorSegmentRects = (p, q) => {
    const tries = [[p, q], [q, p]];
    for (let t = 0; t < tries.length; t++) {
      const a = tries[t][0], b = tries[t][1];
      const ar = a.x + a.w, ab = a.y + a.h, br = b.x + b.w, bb = b.y + b.h;
      if (Math.abs(ar - b.x) <= 0.8 && span(a.y, ab, b.y, bb) >= 14) {
        const y = (Math.max(a.y, b.y) + Math.min(ab, bb)) / 2;
        return [ar - 10, y, ar + 10, y];
      }
      if (Math.abs(ab - b.y) <= 0.8 && span(a.x, ar, b.x, br) >= 14) {
        const x = (Math.max(a.x, b.x) + Math.min(ar, br)) / 2;
        return [x, ab - 10, x, ab + 10];
      }
    }
    return null;
  };
  const doorSegment = (a, b) => {
    const ar = rectsOf(a), br = rectsOf(b);
    for (let i = 0; i < ar.length; i++) {
      for (let j = 0; j < br.length; j++) {
        const seg = doorSegmentRects(ar[i], br[j]);
        if (seg) return seg;
      }
    }
    return null;
  };
  const addGap = seg => {
    const x1 = seg[0], y1 = seg[1], x2 = seg[2], y2 = seg[3];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const horiz = Math.abs(y1 - y2) < 0.2;
    if (horiz) gaps += '<rect x="' + (mx - 4).toFixed(1) + '" y="' + (my - 16).toFixed(1) + '" width="8" height="32" fill="#d6e6f5"/>';
    else gaps += '<rect x="' + (mx - 16).toFixed(1) + '" y="' + (my - 4).toFixed(1) + '" width="32" height="8" fill="#d6e6f5"/>';
  };
  const addDoor = (id, a, b, kind) => {
    const seg = doorSegment(a, b);
    if (!seg) return;
    addGap(seg);
    const x1 = seg[0], y1 = seg[1], x2 = seg[2], y2 = seg[3];
    const dash = kind === 'gated' ? ' stroke-dasharray="4 3"' : '';
    const coords = ' x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"';
    lines += '<line data-link="' + id + '"' + coords + ' stroke="#243044" stroke-width="' + (kind === 'stairs' ? 5 : 4) + '"' + dash + '/>';
  };
  for (const [id, p] of places) {
    const fill = p.label.indexOf('corridor') >= 0 || p.label.indexOf('walkway') >= 0 ? '#e7d2c4' : '#c48b93';
    const rs = rectsOf(p);
    shapes += '<g data-place="' + id + '">';
    for (let i = 0; i < rs.length; i++) {
      const r = rs[i];
      shapes += '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="2" fill="' + fill + '" stroke="#243044" stroke-width="4"/>';
    }
    shapes += '</g>';
    const lab = rs[0];
    labels += '<text x="' + (lab.x + lab.w / 2) + '" y="' + (lab.y + lab.h / 2) + '" text-anchor="middle" fill="#1c2430" font-family="Georgia, serif" font-size="13">' + esc(p.label) + '</text>';
    for (let i = 0; i < rs.length; i++) {
      for (let j = i + 1; j < rs.length; j++) {
        const inner = doorSegmentRects(rs[i], rs[j]);
        if (inner) addGap(inner);
      }
    }
  }

  for (const link of plan.links) {
    if (onDeck(link.a) && onDeck(link.b)) addDoor(link.id, plan.places[link.a], plan.places[link.b], link.kind);
  }
  for (const stub of plan.stubs || []) {
    if (stub.deck !== deckId) continue;
    const box = {x: stub.x, y: stub.y, w: stub.w, h: stub.h};
    const ay = stub.y + stub.h / 2;
    const up = stub.dir === 'up';
    const shaft = up ? '<line x1="0" y1="7" x2="0" y2="-1" stroke="#1d3557" stroke-width="2.5"/>' : '<line x1="0" y1="-7" x2="0" y2="1" stroke="#1d3557" stroke-width="2.5"/>';
    const head = up ? '0,-8 -6,-1 6,-1' : '0,8 -6,1 6,1';
    shapes += '<g data-transfer="1" data-arrow="shaft"><rect x="' + stub.x + '" y="' + stub.y + '" width="' + stub.w + '" height="' + stub.h + '" fill="#f3d48a" stroke="#243044" stroke-width="3"/>' +
      '<g transform="translate(' + (stub.x + 16) + ' ' + ay + ')">' + shaft + '<polygon points="' + head + '" fill="#1d3557"/></g>' +
      '<text x="' + (stub.x + stub.w / 2 + 8) + '" y="' + (ay + 4) + '" text-anchor="middle" fill="#1c2430" font-family="Georgia, serif" font-size="11">' + esc(stub.label) + '</text></g>';
    if (stub.from && onDeck(stub.from)) addDoor(stub.link, plan.places[stub.from], box, (plan.links.find(l => l.id === stub.link) || {}).kind);
  }
  let body = shapes + gaps + lines;
  if (marker && plan.places[marker.place] && plan.places[marker.place].deck === deckId) {
    const node = plan.nodes[marker.node] || {};
    const p = plan.places[marker.place];
    const heading = node.heading || 0;
    let x, y;
    if (node.at) {
      x = node.at[0];
      y = node.at[1];
    } else {
      const rad = heading * Math.PI / 180;
      const reach = Math.min(p.w, p.h) * 0.28;
      x = p.x + p.w / 2 + Math.sin(rad) * reach;
      y = p.y + p.h / 2 - Math.cos(rad) * reach;
    }
    body += '<g data-player="1" data-marker="arrow" data-node="' + esc(marker.node) + '" data-heading="' + heading + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + heading + ')">' +
      '<line x1="0" y1="12" x2="0" y2="-4" stroke="#fff8e8" stroke-width="7" stroke-linecap="butt"/>' +
      '<line x1="0" y1="12" x2="0" y2="-4" stroke="#1d3557" stroke-width="3.5" stroke-linecap="butt"/>' +
      '<polygon points="0,-15 -7,-3 7,-3" fill="#1d3557" stroke="#fff8e8" stroke-width="1.5"/>' +
      '</g>';
  }
  body += labels;
  const title = deck ? deck.name : deckId;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(title) + ' game schematic, bow up">' +
    '<rect width="' + w + '" height="' + h + '" fill="#d6e6f5"/>' +
    '<text x="16" y="18" fill="#1c2430" font-family="Georgia, serif" font-size="14" font-weight="700">' + esc(title) + '</text>' +
    '<text x="16" y="' + (h - 28) + '" fill="#1c2430" font-family="Georgia, serif" font-size="11">Game schematic · not a measured blueprint</text>' +
    '<text x="16" y="' + (h - 12) + '" fill="#1c2430" font-family="Georgia, serif" font-size="11">Bow up · port left · starboard right · gap = door · arrow = stair · dashed = gated</text>' +
    body + '</svg>';
}

function hindenburgApplyFacingRings(plan) {
  if (!plan.rings) return;
  plan.nodes = plan.nodes || {};
  for (const ring of plan.rings) {
    const faces = ring.faces.slice().sort((a, b) => a.heading - b.heading);
    const ids = faces.map(f => f.id);
    faces.forEach((face, i) => {
      if (!nodes[face.id]) {
        nodes[face.id] = {
          name: face.name || ring.name,
          facing: face.facing || 'another wall',
          left: null,
          right: null,
          forward: null,
          style: face.style || 'plain'
        };
      }
      const n = nodes[face.id];
      n.left = ids[(i + 3) % 4];
      n.right = ids[(i + 1) % 4];
      if (face.name) n.name = face.name;
      if (face.facing) n.facing = face.facing;
      if (face.keepForward) n.forward = HINDENBURG_NOOK_LAND[window.nookOrigin] || face.forward || null;
      else n.forward = face.forward || null;
      n.doors = face.doors || [];
      plan.nodes[face.id] = {place: ring.place, heading: face.heading, at: ring.at, stand: ring.stand};
    });
  }
}

function hindenburgPlaceArrows() {
  const verbs = document.querySelector('.verbs');
  if (!verbs || verbs.dataset.arrows === '1') return;
  verbs.dataset.arrows = '1';
  verbs.classList.add('arrowcol');
  verbs.setAttribute('aria-label', 'Turn and move');
  verbs.innerHTML = '';
  ['navleft', 'navforward', 'navright'].forEach(id => {
    const button = document.getElementById(id);
    if (button) verbs.append(button);
  });
  let back = document.getElementById('navback');
  if (!back) {
    back = document.createElement('button');
    back.id = 'navback';
    back.type = 'button';
    back.textContent = '↩';
    back.setAttribute('aria-label', 'Return the way you came');
  }
  verbs.append(back);
  back.onclick = () => hindenburgReturn();
  const label = document.getElementById('viewlabel');
  const dialogue = document.querySelector('.dialogue');
  if (label && dialogue) {
    label.classList.add('viewlabel');
    dialogue.parentElement.insertBefore(label, dialogue);
  }
  const dock = document.querySelector('.navdock');
  if (dock) dock.remove();
}

// ---- Life-size figures: one ground-plane model per room. ----
// hor = eye-level horizon (fraction of picture height); feet = where the soles
// touch the floor; m = the person's real height in metres; x = centre across the
// picture; xp = centre (percent of the frame) when the picture is cropped on a phone.
// Pixels per metre at a depth is (feet - hor) / 1.6 (eye height), so a nearer
// figure is larger, a farther one smaller, and men run about 6% taller than women.
const HINDENBURG_ASPECT = {steward: .348, damina: .352, snardy: .305, colonel: .335, vaunice: .275, potter: .342, bunny: .385, helen: .287, oreo: .35, captain: .347, emilio: .322};
const HINDENBURG_STAGE = {
  lounge_people: {hor: .48, who: {
    'Damina Vontette': {x: .30, feet: .935, m: 1.66, xp: 30},
    'Snardy Vontette': {x: .64, feet: .92, m: 1.28, xp: 74}}},
  lounge_side: {hor: .32, who: {
    'Colonel Landry Stoppard': {x: .17, feet: .93, m: 1.80, xp: 60},
    'Vaunice Charles': {x: .68, feet: .93, m: 1.68, xp: 88}}},
  promenade_side: {hor: .32, who: {
    'Potter McNare': {x: .72, feet: .935, m: 1.76, xp: 66}}},
  corridor_forward: {hor: .58, who: {
    'Manard Toxu': {x: .36, feet: .985, m: 1.78, xp: 32}}},
  bar_counter: {hor: .48, who: {
    'Oreo Malloy': {x: .46, feet: .92, m: 1.78, xp: 46}}},
  office_desk: {hor: .47, who: {
    'Helen Karens': {x: .27, feet: .94, m: 1.66, xp: 34}}},
  keel_walk: {hor: .57, who: {
    'Bunny Treemont': {x: .44, feet: .985, m: 1.72, xp: 42}}},
  control_helm: {hor: .45, who: {
    'Captain Swanson Kyle': {x: .12, feet: .985, m: 1.80, xp: 18},
    'Emilio Estavant': {x: .70, feet: .985, m: 1.76, xp: 80}}}
};

function hindenburgPlaceFigures() {
  const paint = document.querySelector('#scene .paint');
  const spec = HINDENBURG_STAGE[view];
  if (!paint || !spec) return;
  const W = paint.clientWidth;
  const H = paint.clientHeight;
  if (!W || !H) return;
  const img = paint.querySelector('.scene-art');
  const iw = (img && img.naturalWidth) || 768;
  const ih = (img && img.naturalHeight) || 432;
  const sc = Math.max(W / iw, H / ih);
  const offX = (W - iw * sc) / 2;
  const offY = (H - ih * sc) / 2;
  const cropped = iw * sc > W * 1.25;
  paint.querySelectorAll('.cast-figure').forEach(el => {
    const f = spec.who[el.dataset.person];
    if (!f) return;
    const asp = HINDENBURG_ASPECT[hindenburgCastId(el.dataset.person)] || .34;
    const hPx = (f.feet - spec.hor) / 1.6 * f.m * ih * sc;
    const feetPx = offY + f.feet * ih * sc;
    const wPx = hPx * asp;
    let cx = cropped && f.xp != null ? W * f.xp / 100 : offX + f.x * iw * sc;
    cx = Math.max(wPx / 2 + 2, Math.min(W - wPx / 2 - 2, cx));
    el.style.height = (hPx / H * 100) + '%';
    el.style.bottom = ((H - feetPx) / H * 100) + '%';
    el.style.left = (cx / W * 100) + '%';
    el.style.width = 'auto';
    el.style.aspectRatio = String(asp);
    el.style.transform = 'translateX(-50%)';
  });
}

function hindenburgSceneActions() {
  const paint = document.querySelector('#scene .paint');
  if (!paint) return;
  paint.querySelectorAll('.actbtn:not([data-act="climb"])').forEach(el => el.remove());
  const photoPeople = {
    lounge_people: {'Damina Vontette': 'photo-damina', 'Snardy Vontette': 'photo-snardy'}
  };
  const inPhoto = photoPeople[view] || {};
  if (view === 'washroom_stall') {
    paint.querySelectorAll('.wash-basin, .wash-door, [data-sink], [data-move]').forEach(el => el.remove());
    let toilet = paint.querySelector('[data-wash="toilet"]');
    if (!toilet) {
      toilet = document.createElement('button');
      toilet.type = 'button';
      toilet.className = 'wash-toilet';
      toilet.dataset.wash = 'toilet';
      toilet.setAttribute('aria-label', 'Toilet');
      paint.append(toilet);
    }
    toilet.onclick = () => hindenburgExamine({title: 'Toilet', icon: '🚽', text: 'A plain white toilet beside the tub. The curtain is the only place to hide.'});
    const shower = paint.querySelector('[data-wash="shower"]');
    if (shower) {
      shower.setAttribute('aria-label', 'Shower');
      shower.classList.add('exit-hot');
      shower.onclick = () => hindenburgExamine({title: 'Shower', icon: '🚿', text: 'The only shower aboard any airship, and the one place nobody looks twice at a closed curtain.'});
    }
  }
  paint.querySelectorAll('[data-person]').forEach(el => {
    const name = el.dataset.person;
    if (inPhoto[name]) el.classList.add('in-photo', inPhoto[name]);
    el.classList.add('exit-hot');
    el.style.cursor = 'pointer';
    el.setAttribute('aria-label', 'Talk to ' + name);
    let caption = el.querySelector(':scope > .exit-label');
    if (!caption) {
      caption = document.createElement('span');
      caption.className = 'exit-label';
      el.append(caption);
    }
    caption.textContent = hindenburgFigureCaption(name);
    el.onclick = () => choose(name);
    hindenburgDressFigure(el, name);
  });
  const figures = [...paint.querySelectorAll('.cast-figure')];
  const standGrade = {
    lounge_people: 'warm', lounge_side: 'warm', corridor_forward: 'warm',
    office_desk: 'warm', bar_counter: 'warm', promenade_side: 'sunset',
    keel_walk: 'keel', control_helm: 'cool'
  };
  figures.forEach((el, i) => {
    el.classList.remove('grade-warm', 'grade-sunset', 'grade-keel', 'grade-cool');
    if (standGrade[view]) el.classList.add('grade-' + standGrade[view]);
    if (HINDENBURG_STAGE[view] && HINDENBURG_STAGE[view].who[el.dataset.person]) {
      // size and place come from hindenburgPlaceFigures()
    } else {
      const count = figures.length;
      el.style.left = (count === 1 ? 40 : (i === 0 ? 24 : 58)) + '%';
    }
  });
  hindenburgPlaceFigures();
  hindenburgFitCaptions();
  paint.querySelectorAll('[data-object]').forEach(el => {
    const kind = el.dataset.object || 'object';
    const label = kind === 'trunk' ? 'Trunk' : 'Desk';
    el.style.cursor = 'pointer';
    el.setAttribute('aria-label', label);
    if (!el.querySelector('.exit-label')) {
      const s = document.createElement('span');
      s.className = 'exit-label';
      s.textContent = label;
      el.append(s);
    }
    el.onclick = () => hindenburgExamine({
      title: label,
      icon: kind === 'trunk' ? '🧳' : '🖋️',
      text: kind === 'trunk' ? 'An empty steamer trunk. This cabin is made up for a passenger who is not using it.' : 'The writing desk holds a glass of water and an old timetable. Nothing you can take.'
    });
  });
  const note = paint.querySelector('.notehot');
  if (note) {
    note.style.cursor = 'pointer';
    note.setAttribute('aria-label', 'Steward’s Note');
    if (!note.querySelector('.exit-label')) {
      const s = document.createElement('span');
      s.className = 'exit-label';
      s.textContent = 'Steward’s Note';
      note.append(s);
    }
  }
  const hatch = paint.querySelector('.hatch');
  if (hatch) {
    hatch.style.cursor = 'pointer';
    hatch.setAttribute('aria-label', 'Keel Hatch');
    hatch.onclick = () => {
      const bunny = ai['Bunny Treemont'];
      if (bunny && bunny.route && gamePhase() !== 'approach') ACTS.wait();
      else ACTS.hatch();
    };
  }
  const sinks = {
    washroom_basins: {context: true, label: 'Wash Basins'},
    bar_counter: {context: false, label: 'Bar Counter', npc: 'Oreo Malloy'}
  };
  if (sinks[view] && !paint.querySelector('[data-sink]')) {
    const spec = sinks[view];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'photo-exit exit-hot exit-sink';
    b.dataset.sink = view;
    b.setAttribute('aria-label', spec.label);
    const s = document.createElement('span');
    s.className = 'exit-label';
    s.textContent = hindenburgSink === view ? 'Turn Off' : spec.label;
    b.append(s);
    b.onclick = () => {
      if (hindenburgSink === view) {
        hindenburgStopWater();
        s.textContent = spec.label;
        narrate('You turn the tap off.');
        return;
      }
      hindenburgSink = view;
      hindenburgStartWater();
      s.textContent = 'Turn Off';
      if (spec.context) {
        narrate('You turn on the basin. The stream is thin, more like a siphon than a shower.');
        return;
      }
      narrate('You turn on the tap. Water runs into the bar sink.');
      const npc = ai[spec.npc];
      if (!npc) return;
      const memory = 'the stranger turned on the bar tap and left the water running';
      npc.heard = npc.heard || [];
      if (!npc.heard.includes(memory)) {
        npc.heard.push(memory);
        npc.heard = npc.heard.slice(-8);
      }
      const first = !npc.sinkNoted;
      npc.sinkNoted = true;
      line(spec.npc, first
        ? 'Turn that off. This is a bar, not the washroom.'
        : 'The tap again? Shut it off before someone slips.');
    };
    paint.append(b);
  }
  if (view === 'tour_end' && !paint.querySelector('[data-act="tourend"]')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'photo-exit exit-hot';
    b.dataset.act = 'tourend';
    b.setAttribute('aria-label', 'Hang Back');
    const s = document.createElement('span');
    s.className = 'exit-label';
    s.textContent = 'Hang Back';
    b.append(s);
    b.onclick = () => ACTS.tourend();
    paint.append(b);
  }
  const scene = document.querySelector('#scene');
  if (scene && scene.dataset.examineBound !== '1') {
    scene.dataset.examineBound = '1';
    scene.addEventListener('click', e => {
      const t = e.target;
      if (!(t.id === 'scene' || t.classList.contains('scene-art') || t.classList.contains('paint') || t.classList.contains('ceiling') || t.classList.contains('perspective-floor'))) return;
      const n = nodes[view];
      if (!n) return;
      if (typeof selected !== 'undefined' && selected) narrate('You consider using the ' + selected + '. There is no obvious use for it here.');
      else narrate('You examine the ' + n.name.toLowerCase() + '. ' + (n.style === 'corridor' ? 'Narrow passages lead toward the passenger cabins.' : 'Every detail seems ordinary, which makes your knowledge of the approaching disaster harder to bear.'));
    });
  }
}

const hindenburgPath = [];
let hindenburgSink = null;
let hindenburgWater = null;

function hindenburgAudio() {
  if (typeof audioOn !== 'undefined' && !audioOn) return null;
  try {
    if ((!audioCtx) && typeof beginAudio === 'function') beginAudio();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx || null;
  } catch (err) {
    return null;
  }
}

function hindenburgRattle() {
  const ctx = hindenburgAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.035), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 90);
  }
  const out = master || ctx.destination;
  [0, 0.045, 0.085, 0.13].forEach((when, n) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 720 + n * 90;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(filter).connect(gain).connect(out);
    src.start(now + when);
  });
}

// The unmarked brass key opens exactly one painted door: the left nameplate door
// (crew access) in the B-deck main corridor. Every other locked door rattles.
// The stairs to A deck are never locked, so the key is a shortcut, not a gate.
const HINDENBURG_KEY_DOORS = {
  bdeck_corr_office: {
    item: 'Key',
    dest: 'b_crew_n',
    label: 'Enter B-Deck Crew Access',
    slot: 'exit-left door-crew',
    text: 'The brass key turns with a dry click. The nameplate door swings in on a narrow crew passage.'
  }
};
if (typeof window !== 'undefined') window.hindenburgUnlocked = window.hindenburgUnlocked || {};

function hindenburgHasItem(name) {
  return typeof gameItems !== 'undefined' && gameItems.some(item => item.name === name);
}

function hindenburgUnlockSound() {
  window.hindenburgLastSound = 'unlock';
  const ctx = hindenburgAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const out = master || ctx.destination;
  [[0, 1700, 0.18], [0.07, 950, 0.22], [0.2, 140, 0.32]].forEach(([when, freq, vol]) => {
    const osc = ctx.createOscillator();
    osc.type = when > 0.15 ? 'sine' : 'square';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now + when);
    gain.gain.exponentialRampToValueAtTime(0.001, now + when + 0.09);
    osc.connect(gain).connect(out);
    osc.start(now + when);
    osc.stop(now + when + 0.1);
  });
}

function hindenburgLocked() {
  const door = HINDENBURG_KEY_DOORS[view];
  const holding = typeof selected !== 'undefined' ? selected : '';
  if (door && !window.hindenburgUnlocked[view] && holding === door.item && hindenburgHasItem(door.item)) {
    window.hindenburgUnlocked[view] = true;
    selected = '';
    hindenburgUnlockSound();
    narrate(door.text);
    if (typeof saveGame === 'function') saveGame();
    travel(door.dest);
    return;
  }
  hindenburgRattle();
  if (holding === 'Key' && hindenburgHasItem('Key')) {
    narrate('You try the brass key. It does not fit this lock.');
  } else if (door && !window.hindenburgUnlocked[view] && hindenburgHasItem(door.item)) {
    narrate('It\'s locked. The brass key in your pocket might fit: open the key in your items and press Use, then tap the door.');
  } else {
    narrate('It\'s locked.');
  }
}

function hindenburgDoorSound() {
  const ctx = hindenburgAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.16), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 32);
  }
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 380;
  const out = master || ctx.destination;
  [0, 0.2].forEach((when, n) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = n ? 0.45 : 0.85;
    src.connect(filter).connect(gain).connect(out);
    src.start(now + when);
  });
}

function hindenburgStopWater() {
  hindenburgSink = null;
  if (!hindenburgWater) return;
  try { hindenburgWater.stop(); } catch (err) {}
  hindenburgWater = null;
}

function hindenburgStartWater() {
  if (hindenburgWater) {
    try { hindenburgWater.stop(); } catch (err) {}
    hindenburgWater = null;
  }
  const ctx = hindenburgAudio();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 800;
  const gain = ctx.createGain();
  gain.gain.value = 0.2;
  src.connect(filter).connect(gain).connect(master || ctx.destination);
  src.start();
  hindenburgWater = src;
}

function hindenburgInstallTravel(plan) {
  if (travel.hindenburgWrapped) return;
  const orig = travel;
  function wrapped(dest) {
    if (!dest || busy || dest === view) return;
    const fromPlace = plan.nodes[view] && plan.nodes[view].place;
    const toPlace = plan.nodes[dest] && plan.nodes[dest].place;
    if (!wrapped.skipHistory) hindenburgPath.push(view);
    const walkingForward = nodes[view] && (nodes[view].forward === dest || (document.getElementById('navforward') && document.getElementById('navforward').dataset.dest === dest));
    if (fromPlace && toPlace && fromPlace !== toPlace) { hindenburgDoorSound(); window.hindenburgDoorUsed = true; }
    const guide = window.hindenburgGuide;
    if (guide && !guide.done && guide.step === 0 && toPlace && toPlace !== 'washroom') guide.step = 1;
    else if (walkingForward) hindenburgFootstep();
    if (hindenburgSink && hindenburgSink !== dest) hindenburgStopWater();
    orig(dest);
  }
  wrapped.skipHistory = false;
  wrapped.hindenburgWrapped = true;
  travel = wrapped;
}

function hindenburgReturn() {
  if (typeof busy !== 'undefined' && busy) return;
  if (!hindenburgPath.length) {
    if (window.hindenburgDoorUsed) narrate('There is nowhere further back to return to.');
    else narrate('You have not come through a door yet.');
    return;
  }
  const prev = hindenburgPath.pop();
  travel.skipHistory = true;
  travel(prev);
  travel.skipHistory = false;
}

// Ladder to the rings: arrive facing away from the hatch (Starboard Cell) and
// come back down onto the walkway facing the way the climb started from.
const HINDENBURG_NOOK_LAND = {keel_back: 'keel_walk', tour_cells: 'tour_cells_w'};
let hindenburgViewNow = null;
let hindenburgViewPrev = null;
function hindenburgMountDeckHud(plan) {
  window.hindenburgPlan = plan;
  hindenburgInstallTravel(plan);
  hindenburgApplyFacingRings(plan);
  hindenburgPlaceArrows();
  if (document.getElementById('deckhud')) return;
  const left = document.querySelector('#navleft');
  const forward = document.querySelector('#navforward');
  const right = document.querySelector('#navright');
  if (left) left.textContent = '←';
  if (forward) forward.textContent = '↑';
  if (right) right.textContent = '→';
  const hud = document.createElement('aside');
  hud.id = 'deckhud';
  hud.hidden = true;
  hud.innerHTML = '<button type="button" id="deckhud-collapse" aria-expanded="true">Hide</button>' +
    '<button type="button" id="deckhud-open" class="deckhud-mini" aria-haspopup="dialog" aria-expanded="false" aria-controls="deckpop">' +
    '<span id="deckhud-where"></span><span id="deckhud-mini"></span></button>';
  const pop = document.createElement('div');
  pop.id = 'deckpop';
  pop.hidden = true;
  pop.innerHTML = '<div class="deckpop-card" role="dialog" aria-modal="true" aria-label="Deck plan"><button type="button" id="deckpop-close">Close</button>' +
    '<label>Deck <select id="deckhud-deck"></select></label><p id="deckhud-facing"></p><div id="deckhud-full"></div></div>';
  document.body.append(hud, pop);
  const select = pop.querySelector('#deckhud-deck');
  for (const deck of plan.decks) {
    const o = document.createElement('option');
    o.value = deck.id;
    o.textContent = deck.name;
    select.append(o);
  }
  let phone = false;
  try { phone = window.matchMedia('(max-width: 700px)').matches; } catch (e) { phone = false; }
  let collapsed = phone;
  let open = false;
  let chosen = null;
  function placeId(nodeId) {
    return plan.nodes[nodeId] ? plan.nodes[nodeId].place : null;
  }
  function exitText() {
    const n = nodes[view];
    if (!n || !n.forward || !nodes[n.forward]) return 'Forward: no door on this facing.';
    const there = nodes[n.forward];
    if (placeId(n.forward) === placeId(view)) return 'Forward: farther along ' + plan.places[placeId(view)].label + '.';
    return 'Forward: ' + there.name + '.';
  }
  function currentExits() {
    const here = placeId(view);
    const out = [];
    if (!here || !nodes[view]) return out;
    const dest = nodes[view].forward;
    if (dest && nodes[dest] && plan.nodes[dest] && placeId(dest) !== here) {
      const link = plan.links.find(l => (l.a === here && l.b === placeId(dest)) || (l.b === here && l.a === placeId(dest)));
      if (link) out.push({link: link.id, dest, label: 'Enter ' + nodes[dest].name});
    }
    if (view === 'crew_door') out.push({link: 'bcorridor-tour', dest: null, gated: 'tour', label: 'Join escorted tour'});
    if (view === 'tour_cells') out.push({link: 'tour-cells-nook', dest: null, gated: 'climb', label: 'Climb to the upper rings'});
    if (view === 'keel_back') out.push({link: 'keel-nook', dest: null, gated: 'climb', label: 'Climb to the upper rings'});
    return out;
  }
  function useExit(exit) {
    if (!exit.gated) { travel(exit.dest); return; }
    if (exit.gated === 'tour') {
      const before = view;
      ACTS.tour();
      if (view === before) narrate('The escorted tour is not gathering now. It meets at the crew door in the daytime, before Bunny has already taken a group.');
      return;
    }
    const button = document.querySelector('#scene [data-act="climb"]');
    if (button) { button.click(); return; }
    narrate('The ladder into the upper rings stays hidden until you notice the glimmer.');
  }
  function wirePopupDoors() {
    const exits = currentExits();
    pop.querySelectorAll('[data-link]').forEach(el => {
      const exit = exits.find(x => x.link === el.dataset.link);
      el.style.cursor = exit ? 'pointer' : '';
      if (!exit) { el.onclick = null; return; }
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      title.textContent = exit.label;
      el.append(title);
      const go = () => { open = false; pop.hidden = true; useExit(exit); };
      el.onclick = go;
      el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    pop.querySelectorAll('[data-place]').forEach(el => {
      const place = el.dataset.place;
      const visited = window.hindenburgVisited && window.hindenburgVisited[place];
      const locked = hindenburgPlaceLocked(place);
      const rect = el.querySelector('rect');
      if (!visited || locked) {
        el.style.cursor = '';
        el.onclick = null;
        if (rect) rect.setAttribute('stroke', '#8d7358');
        return;
      }
      el.style.cursor = 'pointer';
      if (rect) { rect.setAttribute('stroke', '#f5d895'); rect.setAttribute('stroke-width', '3'); }
      const tip = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      tip.textContent = 'Travel here';
      el.append(tip);
      const goPlace = () => {
        const dest = (window.hindenburgVisitedFace && window.hindenburgVisitedFace[place]) || hindenburgFaceFor(place);
        if (!dest || !nodes[dest]) return;
        open = false;
        pop.hidden = true;
        travel(dest);
      };
      el.onclick = e => { e.stopPropagation(); goPlace(); };
    });
  }
  function exitLabel(dest) {
    if (view === 'washroom_door') return 'Exit to B-deck corridor';
    if (placeId(dest) && placeId(dest) === placeId(view)) return 'Continue forward';
    return 'Enter ' + nodes[dest].name;
  }
  function visibleExit(label) {
    if (label === 'Exit to B-deck corridor') return 'B-deck corridor';
    if (!label || label === 'Continue forward' || label.startsWith('Exit ')) return label;
    return label.replace(/^Enter /, '').replace(/^(?:B-Deck|A-Deck) /, '');
  }
  function labelExit(el, dest) {
    const label = exitLabel(dest);
    el.classList.add('exit-hot', 'exit-shown');
    el.style.cursor = 'pointer';
    el.setAttribute('aria-label', label);
    if (el.tabIndex < 0) el.tabIndex = 0;
    if (el.tagName !== 'BUTTON' && !el.getAttribute('role')) el.setAttribute('role', 'button');
    let s = el.querySelector(':scope > .exit-label');
    if (!s) {
      s = document.createElement('span');
      s.className = 'exit-label';
      el.append(s);
    }
    s.textContent = visibleExit(label);
  }
  function addHotspot(dest, label, extraClass) {
    const paint = document.querySelector('#scene .paint') || document.querySelector('#scene');
    if (!paint || !dest) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'photo-exit exit-hot exit-shown ' + (extraClass || 'exit-forward');
    b.dataset.move = dest;
    b.setAttribute('aria-label', label);
    const s = document.createElement('span');
    s.className = 'exit-label';
    s.textContent = visibleExit(label);
    b.append(s);
    b.onclick = () => travel(dest);
    paint.append(b);
  }
  function addGated(kind, label, extraClass) {
    const paint = document.querySelector('#scene .paint');
    if (!paint || paint.querySelector('[data-gated="' + kind + '"]')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'photo-exit exit-hot ' + extraClass;
    b.style.cursor = 'pointer';
    b.dataset.gated = kind;
    b.setAttribute('aria-label', label);
    const s = document.createElement('span');
    s.className = 'exit-label';
    s.textContent = label;
    b.append(s);
    b.onclick = () => useExit({gated: kind, dest: null, label: label});
    paint.append(b);
  }
  function addLockedHotspot(key) {
    const paint = document.querySelector('#scene .paint') || document.querySelector('#scene');
    if (!paint || !key || paint.querySelector('[data-move="' + key + '"]')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'photo-exit exit-hot exit-shown exit-locked';
    b.dataset.move = key;
    b.setAttribute('aria-label', "It's locked.");
    const s = document.createElement('span');
    s.className = 'exit-label';
    s.textContent = "It's locked.";
    b.append(s);
    b.onclick = ev => { ev.stopPropagation(); hindenburgLocked(); };
    paint.append(b);
  }
  function samePlace(dest) {
    return plan.nodes[view] && plan.nodes[dest] && plan.nodes[dest].place === plan.nodes[view].place;
  }
  function ensureExits() {
    const n = nodes[view];
    const paint = document.querySelector('#scene .paint');
    if (!n || !paint) return;
    const dest = n.forward && nodes[n.forward] ? n.forward : '';
    const extras = (n.doors || []).filter(d => d && d.dest && nodes[d.dest] && d.dest !== dest);
    const keyDoor = HINDENBURG_KEY_DOORS[view];
    const opened = !!(keyDoor && window.hindenburgUnlocked[view]);
    if (opened && !extras.some(d => d.dest === keyDoor.dest)) extras.push({dest: keyDoor.dest, label: keyDoor.label, slot: keyDoor.slot});
    const hits = (typeof HINDENBURG_DOORS === 'undefined' ? null : HINDENBURG_DOORS[view]) || {};
    const lockedKeys = Object.keys(hits).filter(key => key !== 'tour' && key !== 'climb' && !nodes[key] && !(opened && key === 'locked'));
    if (!extras.length) {
      paint.querySelectorAll('[data-move]').forEach(el => {
        if (lockedKeys.includes(el.dataset.move)) return;
        if (dest && el.dataset.move !== dest) el.dataset.move = dest;
      });
    }
    const forwardSlot = {
      bdeck_stairs_up: 'exit-stairs-up',
      bdeck_stairs_door: 'exit-stairs-door',
      bdeck_corr_office: 'exit-hall'
    };
    if (dest) {
      let el = paint.querySelector('[data-move="' + dest + '"]');
      if (!el) {
        addHotspot(dest, exitLabel(dest), forwardSlot[view] || 'exit-forward');
        el = paint.querySelector('[data-move="' + dest + '"]');
      } else if (forwardSlot[view]) {
        forwardSlot[view].split(' ').forEach(c => el.classList.add(c));
      }
      if (el) labelExit(el, dest);
    }
    extras.forEach(d => {
      if (paint.querySelector('[data-move="' + d.dest + '"]')) return;
      addHotspot(d.dest, d.label || exitLabel(d.dest), d.slot || 'exit-left');
    });
    if (view === 'crew_door') addGated('tour', 'Join escorted tour', 'exit-gated');
    if (view === 'tour_cells' || view === 'keel_back') addGated('climb', 'Climb to the upper rings', 'exit-climb');
    lockedKeys.forEach(key => addLockedHotspot(key));
    // A bare door hotspot with no destination sits on no door in the art; drop it.
    paint.querySelectorAll('.doorway').forEach(el => {
      const d = el.dataset.move;
      if (!d || (!nodes[d] && !lockedKeys.includes(d))) el.remove();
    });
    paint.querySelectorAll('[data-move]').forEach(el => {
      const dest = el.dataset.move;
      el.style.cursor = 'pointer';
      if (!dest || !nodes[dest]) {
        el.onclick = ev => { ev.stopPropagation(); hindenburgLocked(); };
        return;
      }
      el.onclick = ev => { ev.stopPropagation(); travel(dest); };
    });
    paint.querySelectorAll('[data-gated]').forEach(el => {
      const kind = el.dataset.gated;
      el.style.cursor = 'pointer';
      el.onclick = ev => {
        ev.stopPropagation();
        const open = kind === 'tour' ? (typeof tourOpen === 'function' && tourOpen()) : !!paint.querySelector('[data-act="climb"]');
        if (open) { useExit({gated: kind, dest: null, label: el.getAttribute('aria-label') || ''}); return; }
        hindenburgLocked();
      };
    });
    if (paint.classList.contains('has-art') || paint.querySelector('.scene-art')) {
      paint.querySelectorAll('.r11-berth,.r11-basin,.r11-desk,.r11-wardrobe,.r11-bell,.r11-shoes,.r11-sheet,.r11-card,.r11-rules,.r11-door').forEach(el => {
        const keep = el.dataset.move && nodes[view] && el.dataset.move === nodes[view].forward;
        if (!keep) el.remove();
      });
    }
  }
  function placePhotoHits() {
    const hits = (typeof HINDENBURG_DOORS === 'undefined' ? null : HINDENBURG_DOORS[view]) || {};
    const shower = view === 'washroom_stall' ? {shower: [0.34, 0.12, 0.30, 0.70], toilet: [0.66, 0.48, 0.16, 0.32]} : {};
    const spec = Object.assign({}, hits, shower);
    const keyDoor = HINDENBURG_KEY_DOORS[view];
    if (keyDoor && window.hindenburgUnlocked[view] && spec.locked) {
      spec[keyDoor.dest] = spec.locked;
      delete spec.locked;
    }
    const paint = document.querySelector('#scene .paint');
    const img = paint && paint.querySelector('.scene-art');
    if (!spec || !paint || !img) return;
    const boxW = paint.clientWidth;
    const boxH = paint.clientHeight;
    if (!boxW || !boxH) return;
    const imgW = img.naturalWidth || 768;
    const imgH = img.naturalHeight || 432;
    const scale = Math.max(boxW / imgW, boxH / imgH);
    const offX = (boxW - imgW * scale) / 2;
    const offY = (boxH - imgH * scale) / 2;
    Object.keys(spec).forEach(key => {
      const el = paint.querySelector('[data-move="' + key + '"], [data-wash="' + key + '"], [data-gated="' + key + '"]');
      if (!el) return;
      const r = spec[key];
      delete el.dataset.settled;
      delete el.dataset.orig;
      el.removeAttribute('data-cropped');
      el.style.pointerEvents = '';
      el.style.left = (offX + r[0] * imgW * scale) + 'px';
      el.style.top = (offY + r[1] * imgH * scale) + 'px';
      el.style.width = (r[2] * imgW * scale) + 'px';
      el.style.height = (r[3] * imgH * scale) + 'px';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    });
  }
  function placeVectorHits() {
    const paint = document.querySelector('#scene .paint');
    if (!paint || paint.classList.contains('has-art') || paint.querySelector('.scene-art')) return;
    paint.querySelectorAll('[data-move]').forEach(el => {
      el.style.left = '41%';
      el.style.width = '18%';
      el.style.height = '26%';
      el.style.top = 'auto';
      el.style.bottom = '6%';
      el.style.right = 'auto';
      el.style.background = 'transparent';
      el.style.border = '0';
    });
  }
  function paintHud() {
    hindenburgApplyFacingRings(plan);
    const started = document.querySelector('#titleoverlay') && document.querySelector('#titleoverlay').hidden;
    hud.hidden = !started;
    if (!started || !plan.nodes[view]) return;
    ensureExits();
    hindenburgSceneActions();
    hindenburgExitStrip();
    hindenburgPlaceFigures();
    placePhotoHits();
    hindenburgSettleHotspots();
    if (hindenburgExitStripNeed()) { hindenburgPlaceFigures(); placePhotoHits(); hindenburgSettleHotspots(); }
    placeVectorHits();
    hindenburgFitCaptions();
    const meta = plan.nodes[view];
    const place = plan.places[meta.place];
    if (!chosen || !open) chosen = place.deck;
    select.value = chosen;
    if (narrowNow()) collapsed = true; // phone: only the Map button, which opens the full map
    hud.classList.toggle('is-collapsed', collapsed);
    hud.querySelector('#deckhud-collapse').setAttribute('aria-expanded', String(!collapsed));
    hud.querySelector('#deckhud-collapse').textContent = collapsed ? 'Map' : 'Hide';
    hud.querySelector('#deckhud-open').hidden = collapsed;
    hud.querySelector('#deckhud-open').setAttribute('aria-expanded', String(open));
    const marker = {node: view, place: meta.place};
    hud.querySelector('#deckhud-where').textContent = plan.places[meta.place].label;
    hud.querySelector('#deckhud-mini').innerHTML = collapsed ? '' : hindenburgDeckSvg(plan, place.deck, marker);
    pop.hidden = !open;
    if (open) {
      pop.querySelector('#deckhud-full').innerHTML = hindenburgDeckSvg(plan, chosen, chosen === place.deck ? marker : null);
      const here = chosen === place.deck ? 'You are here. ' : 'You are on ' + plan.decks.find(d => d.id === place.deck).name + '. ';
      pop.querySelector('#deckhud-facing').textContent = here + 'Facing: ' + nodes[view].facing + '. ' + exitText() + ' Gold rooms can be travelled to.';
      wirePopupDoors();
    }
  }
  const narrowNow = () => { try { return window.matchMedia('(max-width: 700px)').matches; } catch (err) { return false; } };
  function setOpen(next) {
    open = next;
    if (open && !narrowNow()) collapsed = false;
    paintHud();
  }
  hud.querySelector('#deckhud-collapse').onclick = e => {
    e.stopPropagation();
    let narrow = false;
    try { narrow = window.matchMedia('(max-width: 700px)').matches; } catch (err) { narrow = false; }
    if (narrow) { collapsed = true; setOpen(!open); return; } // phone: one tap opens the full map
    collapsed = !collapsed;
    if (collapsed) open = false;
    paintHud();
  };
  hud.querySelector('#deckhud-open').onclick = () => setOpen(!open);
  pop.querySelector('#deckpop-close').onclick = () => setOpen(false);
  pop.addEventListener('click', e => { if (e.target === pop) setOpen(false); });
  select.onchange = () => { chosen = select.value; paintHud(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });
  window.addEventListener('resize', () => { hindenburgExitStrip(); hindenburgPlaceFigures(); placePhotoHits(); hindenburgSettleHotspots(); if (hindenburgExitStripNeed()) { hindenburgPlaceFigures(); placePhotoHits(); hindenburgSettleHotspots(); } hindenburgFitCaptions(); });
  const prevDraw = draw;
  draw = function () {
    if (view !== hindenburgViewNow) { hindenburgViewPrev = hindenburgViewNow; hindenburgViewNow = view; }
    if (view === 'girder_nook' && HINDENBURG_NOOK_LAND[hindenburgViewPrev]) {
      window.nookOrigin = hindenburgViewPrev;
      prevDraw.apply(this, arguments); // fires the first-climb narration and visit flags
      view = 'girder_n';
      hindenburgViewNow = view;
    }
    hindenburgApplyFacingRings(plan);
    const result = prevDraw.apply(this, arguments);
    hindenburgApplyFacingRings(plan);
    const label = document.getElementById('viewlabel');
    if (label && nodes[view]) label.textContent = nodes[view].name + ' · ' + nodes[view].facing;
    hindenburgRememberVisit();
    hindenburgSyncForward();
    paintHud();
    hindenburgExitLine();
    hindenburgSpeakPrompt();
    hindenburgGuideTick();
    if (typeof hindenburgSnapLog === 'function') hindenburgSnapLog();
    return result;
  };
  paintHud();
  if (!window.hindenburgCastHooked) {
    window.hindenburgCastHooked = true;
    let playerLine = '';
    const previousLine = line;
    line = function (name, msg, cls) {
      previousLine(name, msg, cls);
      // One mood pick per spoken line, no timers: the player's line may
      // startle the listener, and each NPC line sets its own expression.
      if (cls === 'you') {
        playerLine = msg || '';
        const listener = typeof who === 'string' ? who : '';
        const moved = hindenburgPlayerMood(playerLine);
        if (listener && moved && hindenburgCastId(listener)) {
          hindenburgLogMood('player', listener, moved, playerLine);
          hindenburgOpenPortrait(listener, moved);
        }
        return;
      }
      if ((!cls || cls === 'npc') && hindenburgCastId(name)) {
        const relayMood = (typeof window !== 'undefined' && window.hindenburgReplyMood) || '';
        const picked = hindenburgReactionMood(playerLine, msg || '', relayMood);
        hindenburgLogMood('npc', name, picked, msg || '');
        hindenburgOpenPortrait(name, picked);
      }
    };
    const previousChoose = choose;
    choose = function (name) {
      playerLine = '';
      previousChoose(name);
    };
  }
}

const HINDENBURG_CAST = {
  'Manard Toxu': 'steward',
  'Damina Vontette': 'damina',
  'Snardy Vontette': 'snardy',
  'Colonel Landry Stoppard': 'colonel',
  'Vaunice Charles': 'vaunice',
  'Potter McNare': 'potter',
  'Bunny Treemont': 'bunny',
  'Helen Karens': 'helen',
  'Oreo Malloy': 'oreo',
  'Captain Swanson Kyle': 'captain',
  'Emilio Estavant': 'emilio'
};

function hindenburgFaceFor(place) {
  const plan = window.hindenburgPlan;
  if (!plan || !plan.nodes) return '';
  const remembered = window.hindenburgVisitedFace && window.hindenburgVisitedFace[place];
  if (remembered && nodes[remembered]) return remembered;
  return Object.keys(plan.nodes).find(id => plan.nodes[id].place === place && nodes[id]) || '';
}

function hindenburgPlaceLocked(place) {
  const tour = {tour_shoes: 1, tour_cells: 1, tour_tanks: 1, tour_end: 1};
  if (tour[place]) {
    const bunny = typeof ai !== 'undefined' && ai['Bunny Treemont'];
    return !(bunny && bunny.toured);
  }
  if (place === 'nook') return true;
  return false;
}

function hindenburgRememberVisit() {
  const plan = window.hindenburgPlan;
  if (!plan || !plan.nodes || !plan.nodes[view]) return;
  const place = plan.nodes[view].place;
  window.hindenburgVisited = window.hindenburgVisited || {};
  window.hindenburgVisitedFace = window.hindenburgVisitedFace || {};
  window.hindenburgVisited[place] = true;
  window.hindenburgVisitedFace[place] = view;
}

function hindenburgSyncForward() {
  const button = document.getElementById('navforward');
  const n = nodes[view];
  if (!button || !n) return;
  const door = (n.doors || []).find(d => d && d.dest && nodes[d.dest]);
  const dest = n.forward && nodes[n.forward] ? n.forward : (door ? door.dest : '');
  button.disabled = !dest;
  button.dataset.dest = dest || '';
}

// ---- Hotspot layout: nothing overlaps, nothing hangs off the picture, and every exit has a labelled button. ----
function hindenburgSettleHotspots() {
  const paint = document.querySelector('#scene .paint');
  if (!paint || !paint.classList.contains('has-art')) return;
  const box = paint.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const GEO = ['left', 'top', 'width', 'height', 'right', 'bottom'];
  const MIN = 24;
  const els = [...paint.querySelectorAll('.photo-exit, .exit-hot, [data-person], .wash-toilet, .wash-curtain')];
  els.forEach(el => {
    if (el.dataset.settled && el.dataset.orig) {
      const o = JSON.parse(el.dataset.orig);
      GEO.forEach((k, i) => { el.style[k] = o[i]; });
    }
    delete el.dataset.settled;
    delete el.dataset.orig;
    el.removeAttribute('data-cropped');
    el.style.pointerEvents = '';
  });
  const prio = el => {
    if (el.hasAttribute('data-person')) return 4;
    if (el.dataset.act || el.dataset.wash || el.dataset.sink || el.classList.contains('wash-toilet') || el.classList.contains('wash-curtain')) return 3;
    if (/exit-lock/.test(el.className)) return 1;
    return 2;
  };
  const rectOf = el => {
    const b = el.getBoundingClientRect();
    return {l: b.left - box.left, t: b.top - box.top, r: b.right - box.left, b: b.bottom - box.top};
  };
  const apply = (el, r) => {
    if (!el.dataset.orig) el.dataset.orig = JSON.stringify(GEO.map(k => el.style[k]));
    el.dataset.settled = '1';
    el.style.left = r.l + 'px';
    el.style.top = r.t + 'px';
    el.style.width = Math.max(0, r.r - r.l) + 'px';
    el.style.height = Math.max(0, r.b - r.t) + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
  };
  const dead = el => { el.dataset.cropped = '1'; el.style.pointerEvents = 'none'; };
  const movable = el => !el.hasAttribute('data-person') && getComputedStyle(el).transform === 'none';
  const live = [];
  els.forEach(el => {
    const r = rectOf(el);
    if (r.r - r.l <= 0 && r.b - r.t <= 0) return;
    if (!movable(el)) { live.push({el, r, p: prio(el)}); return; }
    const c = {l: Math.max(0, r.l), t: Math.max(0, r.t), r: Math.min(box.width, r.r), b: Math.min(box.height, r.b)};
    if (c.l !== r.l || c.t !== r.t || c.r !== r.r || c.b !== r.b) {
      if (c.r - c.l < MIN || c.b - c.t < MIN) { dead(el); return; }
      apply(el, c);
    }
    live.push({el, r: c, p: prio(el)});
  });
  live.sort((a, b) => b.p - a.p);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const hi = live[i];
      const lo = live[j];
      if (lo.el.dataset.cropped) continue;
      const a = lo.r;
      const b = hi.r;
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w <= 0 || h <= 0) continue;
      const area = w * h;
      const small = Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t));
      if (hi.p === lo.p && area < small * 0.2) continue;
      if (!movable(lo.el)) continue;
      const cand = [
        {l: a.l, t: a.t, r: Math.min(a.r, b.l), b: a.b},
        {l: Math.max(a.l, b.r), t: a.t, r: a.r, b: a.b},
        {l: a.l, t: a.t, r: a.r, b: Math.min(a.b, b.t)},
        {l: a.l, t: Math.max(a.t, b.b), r: a.r, b: a.b}
      ].filter(c => c.r - c.l >= MIN && c.b - c.t >= MIN);
      cand.sort((x, y) => (y.r - y.l) * (y.b - y.t) - (x.r - x.l) * (x.b - x.t));
      if (!cand.length) { dead(lo.el); continue; }
      apply(lo.el, cand[0]);
      lo.r = cand[0];
    }
  }
}

function hindenburgExitStrip() {
  const scene = document.getElementById('scene');
  if (!scene) return;
  let strip = document.getElementById('exitstrip');
  if (!strip) {
    strip = document.createElement('nav');
    strip.id = 'exitstrip';
    strip.setAttribute('aria-label', 'Exits');
    scene.after(strip);
  }
  strip.textContent = '';
  const labelOf = el => {
    const l = [...el.children].find(c => c.classList && c.classList.contains('exit-label'));
    return (l && l.textContent) || el.getAttribute('aria-label') || (el.dataset.move && nodes[el.dataset.move] ? nodes[el.dataset.move].name : '');
  };
  const seen = new Set();
  let locked = null;
  scene.querySelectorAll('.paint [data-move], .paint [data-gated], .paint [data-act="tourend"]').forEach(el => {
    if (/exit-lock/.test(el.className)) { if (!locked) locked = el; return; }
    const label = labelOf(el);
    const key = (el.dataset.move || el.dataset.gated || el.dataset.act) + '|' + label;
    if (!label || seen.has(key)) return;
    seen.add(key);
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => el.click();
    strip.append(b);
  });
  if (locked) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'is-lock';
    b.textContent = '🔒 Locked door';
    b.onclick = () => locked.click();
    strip.append(b);
  }
  strip.hidden = !strip.children.length;
}

// Desktop shows the exits strip only when a door could not be kept tappable in the picture.
function hindenburgExitStripNeed() {
  const strip = document.getElementById('exitstrip');
  const scene = document.getElementById('scene');
  if (!strip || !scene) return false;
  const need = !!scene.querySelector('.paint [data-cropped]');
  const was = strip.hasAttribute('data-need');
  if (need === was) return false;
  if (need) strip.setAttribute('data-need', '1'); else strip.removeAttribute('data-need');
  return true;
}

function hindenburgExitLine() {
  let line = document.getElementById('exitline');
  const label = document.getElementById('viewlabel');
  if (!line && label && label.parentElement) {
    line = document.createElement('div');
    line.id = 'exitline';
    label.after(line);
  }
  if (!line) return;
  const labels = [...document.querySelectorAll('#scene .exit-shown > .exit-label')].map(el => el.textContent).filter(Boolean);
  const unique = [...new Set(labels)];
  line.textContent = unique.length ? 'Exits: ' + unique.join(', ') : 'No exit this way. Turn to look for one.';
}

function hindenburgSpeakLine() {
  const people = document.querySelectorAll('#scene [data-person]').length;
  return people ? 'Tap someone to talk to them' : 'Nobody here to talk to';
}

function hindenburgSpeakPrompt() {
  const speaker = document.getElementById('speaker');
  if (!speaker || (typeof who !== 'undefined' && who)) return;
  speaker.textContent = hindenburgSpeakLine();
}

// ---- Notebook: a paged book. Page 1 is a roster of people met; one page per person; then notes. ----
const HINDENBURG_ROLES = {
  'Manard Toxu': 'Chief Steward',
  'Helen Karens': 'Purser',
  'Captain Swanson Kyle': 'Captain',
  'Emilio Estavant': 'First Officer',
  'Colonel Landry Stoppard': 'Retired colonel',
  'Vaunice Charles': 'Stage actress',
  'Potter McNare': 'Newspaperman',
  'Damina Vontette': 'Passenger',
  'Snardy Vontette': 'Young passenger',
  'Oreo Malloy': 'Barman',
  'Bunny Treemont': 'Deckhand',
  'The Watcher in the Rings': 'Something in the rings'
};
if (typeof window !== 'undefined') window.hindenburgNbPage = 0;

function hindenburgMetPeople() {
  return typeof ai === 'undefined' ? [] : Object.keys(ai).filter(n => ai[n] && ai[n].met);
}

function hindenburgNbPortrait(name) {
  const id = typeof hindenburgCastId === 'function' ? hindenburgCastId(name) : '';
  const pack = (typeof CAST_PACK !== 'undefined' && id && CAST_PACK[id]) || null;
  return (pack && pack.portrait) || '';
}

function hindenburgNbCss() {
  if (document.getElementById('nb-css')) return;
  const css = document.createElement('style');
  css.id = 'nb-css';
  css.textContent = `
#notebookModal .inventory-window{width:min(720px,96vw);max-height:92vh;display:flex;flex-direction:column}
#notebookBody{display:flex;flex-direction:column;min-height:0;flex:1}
.nb-book{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1;touch-action:pan-y}
.nb-pagebox{flex:1;min-height:0;overflow:auto;padding:4px 2px;background:linear-gradient(#2a2119,#1d1612);border:1px solid #8c6939;border-radius:2px;box-shadow:inset 0 0 22px #0007}
.nb-page{padding:10px 12px;color:#eadcc4;font:14px/1.45 Georgia,serif}
.nb-page h2{margin:0 0 8px;font:bold 17px Georgia,serif;letter-spacing:1px;color:#f4dcad;border-bottom:1px solid #8c6939;padding-bottom:5px}
.nb-page h3{margin:12px 0 4px;font:bold 14px Georgia,serif;color:#f4dcad}
.nb-page ul{margin:3px 0 3px 18px;padding:0}
.nb-roster{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.nb-face{appearance:none;background:#211916;border:1px solid #8c6939;color:#f3e2c0;padding:6px 5px 7px;font:13px Georgia,serif;cursor:pointer;text-align:center;display:flex;flex-direction:column;gap:5px;align-items:center}
.nb-face:hover,.nb-face:focus-visible{border-color:#f4dcad;outline:0;background:#2b211a}
.nb-face img,.nb-face .nb-noimg{display:block;width:100%;aspect-ratio:1;object-fit:cover;object-position:top;background:#1a1510}
.nb-face .nb-noimg{display:flex;align-items:center;justify-content:center;font-size:34px;color:#c4ab80}
.nb-face strong{font:bold 12.5px/1.2 Georgia,serif}
.nb-face span.nb-role{font:11px Georgia,serif;color:#c4ab80}
.nb-person{display:grid;grid-template-columns:minmax(110px,170px) 1fr;gap:14px;align-items:start}
.nb-person img,.nb-person .nb-noimg{display:block;width:100%;aspect-ratio:1;object-fit:cover;object-position:top;border:1px solid #8c6939;background:#1a1510}
.nb-person .nb-noimg{display:flex;align-items:center;justify-content:center;font-size:56px;color:#c4ab80}
.nb-role{color:#c4ab80;font-style:italic}
.nb-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:0 0 auto}
.nb-nav button{min-height:40px;min-width:84px;background:#3a2c20;border:1px solid #b28a53;color:#f3e2c0;font:14px Georgia,serif;cursor:pointer}
.nb-nav button:disabled{opacity:.4;cursor:default}
.nb-indicator{color:#c4ab80;font:13px Georgia,serif;text-align:center;flex:1}
@media(max-width:560px){.nb-person{grid-template-columns:1fr}.nb-person img,.nb-person .nb-noimg{max-width:150px;margin:0 auto}.nb-roster{grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}}
`;
  document.head.append(css);
}

function hindenburgNbPages() {
  const met = hindenburgMetPeople();
  const pages = [{kind: 'roster', title: 'Who you have met'}];
  met.forEach(n => pages.push({kind: 'person', name: n, title: n}));
  pages.push({kind: 'notes', title: 'What you have learned'});
  return pages;
}

function hindenburgNbList(card, title, items, cls) {
  if (!items || !items.length) return;
  const t = document.createElement('h3');
  t.textContent = title;
  if (cls) t.className = cls;
  const ul = document.createElement('ul');
  items.forEach(x => { const li = document.createElement('li'); li.textContent = x; ul.append(li); });
  card.append(t, ul);
}

function hindenburgNbFill(page, pageEl) {
  const h = document.createElement('h2');
  h.textContent = page.kind === 'roster' ? '\u2756 Who you have met' : page.kind === 'notes' ? '\u2756 What you have learned' : page.name;
  pageEl.append(h);
  if (page.kind === 'roster') {
    const met = hindenburgMetPeople();
    if (!met.length) {
      const p = document.createElement('p');
      p.textContent = 'Nobody yet. Find someone to talk to; faces appear here as you meet them.';
      pageEl.append(p);
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'nb-roster';
    met.forEach((n, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nb-face';
      b.dataset.person = n;
      b.setAttribute('aria-label', 'Open the page for ' + n);
      const src = hindenburgNbPortrait(n);
      if (src) { const img = document.createElement('img'); img.src = src; img.alt = ''; b.append(img); }
      else { const d = document.createElement('span'); d.className = 'nb-noimg'; d.textContent = '\u{1F441}'; b.append(d); }
      const st = document.createElement('strong');
      st.textContent = n;
      b.append(st);
      const role = HINDENBURG_ROLES[n];
      if (role) { const r = document.createElement('span'); r.className = 'nb-role'; r.textContent = role; b.append(r); }
      b.onclick = () => { window.hindenburgNbPage = i + 1; hindenburgRenderNotebook(); };
      grid.append(b);
    });
    pageEl.append(grid);
    return;
  }
  if (page.kind === 'person') {
    const s = ai[page.name];
    const wrap = document.createElement('div');
    wrap.className = 'nb-person';
    const src = hindenburgNbPortrait(page.name);
    if (src) { const img = document.createElement('img'); img.src = src; img.alt = page.name; wrap.append(img); }
    else { const d = document.createElement('span'); d.className = 'nb-noimg'; d.textContent = '\u{1F441}'; wrap.append(d); }
    const card = document.createElement('div');
    const role = HINDENBURG_ROLES[page.name];
    if (role) { const r = document.createElement('div'); r.className = 'nb-role'; r.textContent = role; card.append(r); }
    const meta = document.createElement('div');
    meta.className = 'nb-meta';
    meta.textContent = 'Met: ' + (s.metWhere || 'aboard') + ' \u00b7 ' + (typeof trustWord === 'function' ? trustWord(s.trust) : 'wary') + ' (' + s.trust + '/100)' + (s.mood ? ' \u00b7 mood: ' + s.mood : '');
    card.append(meta);
    hindenburgNbList(card, 'What you told them', s.claims);
    hindenburgNbList(card, 'What they seem to suspect', (s.suspects || []).slice(-3));
    hindenburgNbList(card, 'What they heard about you', s.heard, 'nb-contra');
    const said = (s.history || []).filter(x => x && x.who === 'npc' && x.text).slice(-3).map(x => '\u201c' + x.text + '\u201d');
    hindenburgNbList(card, 'What they have said', said);
    if (s.secret) { const c = document.createElement('div'); c.className = 'nb-meta'; c.textContent = 'They confided: \u201c' + s.secret + '\u201d'; card.append(c); }
    if (!(s.claims && s.claims.length) && !said.length && !(s.heard && s.heard.length) && !s.secret) {
      const p = document.createElement('p');
      p.textContent = 'You have only just met. Nothing to write down yet.';
      card.append(p);
    }
    wrap.append(card);
    pageEl.append(wrap);
    return;
  }
  const met = new Set(hindenburgMetPeople());
  const clues = [];
  if (typeof ai !== 'undefined') Object.keys(ai).forEach(n => { if (met.has(n) && ai[n].secret) clues.push(((typeof SHORT !== 'undefined' && SHORT[n]) || n) + ': ' + ai[n].secret); });
  const ul = document.createElement('ul');
  (clues.length ? clues : ['Nothing certain yet. Talk to people and keep the notebook.']).forEach(c => { const li = document.createElement('li'); li.textContent = c; ul.append(li); });
  pageEl.append(ul);
  if (typeof contradictions !== 'undefined' && contradictions.length) {
    const t = document.createElement('h3');
    t.textContent = 'Contradictions caught';
    const cl = document.createElement('ul');
    contradictions.forEach(c => { const li = document.createElement('li'); li.className = 'nb-contra'; li.textContent = c; cl.append(li); });
    pageEl.append(t, cl);
  }
}

function hindenburgRenderNotebook() {
  const body = document.getElementById('notebookBody');
  if (!body) return;
  hindenburgNbCss();
  const pages = hindenburgNbPages();
  let at = window.hindenburgNbPage | 0;
  if (at < 0) at = 0;
  if (at > pages.length - 1) at = pages.length - 1;
  window.hindenburgNbPage = at;
  body.innerHTML = '';
  const book = document.createElement('div');
  book.className = 'nb-book';
  const box = document.createElement('div');
  box.className = 'nb-pagebox';
  const pageEl = document.createElement('div');
  pageEl.className = 'nb-page';
  pageEl.dataset.kind = pages[at].kind;
  hindenburgNbFill(pages[at], pageEl);
  box.append(pageEl);
  const nav = document.createElement('div');
  nav.className = 'nb-nav';
  const prev = document.createElement('button');
  prev.type = 'button'; prev.id = 'nb-prev'; prev.textContent = '\u2039 Prev'; prev.disabled = at === 0;
  const next = document.createElement('button');
  next.type = 'button'; next.id = 'nb-next'; next.textContent = 'Next \u203a'; next.disabled = at === pages.length - 1;
  const ind = document.createElement('div');
  ind.className = 'nb-indicator';
  ind.id = 'nb-indicator';
  ind.textContent = 'Page ' + (at + 1) + ' of ' + pages.length;
  const go = d => { window.hindenburgNbPage = at + d; hindenburgRenderNotebook(); box.scrollTop = 0; };
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  nav.append(prev, ind, next);
  book.append(box, nav);
  let x0 = null, y0 = 0;
  book.addEventListener('touchstart', e => { const t = e.changedTouches[0]; x0 = t.clientX; y0 = t.clientY; }, {passive: true});
  book.addEventListener('touchend', e => {
    if (x0 === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, {passive: true});
  body.append(book);
}

function hindenburgDismissGuide() {
  window.hindenburgGuide = {step: 2, done: true};
  document.querySelectorAll('#guidebar').forEach(el => { el.hidden = true; });
  document.querySelectorAll('.guide-pulse').forEach(el => el.classList.remove('guide-pulse'));
  if (typeof saveGame === 'function') saveGame();
}

function hindenburgGuideTick() {
  let g = window.hindenburgGuide;
  if (!g) g = window.hindenburgGuide = {step: 0, done: false};
  let bar = document.getElementById('guidebar');
  const scene = document.getElementById('scene');
  if (!bar && scene) {
    bar = document.createElement('div');
    bar.id = 'guidebar';
    bar.innerHTML = '<p></p><button type="button" id="guideskip">Skip</button>';
    scene.append(bar);
    bar.querySelector('#guideskip').onclick = e => { if (e) { e.stopPropagation(); e.preventDefault(); } hindenburgDismissGuide(); };
  }
  if (!window.hindenburgGuideSkipBound) {
    window.hindenburgGuideSkipBound = true;
    document.addEventListener('click', e => {
      if (e.target && e.target.closest && e.target.closest('#guideskip')) hindenburgDismissGuide();
    });
  }
  document.querySelectorAll('.guide-pulse').forEach(el => el.classList.remove('guide-pulse'));
  if (!bar) return;
  if (g.done) { bar.hidden = true; return; }
  const map = window.hindenburgPlan;
  const place = (map && map.nodes && map.nodes[view]) ? map.nodes[view].place : '';
  if (g.step === 0 && place && place !== 'washroom') g.step = 1;
  else if (g.step === 1 && g.hintPlace && place && place !== g.hintPlace) { g.done = true; g.step = 2; }
  if (g.done) { bar.hidden = true; if (typeof saveGame === 'function') saveGame(); return; }
  bar.hidden = false;
  const text = bar.querySelector('p');
  if (g.step === 0) {
    text.textContent = 'Turn to face the door, then tap it or press ↑ to enter the corridor.';
    if (view === 'washroom_door') {
      const door = document.querySelector('#scene [data-move]');
      const forward = document.getElementById('navforward');
      if (forward) forward.classList.add('guide-pulse');
    }
  } else {
    text.textContent = 'The stairs to A deck are along this corridor. The Chief Steward works up there.';
    g.hintPlace = place;
  }
}

function hindenburgExamine(info) {
  let pop = document.getElementById('examinepop');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'examinepop';
    pop.hidden = true;
    pop.innerHTML = '<div class="examine-card" role="dialog" aria-modal="true"><div class="exam-icon"></div><strong></strong><p></p><div class="examine-actions"><button type="button" id="examineuse">Use</button><button type="button" id="examineshow">Show</button><button type="button" id="examineclose">Close</button></div></div>';
    document.body.append(pop);
    pop.querySelector('#examineclose').onclick = () => { pop.hidden = true; };
    pop.addEventListener('click', e => { if (e.target === pop) pop.hidden = true; });
  }
  pop.querySelector('.exam-icon').textContent = info.icon || '✦';
  pop.querySelector('strong').textContent = info.title || 'Examine';
  pop.querySelector('p').textContent = info.text || '';
  const use = pop.querySelector('#examineuse');
  const show = pop.querySelector('#examineshow');
  use.hidden = !info.item;
  show.hidden = !(info.item && /key|scrap/i.test(info.item.name));
  use.onclick = () => {
    selected = info.item.name;
    pop.hidden = true;
    narrate('You ready the ' + info.item.name + '.');
  };
  show.onclick = () => {
    pop.hidden = true;
    hindenburgShowItem(info.item);
  };
  pop.hidden = false;
}

function hindenburgShowItem(item) {
  if (!item) return;
  selected = item.name;
  if (!who) {
    narrate('Nobody here to show the ' + item.name + ' to. Tap someone first.');
    return;
  }
  const npc = ai[who];
  if (npc) {
    npc.heard = npc.heard || [];
    const memory = 'shown the ' + item.name + ': ' + item.desc;
    if (!npc.heard.includes(memory)) npc.heard.push(memory);
  }
  line('You', 'I want to show you this. ' + item.name + '. ' + item.desc, 'you');
  narrate(who.split(' ')[0] + ' studies the ' + item.name + '.');
}

function hindenburgSnapLog() {
  const log = document.getElementById('log');
  if (!log) return;
  const previous = log.style.scrollBehavior;
  log.style.scrollBehavior = 'auto';
  const room = log.scrollHeight - log.clientHeight;
  if (room < 22) { log.scrollTop = 0; log.style.scrollBehavior = previous; return; }
  log.scrollTop = room;
  const box = log.getBoundingClientRect();
  const kids = [...log.children];
  for (const el of kids) {
    const rect = el.getBoundingClientRect();
    if (rect.bottom <= box.top + 1) continue;
    if (rect.top < box.top - 2) {
      const next = el.nextElementSibling;
      if (next) {
        const jump = next.getBoundingClientRect().top - box.top;
        const last = kids[kids.length - 1].getBoundingClientRect();
        if (last.bottom - jump <= box.bottom + 4) log.scrollTop += jump;
      }
    }
    break;
  }
  log.style.scrollBehavior = previous;
}

function hindenburgFootstep() {
  const ctx = hindenburgAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

function hindenburgFigureCaption(name) {
  if (typeof SHORT !== 'undefined' && SHORT[name]) return SHORT[name];
  const parts = String(name || '').split(' ').filter(Boolean);
  if (parts.length > 2) return parts[0] + ' ' + parts[parts.length - 1];
  return name;
}

function hindenburgFitCaptions() {
  const scene = document.querySelector('#scene');
  if (!scene) return;
  const outer = scene.getBoundingClientRect();
  if (outer.width < 20) return;
  const bound = {
    left: outer.left + scene.clientLeft,
    top: outer.top + scene.clientTop,
    right: outer.left + scene.clientLeft + scene.clientWidth,
    bottom: outer.top + scene.clientTop + scene.clientHeight,
    width: scene.clientWidth
  };
  const pad = 6;
  scene.querySelectorAll('.exit-label').forEach(label => {
    const person = label.parentElement && label.parentElement.hasAttribute('data-person');
    label.style.marginLeft = '0px';
    label.style.bottom = '';
    label.style.transform = 'translateX(-50%)';
    if (!person) {
      label.style.whiteSpace = 'normal';
      label.style.textAlign = 'center';
      label.style.lineHeight = '1.15';
      label.style.maxWidth = Math.min(148, Math.max(72, bound.width - pad * 2)) + 'px';
    }
    let rect = label.getBoundingClientRect();
    let shift = 0;
    if (rect.left < bound.left + pad) shift += (bound.left + pad) - rect.left;
    if (rect.right + shift > bound.right - pad) shift -= (rect.right + shift) - (bound.right - pad);
    const nudge = () => {
      rect = label.getBoundingClientRect();
      let extra = 0;
      if (rect.left < bound.left + pad) extra += (bound.left + pad) - rect.left;
      if (rect.right + extra > bound.right - pad) extra -= (rect.right + extra) - (bound.right - pad);
      if (extra) {
        shift += extra;
        label.style.transform = 'translateX(calc(-50% + ' + shift.toFixed(1) + 'px))';
      }
    };
    if (shift) label.style.transform = 'translateX(calc(-50% + ' + shift.toFixed(1) + 'px))';
    nudge();
    rect = label.getBoundingClientRect();
    if (rect.bottom > bound.bottom - pad) label.style.bottom = (rect.bottom - (bound.bottom - pad)).toFixed(1) + 'px';
    else if (rect.top < bound.top + pad) label.style.bottom = (-((bound.top + pad) - rect.top)).toFixed(1) + 'px';
  });
}

function hindenburgCastId(name) {
  if (!name || /watcher/i.test(name)) return '';
  return HINDENBURG_CAST[name] || '';
}

function hindenburgDressFigure(el, name) {
  const id = hindenburgCastId(name);
  if (!id) return;
  el.classList.add('cast-figure');
  const pack = (typeof CAST_PACK === 'undefined' ? null : CAST_PACK[id]) || {};
  if (!el.querySelector('.cast-shadow')) {
    const shadow = document.createElement('span');
    shadow.className = 'cast-shadow';
    shadow.setAttribute('aria-hidden', 'true');
    el.append(shadow);
  }
  if (pack.fullbody) {
    let body = el.querySelector('.cast-body');
    if (!body) {
      body = document.createElement('img');
      body.className = 'cast-body';
      body.alt = '';
      el.append(body);
    }
    body.src = pack.fullbody;
    const sil = el.querySelector('.cast-silhouette');
    if (sil) sil.remove();
  } else if (!el.querySelector('.cast-silhouette')) {
    const sil = document.createElement('span');
    sil.className = 'cast-silhouette';
    sil.setAttribute('aria-hidden', 'true');
    const head = document.createElement('i');
    head.className = 'cast-head';
    const coat = document.createElement('i');
    coat.className = 'cast-coat';
    sil.append(head, coat);
    el.append(sil);
  }
}

function hindenburgMapRelayMood(raw) {
  const t = String(raw || '').toLowerCase().trim();
  if (!t) return '';
  const words = t.match(/[a-z']+/g) || [];
  const has = key => words.some(w => w === key || w.startsWith(key));
  const rules = [
    ['surprised', ['surpris', 'shock', 'alarm', 'startl', 'amaz']],
    ['sad', ['sad', 'grief', 'sorrow', 'mourn', 'somber', 'sombre', 'upset', 'tear', 'tragic', 'despair', 'unhapp']],
    ['frown', ['frown', 'angr', 'annoy', 'hostil', 'insult', 'offend', 'irrit', 'furious', 'cross', 'stern', 'displeas', 'unfriend']],
    ['shake', ['deny', 'refus', 'disagree', 'dismiss', 'reject', 'incredul']],
    ['nod', ['agree', 'nod', 'assent']],
    ['smile', ['smile', 'happy', 'happi', 'pleased', 'pleasant', 'warm', 'friend', 'amus', 'charm', 'delight', 'laugh', 'glad', 'cheer']],
    ['idle', ['idle', 'neutral', 'calm', 'wary', 'suspic', 'curious', 'thought', 'guard', 'uneasy', 'nervous', 'tense', 'compos']]
  ];
  for (let i = 0; i < rules.length; i++) {
    const mood = rules[i][0];
    const keys = rules[i][1];
    if (keys.some(has)) return mood;
  }
  if (['idle', 'smile', 'nod', 'surprised', 'frown', 'shake', 'sad'].includes(t)) return t;
  return '';
}

// Mood for one spoken NPC line. An explicit tag from the reply wins; a
// neutral tag or none falls back to keywords in that line's own text.
// The player's wording is never mixed in, so one accusation cannot keep
// colouring every later reply.
function hindenburgReactionMood(playerLine, reply, relayMood) {
  const tagged = hindenburgMapRelayMood(relayMood);
  if (tagged && tagged !== 'idle') return tagged;
  return hindenburgLineMood(reply) || tagged || 'idle';
}

function hindenburgLineMood(text) {
  const raw = String(text || '');
  const lower = raw.toLowerCase();
  const base = hindenburgMood('', raw);
  if (base !== 'idle') return base;
  // surprise: shocked question or exclamation
  if (/[?!]\s*[?!]/.test(raw) || /\b(good heavens|my word|great scott|goodness|gracious|what on earth|good lord|you cannot be serious|surely not)\b/.test(lower)) return 'surprised';
  // fear
  if (/\b(afraid|frightened|terrified|scared|panic|trembl|dread|horrified|please,? (don't|no))\b/.test(lower)) return 'surprised';
  // anger
  if (/\b(how dare|get out|enough|furious|outrage|outrageous|insolen|absurd|damn|bloody|how rude|leave me)\b/.test(lower)) return 'frown';
  // sadness
  if (/\b(weep|weeping|miss (him|her|them)|lost (him|her|them)|late husband|lonely|heavy heart|regret)\b/.test(lower)) return 'sad';
  // amusement
  if (/\b(ha ha|haha|hah|heh|chuckle|how droll|amused|jolly|splendid)\b/.test(lower) || /\bha!/.test(lower)) return 'smile';
  return 'idle';
}

// How a cast member visibly takes the player's line. Only strong cases
// move the face (accusation, insult, kindness); anything else changes nothing.
function hindenburgPlayerMood(text) {
  const lower = String(text || '').toLowerCase();
  if (!lower.trim()) return '';
  if (/\b(accuse|accusing|murder|murderer|killer|saboteur|sabotage|bomb|spy|thief|you did it|you are the one|confess|arrest|guilty)\b/.test(lower)) return 'surprised';
  if (/\b(liar|fool|idiot|stupid|coward|fraud|hate you|worthless|shut up)\b/.test(lower)) return 'frown';
  if (/\b(thank you|thanks|lovely|charming|wonderful|you are kind|beautiful)\b/.test(lower)) return 'smile';
  if (/\b(sorry for your|condolences|my deepest sympath)/.test(lower)) return 'sad';
  return '';
}

function hindenburgLogMood(kind, name, mood, text) {
  if (typeof window === 'undefined') return;
  if (!window.hindenburgMoodLog) window.hindenburgMoodLog = [];
  window.hindenburgMoodLog.push({kind: kind, name: name, mood: mood, text: String(text || '').slice(0, 80)});
  if (window.hindenburgMoodLog.length > 200) window.hindenburgMoodLog.shift();
}

function hindenburgMood(playerLine, reply) {
  const text = ((playerLine || '') + ' ' + (reply || '')).toLowerCase();
  const words = text.match(/[a-z']+/g) || [];
  const bag = new Set(words);
  const has = (...list) => list.some(word => word.includes(' ') ? text.includes(word) : bag.has(word));
  const scores = [
    ['surprised', 5, has('fire', 'bomb', 'explosion', 'explode', 'hydrogen', 'disaster', 'crash', 'sabotage', 'danger', 'blaze', 'burn', 'burning', 'doom')],
    ['sad', 4, has('sorry', 'grief', 'mourn', 'funeral', 'widow', 'heartbroken', 'tragic', 'tears', 'cried', 'cry', 'sad', 'alone')],
    ['frown', 4, has('liar', 'fool', 'idiot', 'stupid', 'accuse', 'guilt', 'thief', 'spy', 'fraud', 'insult', 'hate', 'coward', 'blame', 'worthless')],
    ['shake', 3, has('no', 'never', 'deny', 'denied', 'refuse', 'refused', 'cannot', "can't", "don't", "won't", 'impossible', 'nonsense', 'untrue')],
    ['nod', 3, has('yes', 'agree', 'agreed', 'indeed', 'exactly', 'correct', 'certainly', 'understood', 'course')],
    ['smile', 3, has('thank', 'thanks', 'joke', 'funny', 'laugh', 'lovely', 'beautiful', 'charming', 'compliment', 'glad', 'wonderful', 'delight', 'amusing', 'kind')]
  ];
  let best = 'idle';
  let bestScore = 0;
  scores.forEach(([mood, weight, hit]) => {
    if (hit && weight > bestScore) { best = mood; bestScore = weight; }
  });
  return best;
}

const HINDENBURG_SOUND_KEY = 'hindenburg_sound';
const HINDENBURG_BGM_VOLUME = 0.175; // about -6 dB from the previous 0.35
const HINDENBURG_BGM_DUCK = 0.04;
let hindenburgBgmEl = null;
let hindenburgBgmStarted = false;
let hindenburgBgmDuckCount = 0;
let hindenburgBgmReady = false;
let hindenburgBgmIndex = 0;
if (typeof window !== 'undefined') {
  window.hindenburgBgmStarted = false;
  window.hindenburgBgmIndex = 0;
}

function hindenburgBgmTracks() {
  const tracks = [];
  if (typeof HINDENBURG_BGM1 === 'string' && HINDENBURG_BGM1) tracks.push(HINDENBURG_BGM1);
  if (typeof HINDENBURG_BGM === 'string' && HINDENBURG_BGM) tracks.push(HINDENBURG_BGM);
  return tracks;
}

function hindenburgBgmApplyVolume() {
  if (!hindenburgBgmEl) return;
  const on = typeof audioOn === 'undefined' ? true : !!audioOn;
  hindenburgBgmEl.volume = !on ? 0 : (hindenburgBgmDuckCount > 0 ? HINDENBURG_BGM_DUCK : HINDENBURG_BGM_VOLUME);
}

function hindenburgBgmDuck(on) {
  if (on) hindenburgBgmDuckCount += 1;
  else hindenburgBgmDuckCount = Math.max(0, hindenburgBgmDuckCount - 1);
  hindenburgBgmApplyVolume();
}

function hindenburgSyncSoundBtn() {
  const btn = document.querySelector('#soundbtn');
  if (!btn) return;
  const on = typeof audioOn === 'undefined' ? true : !!audioOn;
  btn.textContent = on ? '🔊' : '🔇';
  btn.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
  btn.setAttribute('aria-pressed', on ? 'false' : 'true');
  btn.title = on ? 'Mute sound' : 'Unmute sound';
}

function hindenburgRememberSound() {
  try {
    const on = typeof audioOn === 'undefined' ? true : !!audioOn;
    localStorage.setItem(HINDENBURG_SOUND_KEY, on ? 'on' : 'off');
  } catch (err) { /* private mode */ }
}

function hindenburgBgmApplyTrack(index, autoplay) {
  const tracks = hindenburgBgmTracks();
  const el = hindenburgBgmEl;
  if (!el || !tracks.length) return;
  hindenburgBgmIndex = ((index % tracks.length) + tracks.length) % tracks.length;
  if (typeof window !== 'undefined') window.hindenburgBgmIndex = hindenburgBgmIndex;
  el.loop = tracks.length === 1;
  if (el.loop) el.setAttribute('loop', '');
  else el.removeAttribute('loop');
  const src = tracks[hindenburgBgmIndex];
  if (el.getAttribute('src') !== src) el.src = src;
  if (!autoplay) return;
  const on = typeof audioOn === 'undefined' ? true : !!audioOn;
  if (!on || (typeof document !== 'undefined' && document.hidden)) {
    try { el.pause(); } catch (err) {}
    hindenburgBgmApplyVolume();
    return;
  }
  hindenburgBgmApplyVolume();
  try {
    const started = el.play && el.play();
    if (started && started.catch) started.catch(() => {});
  } catch (err) { /* autoplay or jsdom */ }
}

function hindenburgEnsureBgm() {
  if (hindenburgBgmEl) return hindenburgBgmEl;
  const tracks = hindenburgBgmTracks();
  if (!tracks.length) return null;
  const el = document.createElement('audio');
  el.id = 'hindenburg-bgm';
  el.preload = 'auto';
  el.setAttribute('aria-hidden', 'true');
  el.volume = HINDENBURG_BGM_VOLUME;
  el.addEventListener('ended', function () {
    hindenburgBgmApplyTrack(hindenburgBgmIndex + 1, !!hindenburgBgmStarted);
  });
  document.body.append(el);
  hindenburgBgmEl = el;
  hindenburgBgmApplyTrack(0, false);
  return el;
}

function hindenburgStartBgm() {
  const el = hindenburgEnsureBgm();
  if (!el) return;
  hindenburgBgmStarted = true;
  if (typeof window !== 'undefined') window.hindenburgBgmStarted = true;
  hindenburgBgmApplyTrack(hindenburgBgmIndex, true);
}

function hindenburgInstallBgm() {
  if (hindenburgBgmReady || typeof document === 'undefined') return;
  hindenburgBgmReady = true;
  try {
    const saved = localStorage.getItem(HINDENBURG_SOUND_KEY);
    if (saved === 'off' && typeof audioOn !== 'undefined') audioOn = false;
    if (saved === 'on' && typeof audioOn !== 'undefined') audioOn = true;
  } catch (err) {}
  hindenburgEnsureBgm();
  window.beginAudio = function () {
    const on = typeof audioOn === 'undefined' ? true : !!audioOn;
    if (!on) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        master = audioCtx.createGain();
        master.gain.value = 0.14;
        master.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (err) {
      const btn = document.querySelector('#soundbtn');
      if (btn) btn.textContent = 'Sound unavailable';
    }
    hindenburgStartBgm();
  };
  beginAudio = window.beginAudio;
  const btn = document.querySelector('#soundbtn');
  if (btn) {
    btn.onclick = function () {
      audioOn = !audioOn;
      hindenburgRememberSound();
      hindenburgSyncSoundBtn();
      if (audioOn) {
        if (hindenburgBgmStarted) window.beginAudio();
      } else {
        if (hindenburgBgmEl) {
          try { hindenburgBgmEl.pause(); } catch (err) {}
        }
        if (typeof audioCtx !== 'undefined' && audioCtx) {
          try { audioCtx.suspend(); } catch (err) {}
        }
        hindenburgBgmApplyVolume();
      }
    };
  }
  hindenburgSyncSoundBtn();
  document.addEventListener('visibilitychange', function () {
    if (!hindenburgBgmEl || !hindenburgBgmStarted) return;
    const on = typeof audioOn === 'undefined' ? true : !!audioOn;
    if (document.hidden) {
      try { hindenburgBgmEl.pause(); } catch (err) {}
    } else if (on) {
      hindenburgStartBgm();
    }
  });
}

// A face at rest blinks now and then: the idle clip replays once every
// 4-8 s, only while no mood clip is playing. It is not a mood pick.
let hindenburgBlinkTimer = 0;
function hindenburgBlinkDelay() { return 4000 + Math.random() * 4000; }
function hindenburgStopBlink() {
  if (hindenburgBlinkTimer) clearTimeout(hindenburgBlinkTimer);
  hindenburgBlinkTimer = 0;
}
function hindenburgScheduleBlink(video, still, pack) {
  hindenburgStopBlink();
  if (!pack || !pack.clips || !pack.clips.idle) return;
  hindenburgBlinkTimer = setTimeout(function () {
    hindenburgBlinkTimer = 0;
    const stage = video.parentNode;
    const resting = video.hidden && !still.hidden;
    if (!stage || !stage.isConnected || stage.hidden) return; // conversation is over
    if (!resting || (typeof document !== 'undefined' && document.hidden)) { hindenburgScheduleBlink(video, still, pack); return; }
    hindenburgPlayClip(video, still, pack, 'idle');
  }, hindenburgBlinkDelay());
}

function hindenburgPlayClip(video, still, pack, mood) {
  const clips = pack.clips || {};
  hindenburgStopBlink();
  const showStill = () => {
    try { if (video.pause) video.pause(); } catch (err) { /* jsdom has no media playback */ }
    hindenburgBgmDuck(false);
    video.hidden = true;
    video.removeAttribute('src');
    still.hidden = false;
  };
  const play = (src, loop, done) => {
    still.hidden = true;
    video.hidden = false;
    video.loop = !!loop;
    const finish = () => {
      if (!video.muted) hindenburgBgmDuck(false);
      if (done) done();
    };
    video.onended = finish;
    video.src = src;
    if (!video.muted) hindenburgBgmDuck(true);
    try {
      const started = video.play && video.play();
      if (started && started.catch) started.catch(() => { if (!video.muted) hindenburgBgmDuck(false); showStill(); });
    } catch (err) { if (!video.muted) hindenburgBgmDuck(false); showStill(); }
  };
  // Each clip plays once for the line that picked it, then the face settles
  // on the still portrait. Nothing loops, so nothing moves on its own.
  const clip = clips[mood && mood !== 'idle' ? mood : 'idle'] || clips.idle || '';
  const settle = () => { showStill(); hindenburgScheduleBlink(video, still, pack); };
  if (clip) { play(clip, false, settle); return; }
  showStill();
}

// New Voyage erases the save, so ask first.
function hindenburgGuardNewGame() {
  if (typeof document === 'undefined' || window.hindenburgNewGameGuard) return;
  window.hindenburgNewGameGuard = true;
  document.addEventListener('click', e => {
    const btn = e.target && e.target.closest && e.target.closest('#newgame');
    if (!btn || btn.dataset.confirmed === '1') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    let pop = document.getElementById('confirmpop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'confirmpop';
      pop.innerHTML = '<div class="confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="confirmmsg"><p id="confirmmsg">Start a new voyage? This erases your saved progress.</p><div class="confirm-actions"><button type="button" id="confirmkeep">Keep my save</button><button type="button" id="confirmerase" class="danger">Erase and start over</button></div></div>';
      document.body.append(pop);
    }
    pop.hidden = false;
    pop.querySelector('#confirmkeep').onclick = () => { pop.hidden = true; };
    pop.querySelector('#confirmerase').onclick = () => {
      pop.hidden = true;
      btn.dataset.confirmed = '1';
      try { btn.click(); } finally { delete btn.dataset.confirmed; }
    };
    pop.querySelector('#confirmkeep').focus();
  }, true);
}
if (typeof document !== 'undefined') hindenburgGuardNewGame();

function hindenburgEndConversation() {
  hindenburgStopBlink();
  const stage = document.getElementById('cast-stage');
  if (stage) {
    const video = stage.querySelector('video');
    try { if (video && video.pause) video.pause(); } catch (err) { /* no media in some hosts */ }
    stage.hidden = true;
  }
  if (typeof who !== 'undefined') who = '';
  const speaker = document.getElementById('speaker');
  if (speaker) speaker.textContent = hindenburgSpeakLine();
  if (typeof selected !== 'undefined') selected = '';
  hindenburgBgmDuck(false);
}

function hindenburgOpenPortrait(name, mood) {
  const id = hindenburgCastId(name);
  const pack = (typeof CAST_PACK === 'undefined' ? null : CAST_PACK[id]) || null;
  const scene = document.getElementById('scene');
  if (!id || !pack || !pack.portrait || !scene) return;
  let stage = document.getElementById('cast-stage');
  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'cast-stage';
    const still = document.createElement('img');
    still.alt = '';
    const video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('playsinline', '');
    video.playsInline = true;
    const backdrop = document.createElement('img');
    backdrop.className = 'cast-backdrop';
    backdrop.alt = '';
    backdrop.setAttribute('aria-hidden', 'true');
    const close = document.createElement('button');
    close.type = 'button';
    close.id = 'cast-close';
    close.textContent = '✕ End conversation';
    close.onclick = hindenburgEndConversation;
    stage.append(backdrop, still, video, close);
    scene.append(stage);
  }
  stage.hidden = false;
  const still = stage.querySelector('img:not(.cast-backdrop)');
  still.src = pack.portrait;
  const back = stage.querySelector('.cast-backdrop');
  if (back) back.src = pack.portrait;
  hindenburgPlayClip(stage.querySelector('video'), still, pack, mood || 'idle');
}

if (typeof document !== 'undefined') (function hindenburgPlaytest() {
  const log = document.getElementById('log');
  if (log) { log.setAttribute('aria-live', 'polite'); log.setAttribute('role', 'log'); }
  if (typeof line === 'function' && !line.hindenburgSnap) {
    const previousLine = line;
    line = function () {
      const result = previousLine.apply(this, arguments);
      hindenburgSnapLog();
      return result;
    };
    line.hindenburgSnap = true;
  }
  hindenburgSnapLog();
  const forward = document.getElementById('navforward');
  if (forward) forward.onclick = () => { if (forward.dataset.dest) travel(forward.dataset.dest); };
  document.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement && document.activeElement.tagName)) return;
    if (e.key === 'Enter' && forward && forward.dataset.dest && !forward.disabled) {
      e.preventDefault();
      travel(forward.dataset.dest);
    }
  });
  const form = document.getElementById('form');
  if (form) form.addEventListener('submit', e => {
    if (who) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    narrate(hindenburgSpeakLine());
  }, true);
  if (typeof inspectItem === 'function') {
    const previous = inspectItem;
    inspectItem = function (item) {
      if (item && item.name === 'Notebook') { previous(item); return; }
      hindenburgExamine({title: item.name, icon: item.icon, text: item.desc, item: item});
    };
  }
  if (typeof renderNotebook === 'function') {
    renderNotebook = hindenburgRenderNotebook;
    if (typeof openNotebook === 'function') {
      const previousOpen = openNotebook;
      openNotebook = function () { window.hindenburgNbPage = 0; previousOpen(); };
    }
  }
  if (typeof updateClock === 'function' && typeof clockTime === 'function') {
    const previousClock = updateClock;
    updateClock = function () {
      previousClock();
      const clock = document.getElementById('clock');
      if (!clock) return;
      const total = 18 * 60 + 30 + clockTime() * 10;
      const hour = Math.floor(total / 60);
      const minute = total % 60;
      const shown = ((hour + 11) % 12) + 1;
      clock.textContent = 'May 6 · ' + shown + ':' + String(minute).padStart(2, '0') + (hour >= 12 ? ' pm' : ' am');
    };
  }
  if (typeof saveGame === 'function') {
    const previousSave = saveGame;
    saveGame = function () {
      previousSave();
      try {
        const raw = localStorage.getItem('hindenburg_save_v1');
        if (!raw) return;
        const data = JSON.parse(raw);
        data.guide = window.hindenburgGuide || {step: 0, done: false};
        data.visited = window.hindenburgVisited || {};
        data.visitedFace = window.hindenburgVisitedFace || {};
        data.unlocked = window.hindenburgUnlocked || {};
        data.path = hindenburgPath.slice(-40);
        data.doorUsed = !!window.hindenburgDoorUsed;
        localStorage.setItem('hindenburg_save_v1', JSON.stringify(data));
      } catch (err) {}
    };
  }
  if (typeof restore === 'function') {
    const previousRestore = restore;
    restore = function (data) {
      window.hindenburgUnlocked = Object.assign({}, data.unlocked || {});
      hindenburgPath.length = 0;
      (data.path || []).forEach(id => { if (nodes[id]) hindenburgPath.push(id); });
      const leftWash = !!(window.hindenburgPlan && window.hindenburgPlan.nodes[data.view] && window.hindenburgPlan.nodes[data.view].place !== 'washroom');
      window.hindenburgDoorUsed = !!data.doorUsed || leftWash;
      window.hindenburgGuide = data.guide || {step: 2, done: true};
      window.hindenburgVisited = data.visited || {};
      window.hindenburgVisitedFace = data.visitedFace || {};
      previousRestore(data);
    };
  }
  if (typeof newGame === 'function') {
    const previousNew = newGame;
    newGame = function () {
      window.hindenburgGuide = {step: 0, done: false};
      window.hindenburgUnlocked = {};
      window.hindenburgDoorUsed = false;
      hindenburgPath.length = 0;
      window.hindenburgVisited = {};
      window.hindenburgVisitedFace = {};
      previousNew();
    };
  }
})();
if (typeof document !== 'undefined') hindenburgInstallBgm();
