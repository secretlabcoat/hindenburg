import {JSDOM} from 'jsdom';
import fs from 'fs';
import crypto from 'crypto';
import vm from 'vm';
import assert from 'node:assert/strict';

const html = fs.readFileSync(new URL('./hindenburg-worker.html', import.meta.url), 'utf8');
const plan = JSON.parse(fs.readFileSync(new URL('./deck-plans/plans.json', import.meta.url), 'utf8'));
plan.nodes = {};
for (const ring of plan.rings) {
  for (const face of ring.faces) {
    plan.nodes[face.id] = {place: ring.place, heading: face.heading, at: ring.at, stand: ring.stand, forward: face.forward || null};
  }
}
function standOf(id) { return plan.nodes[id].stand; }
assert.equal(crypto.createHash('sha256').update(html).digest('hex').length, 64);
assert.equal(html.split('https://hindenburg-ai.secretlabcoat-0ba.workers.dev').length - 1, 1);
for (const name of ['washroom_stall', 'washroom_basins', 'washroom_door', 'washroom_wall']) {
  const raw = fs.readFileSync(new URL('./bathroom-harmonized/' + name + '.webp', import.meta.url));
  assert.ok(html.includes(raw.toString('base64').slice(0, 80)), name + ' harmonized art');
}
assert.ok(html.includes('[data-person]{opacity:1!important'));

const dom = new JSDOM(html, {runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://hindenburg.secretlabcoat-0ba.workers.dev/', beforeParse(w) {
  w.HTMLElement.prototype.scrollIntoView = function () {};
}});
await new Promise(r => setTimeout(r, 40));
const w = dom.window;
const gameNodes = Array.from(w.eval('Object.keys(nodes)'));
const mapped = Object.keys(plan.nodes);
const missing = gameNodes.filter(id => !mapped.includes(id));
const extra = mapped.filter(id => !gameNodes.includes(id));
assert.deepEqual({missing, extra, game: gameNodes.length, map: mapped.length}, {missing: [], extra: [], game: mapped.length, map: mapped.length});
const places = mapped.map(id => plan.nodes[id].place);
assert.equal(new Set(places).size, Object.keys(plan.places).length);
for (const id of mapped) {
  const place = plan.places[plan.nodes[id].place];
  assert.ok(place, id);
  assert.ok(plan.decks.some(d => d.id === place.deck), id);
}
function placeOf(id) { return plan.nodes[id].place; }
function linked(a, b) {
  return plan.links.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
}
for (const id of gameNodes) {
  for (const dir of ['forward', 'left', 'right']) {
    const dest = w.eval('nodes[' + JSON.stringify(id) + '].' + dir);
    if (!dest || !plan.nodes[dest]) continue;
    if (placeOf(id) !== placeOf(dest)) assert.ok(linked(placeOf(id), placeOf(dest)), id + ' ' + dir + ' ' + dest);
  }
}
const wash = ['washroom_stall', 'washroom_basins', 'washroom_door', 'washroom_wall'];
assert.equal(new Set(wash.map(placeOf)).size, 1);
assert.equal(w.eval('nodes.washroom_door.forward'), 'bdeck_corr_office');
assert.equal(standOf(w.eval('nodes.washroom_door.forward')), 'b-north');

assert.ok(w.document.querySelector('#intro-replay'), 'replay introduction on the title');
assert.ok(w.document.querySelector('#music-credit'), 'music credit on the title');
assert.match(w.document.querySelector('#music-credit').textContent, /Angela Gheorghiu/);
assert.ok(w.document.querySelector('#intro-replay-settings'), 'replay introduction in settings');
w.eval("document.querySelector('#startgame').click()");
const intro = w.document.querySelector('#introoverlay');
assert.ok(intro && !intro.hidden, 'intro slideshow opens after Begin Voyage');
assert.equal(w.document.querySelector('#titleoverlay').hidden, true);
assert.equal(w.eval('!!window.hindenburgBgmStarted'), true, 'bgm may start under the intro');
assert.equal(intro.querySelector('#intro-title').textContent, 'The 6th of May, 1937');
assert.equal(intro.querySelector('.intro-count').textContent, '1 of 5');
assert.equal(intro.querySelector('#intro-back').disabled, true);
assert.ok(intro.querySelector('.intro-hero .intro-photo'), 'setting slide reuses a ship photograph');
const introBodies = w.eval('hindenburgIntroSlides().map(s => String(s.body).replace(/<[^>]+>/g," ").replace(/\\s+/g," ").trim())');
for (const body of introBodies) {
  const sentences = body.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  assert.ok(sentences.length <= 2, 'intro slide should be at most two sentences: ' + body);
  assert.ok(body.split(/\s+/).filter(Boolean).length <= 35, 'intro slide should be about 35 words: ' + body);
}
intro.querySelector('#intro-next').click();
assert.equal(intro.querySelector('.intro-count').textContent, '2 of 5');
assert.equal(intro.querySelector('#intro-title').textContent, 'Aboard the ship');
assert.ok(intro.querySelectorAll('.intro-maps svg').length >= 2, 'ship slide uses in-game deck maps');
assert.equal(intro.querySelector('#intro-back').disabled, false);
intro.querySelector('#intro-back').click();
assert.equal(intro.querySelector('.intro-count').textContent, '1 of 5');
intro.querySelector('#intro-next').click();
intro.querySelector('#intro-next').click();
assert.equal(intro.querySelector('#intro-title').textContent, 'Those aboard');
assert.equal(intro.querySelectorAll('.intro-face img').length, 11, 'all character portraits');
intro.querySelector('#intro-next').click();
assert.equal(intro.querySelector('#intro-title').textContent, 'What you carry');
assert.equal(intro.querySelectorAll('.intro-item').length, 3);
intro.querySelector('#intro-next').click();
assert.equal(intro.querySelector('#intro-title').textContent, 'How to go about it');
assert.equal(intro.querySelector('#intro-next').textContent, 'Step aboard');
intro.querySelector('#intro-next').click();
assert.equal(intro.hidden, true, 'intro closes after the last slide');
assert.equal(w.eval('localStorage.getItem("hindenburg_intro_seen")'), '1');
assert.equal(w.eval('view'), 'washroom_stall');
const bgm = w.document.querySelector('#hindenburg-bgm');
assert.ok(bgm, 'background music element');
assert.equal(bgm.loop, false, 'playlist advances on ended rather than looping one track');
assert.ok((bgm.getAttribute('src') || '').startsWith('data:audio/mpeg'), 'bgm is an embedded mp3');
assert.equal(w.eval('!!window.hindenburgBgmStarted'), true, 'bgm starts on Start Game');
assert.ok(w.eval('typeof HINDENBURG_BGM1 === "string" && HINDENBURG_BGM1'), 'opening song is embedded');
assert.ok(w.eval('typeof HINDENBURG_BGM === "string" && HINDENBURG_BGM'), 'background track is embedded');
assert.notEqual(w.eval('HINDENBURG_BGM1'), w.eval('HINDENBURG_BGM'), 'the two tracks are different');
assert.equal(w.eval('window.hindenburgBgmIndex'), 0, 'playlist starts on track 1');
assert.equal(bgm.getAttribute('src'), w.eval('HINDENBURG_BGM1'), 'track 1 is the opening song');
bgm.dispatchEvent(new w.Event('ended'));
assert.equal(w.eval('window.hindenburgBgmIndex'), 1, 'track 1 is followed by track 2');
assert.equal(bgm.getAttribute('src'), w.eval('HINDENBURG_BGM'), 'track 2 is the background track');
bgm.dispatchEvent(new w.Event('ended'));
assert.equal(w.eval('window.hindenburgBgmIndex'), 0, 'the playlist loops after track 2');
assert.equal(bgm.getAttribute('src'), w.eval('HINDENBURG_BGM1'), 'loop returns to the opening song');
assert.ok(w.document.querySelector('#soundbtn'), 'mute toggle');
assert.equal(w.document.querySelector('#deckhud').hidden, false);
assert.equal(w.document.querySelector('[data-player]').getAttribute('data-marker'), 'arrow');
assert.ok(w.document.querySelector('[data-player] line'), 'facing marker has a shaft');
assert.ok(w.document.querySelector('[data-player] polygon'), 'facing marker has an arrowhead');
assert.equal(w.document.querySelector('#navleft').textContent, '←');
assert.equal(w.document.querySelector('#navforward').textContent, '↑');
assert.equal(w.document.querySelector('#navright').textContent, '→');
assert.equal(w.document.querySelector('[data-player]').getAttribute('data-node'), 'washroom_stall');
assert.equal(w.document.querySelector('[data-player]').getAttribute('data-heading'), '0');
assert.equal(w.document.querySelector('#deckpop').hidden, true);
const before = w.eval('view');
w.document.querySelector('#deckhud-open').click();
assert.equal(w.document.querySelector('#deckpop').hidden, false);
assert.equal(w.document.querySelectorAll('#deckhud svg').length, 1);
assert.equal(w.document.querySelectorAll('#deckhud-full svg').length, 1);
assert.equal(w.document.querySelector('#deckhud-full [data-player]').getAttribute('data-node'), 'washroom_stall');
w.document.querySelector('#deckhud-deck').value = 'A';
w.document.querySelector('#deckhud-deck').dispatchEvent(new w.Event('change'));
assert.equal(w.eval('view'), before);
assert.equal(w.document.querySelector('#deckhud-full [data-player]'), null);
w.document.querySelector('#deckpop-close').click();
assert.equal(w.document.querySelector('#deckpop').hidden, true);
w.document.querySelector('#navright').click();
await new Promise(r => setTimeout(r, 250));
assert.equal(w.eval('view'), 'washroom_basins');
assert.equal(w.document.querySelector('[data-player]').getAttribute('data-heading'), '90');
w.eval("view='control_helm';draw()");
assert.equal(w.document.querySelector('[data-person="Captain Swanson Kyle"]').style.opacity || getComputed(w), '1');
function getComputed(win) {
  return win.getComputedStyle(win.document.querySelector('[data-person="Captain Swanson Kyle"]')).opacity;
}
assert.equal(getComputed(w), '1');
assert.ok(!w.document.querySelector('[data-person="Captain Swanson Kyle"]').classList.contains('in-photo'));
w.eval("view='lounge_people';draw()");
const damina = w.document.querySelector('[data-person="Damina Vontette"]');
const snardy = w.document.querySelector('[data-person="Snardy Vontette"]');
assert.ok(damina.classList.contains('in-photo'));
assert.ok(snardy.classList.contains('in-photo'));
assert.equal(damina.getAttribute('aria-label'), 'Talk to Damina Vontette');
assert.equal(snardy.getAttribute('aria-label'), 'Talk to Snardy Vontette');
damina.click();
assert.equal(w.eval('who'), 'Damina Vontette');
w.eval("view='bar_counter';draw()");
assert.ok(w.document.querySelector('[data-person="Oreo Malloy"]'));
assert.ok(!w.document.querySelector('[data-person="Oreo Malloy"]').classList.contains('in-photo'));
w.eval("view='promenade_side';draw()");
assert.ok(w.document.querySelector('[data-person="Potter McNare"]'));
assert.ok(!w.document.querySelector('[data-person="Potter McNare"]').classList.contains('in-photo'));
w.eval("view='control_helm';draw()");
w.eval("view='washroom_door';draw()");
const door = w.document.querySelector('#scene [data-move="bdeck_corr_office"]');
assert.ok(door, 'washroom door hotspot');
assert.equal(door.getAttribute('aria-label'), 'Exit to B-deck corridor');
assert.equal(door.querySelector('.exit-label').textContent, 'B-deck corridor');
assert.equal(w.document.querySelector('#navforward').disabled, false);
assert.equal(door.style.cursor, 'pointer');
door.click();
await new Promise(r => setTimeout(r, 250));
assert.equal(w.eval('view'), 'bdeck_corr_office');
assert.equal(standOf(w.eval('view')), 'b-north');
w.eval("view='washroom_door';draw()");
w.document.querySelector('#deckhud-open').click();
const mapDoor = w.document.querySelector('#deckhud-full [data-link="bcorridor-washroom"]');
assert.ok(mapDoor, 'popup door for current exit');
assert.equal(mapDoor.getAttribute('role'), 'button');
const distant = w.document.querySelector('#deckhud-full [data-link="lounge-promenade"]');
assert.equal(distant, null);
const otherDeck = w.document.querySelector('#deckhud-deck');
otherDeck.value = 'A';
otherDeck.dispatchEvent(new w.Event('change'));
const farDoor = w.document.querySelector('#deckhud-full [data-link="lounge-promenade"]');
assert.ok(farDoor, 'other deck still draws its doors');
assert.equal(farDoor.onclick, null);
const stayed = w.eval('view');
if (farDoor.onclick) farDoor.onclick();
assert.equal(w.eval('view'), stayed);
otherDeck.value = 'B';
otherDeck.dispatchEvent(new w.Event('change'));
w.document.querySelector('#deckhud-full [data-link="bcorridor-washroom"]').onclick();
await new Promise(r => setTimeout(r, 250));
assert.equal(w.eval('view'), 'bdeck_corr_office');
assert.equal(w.document.querySelector('#deckpop').hidden, true);
w.eval('ai["Bunny Treemont"].toured = true');
w.eval("view='crew_door';draw()");
const tourHot = w.document.querySelector('#scene [data-gated="tour"]');
assert.ok(tourHot, 'gated tour hotspot');
tourHot.click();
assert.equal(w.eval('view'), 'crew_door');
assert.ok(w.document.querySelector('#log').textContent.includes("It's locked."));
w.eval("view='tour_cells';draw()");
const climbHot = w.document.querySelector('#scene [data-gated="climb"]');
assert.ok(climbHot, 'gated ladder hotspot');
climbHot.click();
assert.equal(w.eval('view'), 'tour_cells');
assert.ok(w.document.querySelector('#log').textContent.includes("It's locked."));
w.eval("view='lounge_people';draw()");
const lockedHot = w.document.querySelector('#scene [data-move="locked"]');
assert.ok(lockedHot, 'lounge_people locked door hotspot');
const stayedLounge = w.eval('view');
lockedHot.click();
assert.equal(w.eval('view'), stayedLounge);
assert.ok(w.document.querySelector('#log').textContent.includes("It's locked."));
w.eval("view='promenade_far';draw()");
const farLocked = w.document.querySelector('#scene [data-move="locked"]');
assert.ok(farLocked, 'promenade_far locked opening hotspot');
const stayedFar = w.eval('view');
farLocked.click();
assert.equal(w.eval('view'), stayedFar);
assert.ok(w.document.querySelector('#log').textContent.includes("It's locked."));
w.eval("view='bdeck_washroom';draw()");
assert.equal(w.document.querySelector('#deckhud-where').textContent.includes('Washroom') || w.document.querySelector('#deckhud-where').textContent.includes('corridor') || w.document.querySelector('#deckhud-where').textContent.length > 0, true);
let missingHot = [];
const audit = [];
for (const id of gameNodes) {
  w.eval('view=' + JSON.stringify(id) + ';draw()');
  const row = {id, exits: []};
  for (const dir of ['forward', 'left', 'right']) {
    const dest = w.eval('nodes[' + JSON.stringify(id) + '].' + dir);
    if (!dest) continue;
    const same = placeOf(id) === placeOf(dest);
    if (dir !== 'forward') {
      if (!same || standOf(id) !== standOf(dest)) missingHot.push(id + ' turn leaves ' + dir);
      continue;
    }
    const hot = w.document.querySelector('#scene [data-move="' + dest + '"]');
    const label = hot && hot.getAttribute('aria-label');
    const hover = hot && hot.querySelector('.exit-label') && hot.querySelector('.exit-label').textContent;
    const good = label && (label.startsWith('Enter ') || label.startsWith('Exit ') || label === 'Continue forward');
    const hoverOk = hover && (hover === label || label.includes(hover));
    if (!hot || hot.style.cursor !== 'pointer' || !good || !hoverOk) {
      missingHot.push(id + ' ' + dir + ' -> ' + dest + ' ' + label);
    }
    row.exits.push(dir + ' → ' + dest + ' [' + (label || 'MISSING') + ']');
  }
  if (id === 'crew_door' || id === 'tour_cells' || id === 'keel_back') {
    const kind = id === 'crew_door' ? 'tour' : 'climb';
    const gated = w.document.querySelector('#scene [data-gated="' + kind + '"]');
    if (!gated || gated.style.cursor !== 'pointer') missingHot.push(id + ' gated ' + kind);
    row.exits.push('gated ' + kind + ' [' + (gated ? gated.getAttribute('aria-label') : 'MISSING') + ']');
  }
  audit.push(row);
}
assert.deepEqual(missingHot, []);
console.log('EXIT AUDIT');
for (const row of audit) console.log(row.id + ' | ' + (row.exits.join('; ') || '(no exit on this facing; turns stay in the room)'));
const ctx = {};
vm.runInNewContext(fs.readFileSync(new URL('./deck-map.js', import.meta.url), 'utf8') + '\nthis.svg=hindenburgDeckSvg;', ctx);
const svgs = {};
for (const deck of plan.decks) svgs[deck.id] = ctx.svg(plan, deck.id, null);
function linesOf(svg) { return [...svg.matchAll(/<line data-link="([^"]+)"/g)].map(m => m[1]); }
for (const stub of plan.stubs) {
  assert.ok(linesOf(svgs[stub.deck]).includes(stub.link), 'stub not drawn ' + stub.label);
  assert.ok(svgs[stub.deck].includes('data-arrow="shaft"'), 'stair arrow is a drawn shaft ' + stub.deck);
  assert.ok(!/[▲▼◀▶⬆⬇➤➔]/.test(svgs[stub.deck]), 'no decorative arrow glyphs ' + stub.deck);
}
for (const id of gameNodes) {
  for (const dir of ['forward', 'left', 'right']) {
    const dest = w.eval('nodes[' + JSON.stringify(id) + '].' + dir);
    if (!dest || placeOf(id) === placeOf(dest)) continue;
    const link = plan.links.find(l => (l.a === placeOf(id) && l.b === placeOf(dest)) || (l.b === placeOf(id) && l.a === placeOf(dest)));
    assert.ok(link, 'exit without link ' + id + ' ' + dir);
    const deck = plan.places[placeOf(id)].deck;
    assert.ok(linesOf(svgs[deck]).includes(link.id), 'exit without line ' + id + ' ' + dir);
  }
}
for (const [id, place] of Object.entries(plan.places)) {
  const deck = place.deck;
  const attached = plan.links.some(l => (l.a === id || l.b === id) && linesOf(svgs[deck]).includes(l.id))
    || plan.stubs.some(s => s.from === id && s.deck === deck && linesOf(svgs[deck]).includes(s.link));
  assert.ok(attached, 'floating room ' + id);
}
const info = Object.fromEntries(gameNodes.map(id => [id, w.eval('({left:nodes[' + JSON.stringify(id) + '].left,right:nodes[' + JSON.stringify(id) + '].right,forward:nodes[' + JSON.stringify(id) + '].forward,name:nodes[' + JSON.stringify(id) + '].name,facing:nodes[' + JSON.stringify(id) + '].facing})')]));
function walkDests(id) {
  const out = [];
  for (const dir of ['left', 'right', 'forward']) {
    const dest = info[id][dir];
    if (dest && info[dest]) out.push([dir, dest]);
  }
  const doors = w.eval('(nodes[' + JSON.stringify(id) + '] && nodes[' + JSON.stringify(id) + '].doors) || []');
  for (const d of doors) {
    if (d && d.dest && info[d.dest] && !out.some(pair => pair[1] === d.dest)) out.push(['door', d.dest]);
  }
  return out;
}
const seen = new Set(['washroom_stall']);
const via = {washroom_stall: 'start'};
const queue = ['washroom_stall'];
while (queue.length) {
  const id = queue.shift();
  for (const [dir, dest] of walkDests(id)) {
    if (!seen.has(dest)) { seen.add(dest); via[dest] = id + ' · ' + dir; queue.push(dest); }
  }
}
const free = [...seen];
if (!seen.has('tour_shoes')) { seen.add('tour_shoes'); via.tour_shoes = 'crew_door · escorted tour (gated)'; queue.push('tour_shoes'); }
if (!seen.has('girder_nook')) { seen.add('girder_nook'); via.girder_nook = 'keel_back or tour_cells · climb after the glimmer (gated)'; queue.push('girder_nook'); }
while (queue.length) {
  const id = queue.shift();
  for (const [dir, dest] of walkDests(id)) {
    if (!seen.has(dest)) { seen.add(dest); via[dest] = id + ' · ' + dir; queue.push(dest); }
  }
}
const unreachable = gameNodes.filter(id => !seen.has(id));
assert.deepEqual(unreachable, []);
const turnBugs = [];
for (const id of gameNodes) {
  let cursor = id;
  for (let step = 0; step < 4; step++) {
    const nxt = info[cursor].right;
    if (!nxt || !info[nxt]) { turnBugs.push(id + ' right broken at ' + cursor); break; }
    if (standOf(nxt) !== standOf(id) || placeOf(nxt) !== placeOf(id)) turnBugs.push(id + ' right leaves stand');
    cursor = nxt;
  }
  if (cursor !== id) turnBugs.push(id + ' 4 rights -> ' + cursor);
  const dest = info[id].forward;
  if (!dest || id === 'girder_nook') continue;
  const backHeading = (plan.nodes[dest].heading + 180) % 360;
  const back = gameNodes.find(v => standOf(v) === standOf(dest) && plan.nodes[v].heading === backHeading);
  const exitsFrom = nid => {
    const out = [];
    if (info[nid] && info[nid].forward && info[info[nid].forward]) out.push(info[nid].forward);
    const doors = w.eval('(nodes[' + JSON.stringify(nid) + '] && nodes[' + JSON.stringify(nid) + '].doors) || []');
    for (const d of doors) if (d && d.dest && info[d.dest] && !out.includes(d.dest)) out.push(d.dest);
    return out;
  };
  const oppositeOk = back && exitsFrom(back).some(d => standOf(d) === standOf(id));
  const anyBack = gameNodes.some(v => standOf(v) === standOf(dest) && exitsFrom(v).some(d => standOf(d) === standOf(id)));
  if (!oppositeOk && !anyBack) turnBugs.push(id + ' reverse forward -> ' + dest);
}
assert.deepEqual(turnBugs, []);
function segHits(x1, y1, x2, y2, r) {
  const left = r.x + 0.8, right = r.x + r.w - 0.8, top = r.y + 0.8, bot = r.y + r.h - 0.8;
  if (Math.abs(y1 - y2) < 0.3) {
    const y = y1, xlo = Math.min(x1, x2), xhi = Math.max(x1, x2);
    if (y <= top || y >= bot) return false;
    return xhi > left && xlo < right;
  }
  if (Math.abs(x1 - x2) > 0.3) return true;
  const x = x1, ylo = Math.min(y1, y2), yhi = Math.max(y1, y2);
  if (x <= left || x >= right) return false;
  return yhi > top && ylo < bot;
}
const orthoBugs = [];
for (const deck of plan.decks) {
  const svg = svgs[deck.id];
  const rooms = Object.entries(plan.places).filter(([, p]) => p.deck === deck.id).map(([id, p]) => ({id, ...p}));
  const boxes = rooms.concat(plan.stubs.filter(s => s.deck === deck.id).map(s => ({id: 'stub:' + s.link, ...s})));
  for (const m of svg.matchAll(/<line data-link="([^"]+)" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    const [, link, xs1, ys1, xs2, ys2] = m;
    const x1 = +xs1, y1 = +ys1, x2 = +xs2, y2 = +ys2;
    if (Math.abs(x1 - x2) > 0.3 && Math.abs(y1 - y2) > 0.3) orthoBugs.push(link + ' diagonal');
    const linkDef = plan.links.find(l => l.id === link);
    const allowed = new Set();
    if (linkDef) {
      if (plan.places[linkDef.a].deck === deck.id) allowed.add(linkDef.a);
      if (plan.places[linkDef.b].deck === deck.id) allowed.add(linkDef.b);
    }
    for (const s of plan.stubs) if (s.link === link && s.deck === deck.id) allowed.add('stub:' + s.link);
    for (const box of boxes) {
      if (allowed.has(box.id)) continue;
      if (segHits(x1, y1, x2, y2, box)) orthoBugs.push(link + ' crosses ' + box.id);
    }
  }
}
assert.deepEqual(orthoBugs, []);
assert.equal(w.document.querySelector('#talk'), null);
assert.equal(w.document.querySelector('#examine'), null);
assert.equal(w.document.querySelector('#take'), null);
assert.equal(w.document.querySelector('#use'), null);
assert.equal(w.document.querySelector('#back'), null);
assert.ok(w.document.querySelector('.arrowcol #navleft'));
assert.ok(w.document.querySelector('.arrowcol #navforward'));
assert.ok(w.document.querySelector('.arrowcol #navright'));
assert.equal(w.document.querySelector('#navback').getAttribute('aria-label'), 'Return the way you came');
w.eval("view='corridor_left';draw()");
assert.ok(w.document.querySelector('#scene [data-move="dining_w"]'), 'dining door from the corridor');
w.eval("view='b_mid_n';draw()");
assert.ok(w.document.querySelector('#scene [data-move="office_desk"]'), 'office door along the hall');
assert.ok(w.document.querySelector('#scene [data-move="bar_counter"]'), 'bar door along the hall');
w.eval("view='bar_counter';draw()");
const tap = w.document.querySelector('#scene [data-sink="bar_counter"]');
assert.ok(tap, 'bar tap');
tap.click();
assert.equal(w.eval('ai["Oreo Malloy"].sinkNoted'), true);
assert.ok(w.eval('ai["Oreo Malloy"].heard').some(s => s.indexOf('bar tap') >= 0));
assert.ok(html.includes("'cabin_door':'cabin_door'") || html.includes('"cabin_door":"cabin_door"'));
assert.ok(html.includes('tour_shoes'));
assert.ok(html.includes('bdeck_corr_office'));
assert.ok(html.includes('bdeck_corr_stairs'));
assert.equal(html.includes('tap objects to interact'), false);
assert.equal(w.document.querySelector('#scene .hint'), null);
w.eval("view='bdeck_stairs_door';draw()");
assert.equal(w.eval('nodes.bdeck_stairs_door.facing'), 'Main Corridor Door');
assert.equal(w.document.querySelector('#viewlabel').textContent, 'B-Deck Stair Landing · Main Corridor Door');
assert.equal(w.document.querySelector('#scene .hint'), null);
w.eval("view='washroom_stall';draw()");
assert.equal(w.eval('nodes.washroom_stall.facing'), 'Shower Stall');
assert.equal(w.document.querySelector('#viewlabel').textContent, 'B-Deck Washroom · Shower Stall');
w.eval("view='bdeck_corr_office';draw()");
assert.equal(w.eval('nodes.bdeck_corr_office.facing'), 'Nameplate Doors');
const longFacing = [];
for (const id of gameNodes) {
  const facing = w.eval('nodes[' + JSON.stringify(id) + '].facing');
  const words = facing.replace(/&/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length < 1 || words.length > 3) longFacing.push(id + ' ' + facing);
}
assert.deepEqual(longFacing, []);
w.eval("view='washroom_stall';draw()");
assert.ok(w.document.querySelector('#scene .scene-art'), 'stall photograph');
assert.ok(w.document.querySelector('#scene [data-wash="shower"]'), 'shower stays tappable');
assert.ok(w.document.querySelector('#scene [data-wash="toilet"]'), 'toilet stays tappable');
assert.equal(w.document.querySelector('#scene [data-sink]'), null);
assert.equal(w.document.querySelector('#scene [data-move]'), null);
assert.equal(w.document.querySelector('#scene .wash-basin'), null);
assert.equal(w.document.querySelector('#scene .wash-door'), null);
w.eval("view='bdeck_stairs_up';draw()");
assert.ok(w.document.querySelector('#scene .scene-art'), 'stairs north photograph');
assert.equal(w.eval('nodes.bdeck_stairs_up.forward'), 'corridor_left');
assert.ok(w.document.querySelector('#scene [data-move="corridor_left"].exit-stairs-up'));
w.eval("view='bdeck_stairs_door';draw()");
const stairDoor = w.document.querySelector('#scene [data-move="b_north_e"].exit-stairs-door');
assert.ok(stairDoor, 'centre door to the main corridor');
assert.equal(stairDoor.getAttribute('aria-label'), 'Enter B-Deck Main Corridor');
assert.equal(w.document.querySelector('#scene .doorway'), null);
w.eval("view='bdeck_stairs_wall';draw()");
assert.equal(w.eval('nodes.bdeck_stairs_wall.forward'), null);
assert.equal(w.document.querySelector('#scene [data-move]'), null);
w.eval("view='bdeck_stairs_bar';draw()");
assert.equal(w.eval('nodes.bdeck_stairs_bar.forward'), null);
assert.ok(w.document.querySelector('#scene [data-move="locked"]'), 'painted west-wall door is locked');
assert.equal(w.document.querySelector('#scene [data-move]:not([data-move="locked"])'), null);
w.eval("view='bdeck_corr_office';draw()");
assert.equal(w.eval('nodes.bdeck_corr_office.forward'), 'b_mid_s');
assert.equal(w.document.querySelector('#scene [data-move="b_crew_n"]'), null, 'no skip straight to the crew corridor');
assert.equal(w.document.querySelector('#scene [data-move="b_cab_n"]'), null, 'no skip straight to the cabin corridor');
const crewLocked = w.document.querySelector('#scene [data-move="locked"]');
assert.ok(crewLocked, 'left nameplate door is locked');
const midDoor = w.document.querySelector('#scene [data-move="b_mid_s"]');
assert.ok(midDoor, 'right door opens onto the B-deck mid corridor');
midDoor.click();
await new Promise(r => setTimeout(r, 250));
assert.equal(w.eval('view'), 'b_mid_s');
const blankDoorways = () => Array.from(w.document.querySelectorAll('#scene .doorway')).filter(el => !el.dataset.move || !w.eval('!!nodes[' + JSON.stringify(el.dataset.move) + ']') && el.dataset.move !== 'locked');
assert.equal(blankDoorways().length, 0, 'no blank door hotspots');
for (const id of ['promenade_aft', 'corridor_forward', 'b_cab_e', 'b_crew_e', 'b_crew_w']) {
  w.eval('view=' + JSON.stringify(id) + ';draw()');
  assert.equal(blankDoorways().length, 0, id + ' has no blank doorway');
}
// Ladder to the rings: arrive facing away from the hatch, come back down facing the way you started.
w.eval("ai[BUNNY].toured=true; ai['The Watcher in the Rings'].noticed=true");
for (const [from, land, back] of [['keel_back', 'girder_n', 'keel_walk'], ['tour_cells', 'girder_n', 'tour_cells_w']]) {
  w.eval('view=' + JSON.stringify(from) + ';draw()');
  const climb = w.document.querySelector('#scene [data-gated="climb"]');
  assert.ok(climb, from + ' has a climb control');
  climb.click();
  await new Promise(r => setTimeout(r, 250));
  if (from === 'keel_back') assert.ok(w.document.querySelector('#log').textContent.includes('You climb until'), 'first climb still narrates the nook');
  assert.equal(w.eval('view'), land, 'climb from ' + from + ' lands facing away from the hatch');
  assert.equal(w.eval('nodes.girder_nook.forward'), back, 'descent from ' + from);
  w.eval("view='girder_nook';draw()");
  assert.equal(w.eval('view'), 'girder_nook', 'turning to the nook shows the hatch view');
  assert.equal(w.eval('nodes.girder_nook.forward'), back);
  w.document.querySelector('#navforward').click();
  await new Promise(r => setTimeout(r, 250));
  assert.equal(w.eval('view'), back, 'descent from ' + from + ' lands on ' + back);
}
w.eval("view='bar_counter';draw()");
const oreo = w.document.querySelector('[data-person="Oreo Malloy"]');
assert.ok(oreo.classList.contains('cast-figure'));
assert.ok(oreo.querySelector('.cast-body'), 'full-body cutout in the bar');
assert.equal(oreo.querySelector('.cast-silhouette'), null);
oreo.click();
const stage = w.document.querySelector('#cast-stage');
assert.ok(stage && !stage.hidden, 'conversation shows the portrait');
assert.ok(stage.querySelector('img').getAttribute('src').startsWith('data:image/webp'));
assert.equal(w.eval('hindenburgMood("there is a bomb aboard", "fire will take the ship")'), 'surprised');
assert.equal(w.eval('hindenburgMood("you are a liar and a spy", "how dare you")'), 'frown');
assert.equal(w.eval('hindenburgMood("that was a lovely joke", "how amusing")'), 'smile');
assert.equal(w.eval('hindenburgMood("yes I agree", "exactly")'), 'nod');
assert.equal(w.eval('hindenburgMood("no, I refuse", "never")'), 'shake');
assert.equal(w.eval('hindenburgMood("I am sorry for your grief", "it is tragic")'), 'sad');
assert.equal(w.eval('hindenburgMood("the weather is mild", "the crossing continues")'), 'idle');
assert.equal(w.eval('hindenburgMapRelayMood("annoyed")'), 'frown');
assert.equal(w.eval('hindenburgMapRelayMood("wary")'), 'idle');
assert.equal(w.eval('hindenburgMapRelayMood("happy")'), 'smile');
assert.equal(w.eval('hindenburgMapRelayMood("unhappy")'), 'sad');
assert.equal(w.eval('hindenburgMapRelayMood("smile")'), 'smile');
assert.equal(w.eval('hindenburgReactionMood("the weather is mild", "the crossing continues", "shocked")'), 'surprised');
assert.equal(w.eval('hindenburgReactionMood("the weather is mild", "the crossing continues", "")'), 'idle');

// Reactions follow what is spoken: one pick per line, nothing on a timer.
{
  const lm = t => w.eval('hindenburgLineMood(' + JSON.stringify(t) + ')');
  assert.equal(lm('Good heavens?! A bomb?'), 'surprised');
  assert.equal(lm('I am terrified, please do not leave me here.'), 'surprised');
  assert.equal(lm('How dare you speak to me that way. Get out.'), 'frown');
  assert.equal(lm('I miss my late husband terribly.'), 'sad');
  assert.equal(lm('Ha ha, how droll you are.'), 'smile');
  assert.equal(lm('The crossing is rather smooth tonight.'), 'idle');
  assert.equal(w.eval('hindenburgReactionMood("you are a liar", "The crossing is smooth.", "")'), 'idle', 'player words do not colour the reply');
  assert.equal(w.eval('hindenburgReactionMood("", "The crossing is smooth.", "wary")'), 'idle');
  assert.equal(w.eval('hindenburgReactionMood("", "Fire will take the ship.", "wary")'), 'surprised', 'neutral tag falls back to the line text');
  assert.equal(w.eval('hindenburgReactionMood("", "The crossing is smooth.", "amused")'), 'smile', 'explicit tag wins');
  assert.equal(w.eval('hindenburgPlayerMood("I accuse you of the sabotage")'), 'surprised');
  assert.equal(w.eval('hindenburgPlayerMood("you are a fool")'), 'frown');
  assert.equal(w.eval('hindenburgPlayerMood("what time is dinner")'), '');
  const video = stage.querySelector('video');
  const srcSets = [];
  const desc = Object.getOwnPropertyDescriptor(w.HTMLMediaElement.prototype, 'src');
  Object.defineProperty(video, 'src', {configurable: true, get() { return desc.get.call(this); }, set(v) { srcSets.push(String(v).slice(0, 30)); desc.set.call(this, v); }});
  const sleepMs = ms => new Promise(r => setTimeout(r, ms));
  w.eval('window.hindenburgMoodLog = []');
  const mlog = () => w.eval('window.hindenburgMoodLog.length');
  const npcLine = t => w.eval('line("Oreo Malloy", ' + JSON.stringify(t) + ')');
  await sleepMs(1500);
  assert.equal(mlog(), 0, 'no mood picks while nobody speaks');
  assert.equal(srcSets.length, 0, 'no clip changes while nobody speaks');
  npcLine('The crossing is smooth tonight.');
  assert.equal(mlog(), 1);
  assert.equal(w.eval('window.hindenburgMoodLog[0].mood'), 'idle');
  assert.equal(srcSets.length, 1, 'one clip started for the line');
  assert.equal(video.loop, false, 'the clip plays once, it does not loop');
  await sleepMs(1500);
  assert.equal(mlog(), 1, 'mood holds between lines');
  assert.equal(srcSets.length, 1, 'clip does not restart on its own');
  npcLine('Good heavens?! There is a fire!');
  assert.equal(mlog(), 2);
  assert.equal(w.eval('window.hindenburgMoodLog[1].mood'), 'surprised');
  assert.equal(srcSets.length, 2, 'a new line starts a new clip');
  assert.equal(video.loop, false);
  w.eval('line("You", "what time is dinner", "you")');
  assert.equal(mlog(), 2, 'an ordinary player line changes nothing');
  assert.equal(srcSets.length, 2);
  w.eval('line("You", "I accuse you of the sabotage", "you")');
  assert.equal(mlog(), 3);
  assert.equal(w.eval('window.hindenburgMoodLog[2].kind'), 'player');
  assert.equal(w.eval('window.hindenburgMoodLog[2].mood'), 'surprised', 'accusation startles the listener');
  assert.equal(srcSets.length, 3);
  await sleepMs(1200);
  assert.equal(mlog(), 3);
  assert.equal(srcSets.length, 3, 'still nothing without new lines');
  w.eval('line("Narrator", "A bell rings.", "narrator")');
  assert.equal(mlog(), 3, 'narration does not move anyone');
  // Ambient blink: the idle clip replays once while a face is at rest; it is not a mood pick.
  const idleSrc = w.eval('CAST_PACK.oreo.clips.idle').slice(0, 30);
  const delayMs = w.eval('hindenburgBlinkDelay()');
  assert.ok(delayMs >= 4000 && delayMs <= 8000, 'blink delay is 4-8 s');
  w.eval('hindenburgBlinkDelay = () => 60');
  const before = srcSets.length;
  video.onended();                         // the reaction clip finished; the face is at rest
  await sleepMs(30);
  assert.equal(srcSets.length, before, 'no blink before its delay');
  await sleepMs(150);
  assert.equal(srcSets.length, before + 1, 'one blink after the delay');
  assert.equal(srcSets[srcSets.length - 1], idleSrc, 'the blink is the idle clip');
  assert.equal(video.loop, false, 'a blink plays once');
  assert.equal(mlog(), 3, 'a blink is not a mood pick');
  await sleepMs(150);
  assert.equal(srcSets.length, before + 1, 'no second blink while that one is still playing');
  video.onended();                         // blink finished; rest again, next blink scheduled
  await sleepMs(200);
  assert.equal(srcSets.length, before + 2, 'blinks repeat at rest');
  assert.equal(mlog(), 3, 'blinks never change the mood log');
  // A new line cancels a pending blink and sets its own mood.
  w.eval('hindenburgBlinkDelay = () => 300');
  video.onended();
  npcLine('Fire will take the ship!');
  assert.equal(mlog(), 4);
  assert.equal(w.eval('window.hindenburgMoodLog[3].mood'), 'surprised');
  const afterLine = srcSets.length;
  await sleepMs(450);
  assert.equal(srcSets.length, afterLine, 'no blink interrupts a mood clip');
  assert.equal(mlog(), 4);
  w.eval('hindenburgStopBlink()');
}
assert.equal(w.eval('hindenburgCastId("The Watcher in the Rings")'), '');
w.eval("view='girder_nook';draw()");
const eye = w.document.querySelector('[data-person="The Watcher in the Rings"]');
assert.ok(eye);
assert.ok(!eye.classList.contains('cast-figure'));
assert.equal(eye.querySelector('.cast-silhouette'), null);
w.eval("view='corridor_forward';draw()");
const steward = w.document.querySelector('[data-person="Manard Toxu"]');
assert.ok(steward.querySelector('.cast-body'));
steward.click();
assert.ok(String(w.eval('CAST_PACK.steward.clips.idle')).startsWith('data:video/webm'));
assert.ok(String(w.eval('CAST_PACK.helen.clips.sad')).startsWith('data:video/webm'));
assert.ok(String(w.eval('CAST_PACK.oreo.clips.smile')).startsWith('data:video/webm'));
assert.ok(w.document.querySelector('#cast-stage'));
const artSeen = new Map();
const doorBugs = [];
for (const id of gameNodes) {
  w.eval('view=' + JSON.stringify(id) + ';draw()');
  const img = w.document.querySelector('#scene .scene-art');
  if (!img) doorBugs.push(id + ' missing art');
  else {
    const src = img.getAttribute('src');
    if (artSeen.has(src)) doorBugs.push(id + ' shares art with ' + artSeen.get(src));
    else artSeen.set(src, id);
  }
  const moves = [...w.document.querySelectorAll('#scene [data-move]')].filter(el => el.dataset.move);
  const gated = [...w.document.querySelectorAll('#scene [data-gated]')];
  const spec = w.eval('HINDENBURG_DOORS[' + JSON.stringify(id) + ']') || {};
  let wantMove = Object.keys(spec).filter(k => k !== 'tour' && k !== 'climb');
  if (id === 'girder_nook') wantMove = wantMove.filter(k => k === w.eval('nodes.girder_nook.forward'));
  const wantGate = Object.keys(spec).filter(k => k === 'tour' || k === 'climb');
  if (moves.length !== wantMove.length) doorBugs.push(id + ' exits ' + moves.length + ' doors ' + wantMove.length);
  if (gated.length !== wantGate.length) doorBugs.push(id + ' gates ' + gated.length + ' painted ' + wantGate.length);
}
assert.deepEqual(doorBugs, []);
console.log('REACH');
for (const id of gameNodes.sort()) console.log(id + ' | ' + info[id].name + ' | ' + info[id].facing + ' | ' + via[id] + (free.includes(id) ? '' : ' | GATED'));

// Door / arrival consistency across the whole map.
const doorManifest = w.eval('HINDENBURG_DOORS');
const placeOfFace = id => plan.nodes[id] && plan.nodes[id].place;
const headingOf = id => {
  const node = plan.nodes[id];
  return node && typeof node.heading === 'number' ? node.heading : null;
};
const standOfFace = id => plan.nodes[id] && plan.nodes[id].stand;
const oppositeOf = id => {
  const stand = standOfFace(id);
  const heading = headingOf(id);
  if (stand == null || heading == null) return null;
  return gameNodes.find(v => standOfFace(v) === stand && (headingOf(v) + 180) % 360 === heading) || null;
};
const exitsOf = id => {
  const face = info[id] || {};
  const out = [];
  if (face.forward && nodesExist(face.forward)) out.push(face.forward);
  const doors = w.eval('(nodes[' + JSON.stringify(id) + '] && nodes[' + JSON.stringify(id) + '].doors) || []');
  for (const d of doors) {
    if (d && d.dest && nodesExist(d.dest) && !out.includes(d.dest)) out.push(d.dest);
  }
  return out;
};
function nodesExist(id) { return !!info[id]; }
const structural = [];
const notes = [];
for (const id of gameNodes) {
  const exits = exitsOf(id);
  const spec = doorManifest[id] || {};
  const painted = Object.keys(spec).filter(k => k !== 'tour' && k !== 'climb');
  for (const dest of exits) {
    if (!spec[dest]) structural.push(id + ' exit to ' + dest + ' has no painted door rect');
  }
  for (const key of painted) {
    const r = spec[key];
    if (!Array.isArray(r) || r.length !== 4) structural.push(id + ' ' + key + ' rect is not [x,y,w,h]');
    else {
      const [x, y, rw, rh] = r;
      if (x < 0 || y < 0 || rw <= 0 || rh <= 0 || x + rw > 1.01 || y + rh > 1.01) {
        structural.push(id + ' ' + key + ' rect out of bounds ' + JSON.stringify(r));
      }
    }
    // the ladder hatch lands on keel_walk or tour_cells_w depending on where you climbed from
    if (key !== 'locked' && !exits.includes(key) && info[key] && !(id === 'girder_nook' && key === 'tour_cells_w')) {
      structural.push(id + ' painted door to ' + key + ' is not an exit on this facing');
    }
  }
  for (const dest of exits) {
    if (placeOfFace(dest) === placeOfFace(id)) continue;
    const destPlace = placeOfFace(dest);
    const srcPlace = placeOfFace(id);
    const returnOnArrival = exitsOf(dest).some(d => placeOfFace(d) === srcPlace);
    const opp = oppositeOf(dest);
    const returnOnOpposite = opp && exitsOf(opp).some(d => placeOfFace(d) === srcPlace);
    const anyReturn = gameNodes.some(v => placeOfFace(v) === destPlace && exitsOf(v).some(d => placeOfFace(d) === srcPlace));
    if (!anyReturn) {
      const link = plan.links.find(l => (l.a === srcPlace && l.b === destPlace) || (l.b === srcPlace && l.a === destPlace));
      if (link && link.kind === 'door') structural.push(id + ' -> ' + dest + ' has no return door from ' + destPlace + ' back to ' + srcPlace);
      else notes.push(id + ' -> ' + dest + ': no door-type return from ' + destPlace + ' (link kind ' + ((link && link.kind) || 'none') + ')');
    } else if (!returnOnOpposite) {
      const why = opp
        ? (returnOnArrival ? 'door is on the arrival facing, not behind you on ' + opp : 'return is not on opposite facing ' + opp)
        : 'no opposite facing';
      structural.push(id + ' -> ' + dest + ': turning around does not show the door back to ' + srcPlace + ' (' + why + ')');
    }
  }
}
for (const link of plan.links) {
  if (link.kind === 'gated') continue;
  const a = link.a, b = link.b;
  const aHas = gameNodes.some(id => placeOfFace(id) === a && exitsOf(id).some(d => placeOfFace(d) === b));
  const bHas = gameNodes.some(id => placeOfFace(id) === b && exitsOf(id).some(d => placeOfFace(d) === a));
  if (aHas && !bHas) structural.push('link ' + link.id + ': ' + a + ' can enter ' + b + ' but no door back');
  if (bHas && !aHas) structural.push('link ' + link.id + ': ' + b + ' can enter ' + a + ' but no door back');
}
console.log('DOOR CONSISTENCY');
if (structural.length) console.log('STRUCTURAL', structural.join(' | '));
else console.log('STRUCTURAL none');
if (notes.length) {
  console.log('ARRIVAL NOTES');
  for (const n of notes) console.log('  ' + n);
} else console.log('ARRIVAL NOTES none');
assert.deepEqual(structural, []);

// Skip and replay paths for the introduction.
const introStayed = w.eval('view');
w.eval('hindenburgOpenIntro({mode:"replay", restoreTitle:false})');
assert.equal(w.document.querySelector('#introoverlay').hidden, false, 'introduction can be replayed');
assert.equal(w.document.querySelector('#intro-title').textContent, 'The 6th of May, 1937');
w.document.querySelector('#intro-skip').click();
assert.equal(w.document.querySelector('#introoverlay').hidden, true, 'skip closes the introduction');
assert.equal(w.eval('view'), introStayed, 'skipping a replay leaves the room unchanged');
w.eval('localStorage.removeItem("hindenburg_intro_seen")');
w.eval('hindenburgOpenIntro({mode:"start", onDone:null, restoreTitle:false})');
w.document.querySelector('#intro-skip').click();
assert.equal(w.document.querySelector('#introoverlay').hidden, true);
assert.equal(w.eval('localStorage.getItem("hindenburg_intro_seen")'), '1', 'skipping the first showing still records it as seen');


// ---- Regression checks from the outside playtest review ----
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function bootGame(save, opts) {
  const d = new JSDOM(html, {runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://hindenburg.secretlabcoat-0ba.workers.dev/', beforeParse(win) {
    win.HTMLElement.prototype.scrollIntoView = function () {};
    if (save) win.localStorage.setItem('hindenburg_save_v1', save);
    if (opts && opts.introSeen) win.localStorage.setItem('hindenburg_intro_seen', '1');
  }});
  await sleep(60);
  const win = d.window;
  win.document.querySelector('#startgame').click();
  await sleep(40);
  const intro = win.document.querySelector('#introoverlay');
  if (intro && !intro.hidden) { win.document.querySelector('#intro-skip').click(); await sleep(40); }
  return win;
}
async function idle(win) { for (let i = 0; i < 200 && win.eval('busy'); i++) await sleep(5); await sleep(5); }
const logOf = win => win.document.querySelector('#log').textContent;
const guideText = win => { const b = win.document.getElementById('guidebar'); return !b || b.hidden ? '' : b.querySelector('p').textContent; };

// 1) the brass key opens only the crew-access door, permanently
{
  const g = await bootGame();
  assert.ok(g.eval("gameItems.some(i => i.name === 'Key')"), 'player starts with the key');
  g.eval("busy=false;view='bdeck_corr_office';draw()");
  g.document.querySelector('#scene [data-move="locked"]').click();
  assert.equal(g.eval('view'), 'bdeck_corr_office');
  assert.ok(logOf(g).includes('might fit'), 'locked door hints at the key when it is not selected');
  assert.ok(logOf(g).includes('open the key in your items and press Use'), 'hint names the Use button');
  g.eval("hindenburgExamine({title:'Key', text:'k', icon:'K', item: gameItems.find(i => i.name === 'Key')})");
  g.document.querySelector('#examineuse').click();
  assert.equal(g.eval('selected'), 'Key');
  for (const other of ['bdeck_stairs', 'bdeck_stairs_bar', 'b_cab_n', 'lounge_people']) {
    g.eval('busy=false;view=' + JSON.stringify(other) + ';draw()');
    const hot = g.document.querySelector('#scene [data-move="locked"]');
    assert.ok(hot, other + ' has a locked door');
    hot.click();
    assert.equal(g.eval('view'), other, other + ' stays shut');
    assert.ok(logOf(g).includes('does not fit this lock'), other + ' rattles');
  }
  assert.equal(g.eval('Object.keys(hindenburgUnlocked).length'), 0);
  g.eval("busy=false;view='bdeck_corr_office';draw()");
  g.document.querySelector('#scene [data-move="locked"]').click();
  await idle(g);
  assert.equal(g.eval('view'), 'b_crew_n', 'key unlocks the crew door and goes through');
  assert.equal(g.eval('hindenburgUnlocked.bdeck_corr_office'), true);
  assert.equal(g.eval('hindenburgLastSound'), 'unlock', 'unlock sound plays');
  assert.ok(logOf(g).includes('The brass key turns'), 'unlock narration');
  assert.equal(g.eval('selected'), '');
  const saved = JSON.parse(g.localStorage.getItem('hindenburg_save_v1'));
  assert.equal(saved.unlocked.bdeck_corr_office, true, 'unlock is saved');
  g.eval("busy=false;view='bdeck_corr_office';draw()");
  assert.equal(g.document.querySelector('#scene [data-move="locked"]'), null, 'opened door is not locked any more');
  const open = g.document.querySelector('#scene [data-move="b_crew_n"]');
  assert.ok(open, 'opened door is a normal exit');
  const r = open.style;
  const g2 = await bootGame(g.localStorage.getItem('hindenburg_save_v1'));
  assert.equal(g2.eval('hindenburgUnlocked.bdeck_corr_office'), true, 'unlock survives a reload');
  g2.eval("busy=false;view='bdeck_corr_office';draw()");
  assert.equal(g2.document.querySelector('#scene [data-move="locked"]'), null);
  g2.document.querySelector('#scene [data-move="b_crew_n"]').click();
  await idle(g2);
  assert.equal(g2.eval('view'), 'b_crew_n', 'reloaded game goes through the unlocked door');
  // the key never gates the stairs to A deck
  const g3 = await bootGame();
  g3.eval("busy=false;view='bdeck_stairs';draw()");
  g3.document.querySelector('#scene [data-move="bdeck_stairs_up"]').click();
  await idle(g3);
  g3.document.querySelector('#scene [data-move="corridor_left"]').click();
  await idle(g3);
  assert.equal(g3.eval('view'), 'corridor_left', 'A deck is reachable without the key');
  assert.equal(g3.eval('Object.keys(hindenburgUnlocked).length'), 0);
}

// 2) the guide advances when the washroom is left, and the return line is gated on a real flag
{
  const g = await bootGame();
  assert.ok(guideText(g).includes('Turn to face the door'));
  g.eval('hindenburgReturn()');
  assert.ok(logOf(g).includes('You have not come through a door yet'), 'line shows before any door');
  g.eval("busy=false;view='washroom_door';draw()");
  g.document.querySelector('#navforward').click();
  await idle(g);
  assert.equal(g.eval('view'), 'bdeck_corr_office');
  assert.ok(!guideText(g).includes('Turn to face'), 'washroom hint is gone after leaving');
  assert.ok(guideText(g).includes('stairs to A deck'));
  assert.equal(g.eval('hindenburgDoorUsed'), true);
  g.eval("busy=false;travel('bdeck_stairs')");
  await idle(g);
  g.eval("busy=false;travel('bdeck_stairs_up')");
  await idle(g);
  assert.equal(g.eval('hindenburgGuide.done'), true, 'guide finishes once the player has moved on');
  assert.equal(guideText(g), '');
  // after a reload the old line must not come back
  const g2 = await bootGame(g.localStorage.getItem('hindenburg_save_v1'));
  g2.eval('hindenburgPath.length = 0');
  const before = logOf(g2).split('You have not come through a door yet').length;
  g2.eval('hindenburgReturn()');
  assert.equal(logOf(g2).split('You have not come through a door yet').length, before, 'no stale "not come through a door" line');
  assert.ok(logOf(g2).includes('nowhere further back'));
  assert.equal(guideText(g2), '', 'guide stays dismissed after reload');
  assert.ok(g2.eval('hindenburgPath.length') === 0);
}

// 3) the guide Skip button clears the prompt and plays well with the intro slideshow
{
  const g = await bootGame();
  assert.ok(guideText(g));
  g.document.querySelector('#guideskip').click();
  assert.equal(guideText(g), '', 'skip hides the prompt');
  assert.equal(g.eval('hindenburgGuide.done'), true);
  g.eval("busy=false;view='washroom_door';draw()");
  g.document.querySelector('#navforward').click();
  await idle(g);
  assert.equal(guideText(g), '', 'skipped guide stays gone after moving');
  assert.equal(JSON.parse(g.localStorage.getItem('hindenburg_save_v1')).guide.done, true, 'skip is saved');
  g.eval('hindenburgOpenIntro({mode:"replay", restoreTitle:false})');
  assert.equal(guideText(g), '');
  g.document.querySelector('#intro-skip').click();
  assert.equal(g.document.querySelector('#introoverlay').hidden, true);
  assert.equal(guideText(g), '', 'replaying the intro does not bring the guide back');
  assert.equal(g.eval('hindenburgGuide.done'), true);
  // skip in the second step too, and the intro "Skip" is a different control
  const h = await bootGame();
  h.eval("busy=false;view='washroom_door';draw()");
  h.document.querySelector('#navforward').click();
  await idle(h);
  assert.ok(guideText(h).includes('stairs to A deck'));
  h.document.querySelector('#guideskip').click();
  assert.equal(guideText(h), '');
  h.eval("busy=false;view='bdeck_stairs';draw()");
  assert.equal(guideText(h), '');
  // a fresh voyage shows the guide again (intro already seen)
  h.eval('localStorage.setItem("hindenburg_intro_seen","1")');
  h.eval('newGame()');
  await sleep(30);
  assert.ok(guideText(h).includes('Turn to face the door'), 'new voyage restarts the guide');
  assert.equal(h.eval('Object.keys(hindenburgUnlocked).length'), 0);
}

// 4) view label, minimap marker and place name stay in sync after every move and turn
{
  const g = await bootGame();
  const planNodes = g.eval('hindenburgPlan').nodes;
  const places = g.eval('hindenburgPlan').places;
  const drift = [];
  const sync = tag => {
    const v = g.eval('view');
    const n = JSON.parse(g.eval('JSON.stringify(nodes[view])'));
    const label = g.document.getElementById('viewlabel').textContent;
    if (label !== n.name + ' \u00b7 ' + n.facing) drift.push(tag + ' ' + v + ' label "' + label + '"');
    const marks = [...g.document.querySelectorAll('[data-player]')].map(e => e.getAttribute('data-node') + '/' + e.getAttribute('data-heading'));
    if (!marks.length || marks.some(m => m !== v + '/' + planNodes[v].heading)) drift.push(tag + ' ' + v + ' marker ' + marks.join(','));
    if (g.document.getElementById('deckhud-where').textContent !== places[planNodes[v].place].label) drift.push(tag + ' ' + v + ' place name');
  };
  for (const id of gameNodes) {
    g.eval('busy=false;view=' + JSON.stringify(id) + ';draw()');
    sync('draw');
    for (const sel of ['#navleft', '#navright', '#navforward']) {
      g.eval('busy=false;view=' + JSON.stringify(id) + ';draw()');
      const b = g.document.querySelector(sel);
      if (!b || b.disabled) continue;
      b.click(); sync('mid ' + sel); await idle(g); sync('after ' + id + ' ' + sel);
    }
    for (const dest of [...g.document.querySelectorAll('#scene [data-move]')].map(el => el.dataset.move).filter(d => d && gameNodes.includes(d))) {
      g.eval('busy=false;view=' + JSON.stringify(id) + ';draw()');
      const el = g.document.querySelector('#scene [data-move="' + dest + '"]');
      if (!el) continue;
      el.click(); sync('mid tap'); await idle(g); sync('after tap ' + id + '->' + dest);
    }
  }
  // Return button, ladder and a save/restore round trip
  g.eval("busy=false;view='keel_back';draw()");
  g.eval("ai[BUNNY].toured=true; ai['The Watcher in the Rings'].noticed=true;busy=false;view='keel_back';draw()");
  g.document.querySelector('#scene [data-gated="climb"]').click(); await idle(g); sync('climb');
  g.eval("busy=false;view='b_mid_n';draw()");
  g.eval("busy=false;travel('bdeck_washroom')"); await idle(g);
  g.eval('hindenburgReturn()'); await idle(g); sync('return');
  const g2 = await bootGame(g.localStorage.getItem('hindenburg_save_v1'));
  const v2 = g2.eval('view');
  const lab2 = g2.document.getElementById('viewlabel').textContent;
  const n2 = JSON.parse(g2.eval('JSON.stringify(nodes[view])'));
  assert.equal(lab2, n2.name + ' \u00b7 ' + n2.facing, 'label after restore');
  assert.equal(g2.document.querySelector('[data-player]').getAttribute('data-node'), v2, 'minimap after restore');
  assert.deepEqual(drift, []);
}


// ---- Met-only intro people slide and the paged notebook ----
{
  const ALL = ['Manard Toxu', 'Helen Karens', 'Captain Swanson Kyle', 'Emilio Estavant', 'Colonel Landry Stoppard', 'Vaunice Charles', 'Potter McNare', 'Damina Vontette', 'Snardy Vontette', 'Oreo Malloy', 'Bunny Treemont'];
  const rawBoot = async (save, clickTitle) => {
    const d = new JSDOM(html, {runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://hindenburg.secretlabcoat-0ba.workers.dev/', beforeParse(win) {
      win.HTMLElement.prototype.scrollIntoView = function () {};
      if (save) win.localStorage.setItem('hindenburg_save_v1', save);
    }});
    await sleep(60);
    return d.window;
  };
  const peopleSlide = win => {
    const intro = win.document.querySelector('#introoverlay');
    for (let i = 0; i < 6 && intro.querySelector('#intro-title').textContent !== 'Those aboard'; i++) intro.querySelector('#intro-next').click();
    assert.equal(intro.querySelector('#intro-title').textContent, 'Those aboard');
    return intro;
  };
  // first play: everyone is a dark silhouette with no name
  const first = await rawBoot();
  first.document.querySelector('#startgame').click();
  await sleep(40);
  let slide = peopleSlide(first);
  assert.equal(slide.querySelectorAll('.intro-face').length, 11);
  assert.equal(slide.querySelectorAll('.intro-face.is-unmet').length, 11, 'first play: all darkened');
  const faceText = slide.querySelector('.intro-faces').textContent.replace(/\?/g, '').trim();
  assert.equal(faceText, '', 'no names or roles are revealed for unmet people');
  for (const n of ALL) assert.ok(!slide.querySelector('.intro-faces').innerHTML.includes(n), n + ' is not named');
  assert.ok(first.document.getElementById('intro-css').textContent.includes('.intro-face.is-unmet img{filter:brightness(0)'), 'portrait is darkened to near-black');
  assert.equal(slide.querySelectorAll('.intro-face img').length, 11, 'silhouettes still use the portrait shapes');

  // notebook with nobody met
  const g = await bootGame();
  g.eval('openNotebook()');
  assert.equal(g.document.querySelector('#nb-indicator').textContent, 'Page 1 of 2');
  assert.equal(g.document.querySelectorAll('.nb-face').length, 0);
  for (const n of ALL) assert.ok(!g.document.getElementById('notebookBody').textContent.includes(n), n + ' absent from an empty notebook');
  g.eval("document.querySelector('#closeNotebook').click()");

  // meet two people
  g.eval("view='lounge_side';busy=false;draw()");
  g.eval("choose('Colonel Landry Stoppard')");
  g.eval("view='corridor_forward';busy=false;draw();choose('Manard Toxu')");
  assert.equal(g.eval("ai['Manard Toxu'].met"), true);
  g.eval('openNotebook()');
  const nbText = () => g.document.getElementById('notebookBody').textContent;
  assert.equal(g.document.querySelector('#nb-indicator').textContent, 'Page 1 of 4');
  const rosterNames = () => [...g.document.querySelectorAll('.nb-face strong')].map(e => e.textContent);
  assert.deepEqual(rosterNames(), ['Colonel Landry Stoppard', 'Manard Toxu']);
  assert.ok(g.document.querySelector('.nb-face img'), 'roster shows faces');
  for (const n of ALL.filter(n => !rosterNames().includes(n))) assert.ok(!nbText().includes(n), n + ' stays out of the notebook');
  assert.equal(g.document.querySelector('#nb-prev').disabled, true);
  g.document.querySelector('#nb-next').click();
  assert.equal(g.document.querySelector('.nb-page h2').textContent, 'Colonel Landry Stoppard');
  assert.equal(g.document.querySelector('#nb-indicator').textContent, 'Page 2 of 4');
  assert.ok(g.document.querySelector('.nb-person img'), 'person page has a portrait');
  assert.ok(nbText().includes('Retired colonel'), 'person page shows the role');
  g.document.querySelector('#nb-next').click();
  assert.equal(g.document.querySelector('.nb-page h2').textContent, 'Manard Toxu');
  g.document.querySelector('#nb-next').click();
  assert.equal(g.document.querySelector('.nb-page').dataset.kind, 'notes');
  assert.equal(g.document.querySelector('#nb-next').disabled, true);
  g.document.querySelector('#nb-prev').click(); g.document.querySelector('#nb-prev').click(); g.document.querySelector('#nb-prev').click();
  assert.equal(g.document.querySelector('.nb-page').dataset.kind, 'roster');
  g.document.querySelectorAll('.nb-face')[1].click();
  assert.equal(g.document.querySelector('.nb-page h2').textContent, 'Manard Toxu', 'tapping a face jumps to that person');
  // swipe
  const touch = (type, x) => { const e = new g.Event(type); e.changedTouches = [{clientX: x, clientY: 10}]; g.document.querySelector('.nb-book').dispatchEvent(e); };
  touch('touchstart', 220); touch('touchend', 60);
  assert.equal(g.document.querySelector('.nb-page').dataset.kind, 'notes', 'swipe left turns the page');
  touch('touchstart', 60); touch('touchend', 220);
  assert.equal(g.document.querySelector('.nb-page h2').textContent, 'Manard Toxu', 'swipe right turns back');
  // meeting a third person adds a roster face and a page
  g.eval("document.querySelector('#closeNotebook').click()");
  g.eval("view='promenade_side';busy=false;draw();choose('Potter McNare')");
  g.eval('openNotebook()');
  assert.equal(g.document.querySelector('#nb-indicator').textContent, 'Page 1 of 5');
  assert.ok(rosterNames().includes('Potter McNare'));
  g.document.querySelectorAll('.nb-face')[2].click();
  assert.equal(g.document.querySelector('.nb-page h2').textContent, 'Potter McNare');
  g.eval("document.querySelector('#closeNotebook').click()");

  // mid-game replay of the introduction reflects progress
  g.eval('hindenburgOpenIntro({mode:"replay", restoreTitle:false})');
  slide = peopleSlide(g);
  assert.equal(slide.querySelectorAll('.intro-face:not(.is-unmet)').length, 3);
  assert.equal(slide.querySelectorAll('.intro-face.is-unmet').length, 8);
  const shown = [...slide.querySelectorAll('.intro-face:not(.is-unmet) strong')].map(e => e.textContent).sort();
  assert.deepEqual(shown, ['Colonel Landry Stoppard', 'Manard Toxu', 'Potter McNare']);
  assert.ok(slide.textContent.includes('Chief Steward'), 'met people show their role');
  g.document.querySelector('#intro-skip').click();

  // survives a save and reload
  g.eval('saveGame()');
  const save = g.localStorage.getItem('hindenburg_save_v1');
  const g2 = await bootGame(save);
  g2.eval('openNotebook()');
  assert.equal(g2.document.querySelector('#nb-indicator').textContent, 'Page 1 of 5');
  assert.deepEqual([...g2.document.querySelectorAll('.nb-face strong')].map(e => e.textContent), ['Colonel Landry Stoppard', 'Manard Toxu', 'Potter McNare']);
  assert.ok(!g2.document.getElementById('notebookBody').textContent.includes('Helen Karens'));
  // title replay before Continue reflects the saved progress
  const t2 = await rawBoot(save);
  t2.document.querySelector('#intro-replay').click();
  slide = peopleSlide(t2);
  assert.equal(slide.querySelectorAll('.intro-face:not(.is-unmet)').length, 3, 'title replay reads the saved game');
  assert.equal(slide.querySelectorAll('.intro-face.is-unmet').length, 8);
  // a title replay with no save is all dark
  const t3 = await rawBoot();
  t3.document.querySelector('#intro-replay').click();
  slide = peopleSlide(t3);
  assert.equal(slide.querySelectorAll('.intro-face.is-unmet').length, 11);
}

// Playtest fixes: exits strip, hotspot settling, close button, New Voyage confirm, z-order CSS.
{
  const g = await bootGame();
  const css = g.document.documentElement.outerHTML;
  assert.ok(/\[data-person\]\{opacity:1!important;z-index:7/.test(css), 'NPC figures sit above exit hotspots');
  assert.ok(/#deckhud\{position:fixed;z-index:25/.test(css), 'minimap sits under modals');
  // exits strip lists every exit with a label
  g.eval("busy=false;view='corridor_left';draw()");
  const strip = g.document.getElementById('exitstrip');
  assert.ok(strip && !strip.hidden, 'exits strip exists');
  const labels = [...strip.querySelectorAll('button')].map(b => b.textContent);
  assert.ok(labels.includes('Dining Room') && labels.includes('Passenger Cabin (A deck)'), 'strip names both side doors: ' + labels.join(','));
  strip.querySelectorAll('button')[labels.indexOf('Dining Room')].click();
  await sleep(300);
  assert.equal(g.eval('view'), 'dining_w', 'strip button walks through the door');
  g.eval("busy=false;view='tour_end';draw()");
  const tl = [...g.document.querySelectorAll('#exitstrip button')].map(b => b.textContent);
  assert.ok(tl.includes('Hang Back') && tl.some(t => /Keel Walkway/.test(t)) && tl.some(t => /Locked/.test(t)), 'tour end strip: ' + tl.join(','));
  const hb = g.document.querySelector('[data-act="tourend"]');
  assert.ok(hb.classList.contains('photo-exit'));
  // end-conversation button
  g.eval("busy=false;view='lounge_side';draw()");
  g.document.querySelector('#scene [data-person="Colonel Landry Stoppard"]').click();
  assert.equal(g.eval('who'), 'Colonel Landry Stoppard');
  const close = g.document.getElementById('cast-close');
  assert.ok(close && close.textContent.includes('End conversation'), 'visible close button');
  close.click();
  assert.equal(g.eval('who'), '', 'closing ends the conversation');
  assert.ok(g.document.getElementById('cast-stage').hidden, 'portrait hidden');
  assert.ok(g.document.querySelector('#scene [data-person]'), 'scene is back');
  // phone: one tap opens the full map
  g.eval("window.matchMedia = q => ({matches: /max-width: 700px/.test(q), addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}})");
  g.document.getElementById('deckhud-collapse').click();
  assert.ok(!g.document.getElementById('deckpop').hidden, 'on a phone one tap on Map opens the full map');
  g.document.getElementById('deckpop-close').click();
  assert.ok(g.document.getElementById('deckhud').classList.contains('is-collapsed'), 'phone minimap stays collapsed');
}
{
  // New Voyage asks before erasing the save
  const seed = await bootGame();
  seed.eval("busy=false;view='lounge_side';draw();saveGame()");
  const save = seed.localStorage.getItem('hindenburg_save_v1');
  assert.ok(save);
  const d = new JSDOM(html, {runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://hindenburg.secretlabcoat-0ba.workers.dev/', beforeParse(win) {
    win.HTMLElement.prototype.scrollIntoView = function () {};
    win.localStorage.setItem('hindenburg_save_v1', save);
    win.localStorage.setItem('hindenburg_intro_seen', '1');
  }});
  await sleep(80);
  const nw = d.window.document.getElementById('newgame');
  assert.ok(nw, 'title offers New Voyage when a save exists');
  nw.click();
  const pop = d.window.document.getElementById('confirmpop');
  assert.ok(pop && !pop.hidden, 'confirm step appears');
  assert.equal(d.window.localStorage.getItem('hindenburg_save_v1'), save, 'save untouched before confirming');
  d.window.document.getElementById('confirmkeep').click();
  assert.ok(pop.hidden);
  assert.equal(d.window.localStorage.getItem('hindenburg_save_v1'), save, 'Keep leaves the save alone');
  assert.ok(!d.window.document.getElementById('titleoverlay').hidden, 'still on the title');
  nw.click();
  d.window.document.getElementById('confirmerase').click();
  await sleep(100);
  assert.ok(d.window.document.getElementById('titleoverlay').hidden, 'erase starts a new voyage');
  assert.equal(d.window.eval('view'), 'washroom_stall');
}

console.log('deck map tests passed', gameNodes.length, 'nodes', plan.decks.length, 'decks');
