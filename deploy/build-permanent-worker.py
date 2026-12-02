#!/usr/bin/env python3
"""Build the permanent Worker HTML.

Baseline is the catch-all HTML from
https://hindenburg.secretlabcoat-0ba.workers.dev/ (git 59d0b47).
Scene photographs are ShareHTML's ready WebPs, except the bathroom:
east, south, and west walls come from the uploaded 2026-11-08 originals.
The north curtain stays the reference those walls were drawn against.
The west wall is added to the washroom turn cycle. The south door still
exits to the B-deck corridor. The AI relay is unchanged.
"""
import base64, hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BASE = (ROOT / 'permanent-baseline.html').read_bytes()
ART = ROOT / 'sharehtml-art'
BATH = ROOT / 'bathroom-20261108'
OUT = ROOT / 'hindenburg-worker.html'
MODULE = ROOT / 'hindenburg-worker-module.mjs'

# North curtain WebP kept on disk as the grading source. The embedded
# washroom pictures are the colour-matched set in bathroom-harmonized/.
STALL = '96135f0dfdc0b28b5aaef817c027a6c03703108588592610a2fd9fde4ab313f2'
HARM = ROOT / 'bathroom-harmonized'
HARMONIZED = {
    'washroom_stall': '81f1de5d504d2f3e3ab373339be83727df3d937ae100d716e5a4a3e635a5493b',
    'washroom_basins': '6e777ff7cdbb533d16ab3c7fd1472561e9bf7ed75ec06d549f693b0cd6af1a84',
    'washroom_door': 'a9eca5ea53becf193058572c18902246f2dd8d4062a3ad4139c00b5291885cb6',
    'washroom_wall': '205b1a3f9acc9af13ab08661abca3a915b4486e86242a0a0b322b55e36c3b8b7',
}
OLD_BATHROOM = {
    'washroom_basins': '4cd0b7484391d0fec40bcd7e361744ad2417349fe038f2c99baa2638db385a2b',
    'washroom_door': '0a213e84d96dcecd32e94288bd8c27da289d0604437b8e0941059f7e3aed7134',
}

# Worker view id -> ShareHTML ready photograph. bdeck_washroom is the permanent
# game's name for the corridor wall whose ready photo is bdeck_corr_washdoor.
VIEW_ART = {
    'washroom_stall': 'washroom_stall',
    'washroom_basins': 'washroom_basins',
    'washroom_door': 'washroom_door',
    'washroom_wall': 'washroom_wall',
    'cabin_bunk': 'cabin_bunk',
    'cabin_window': 'cabin_window',
    'cabin_desk': 'cabin_desk',
    'cabin_door': 'cabin_door',
    'lounge_windows': 'lounge_windows',
    'lounge_people': 'lounge_people',
    'promenade_far': 'promenade_far',
    'promenade_side': 'promenade_far',
    'corridor_forward': 'corridor_forward',
    'corridor_end': 'corridor_forward',
    'corridor_left': 'corridor_forward',
    'corridor_right': 'bdeck_corr_stairs',
    'bar_counter': 'bar_counter',
    'office_desk': 'office_desk',
    'bdeck_washroom': 'bdeck_corr_washdoor',
    'bdeck_stairs': 'bdeck_corr_stairs',
    'bdeck_stairs_up': 'bdeck_stairs_up',
    'bdeck_stairs_wall': 'bdeck_stairs_wall',
    'bdeck_stairs_door': 'bdeck_stairs_door',
    'bdeck_stairs_bar': 'bdeck_stairs_bar',
    'bdeck_corr_office': 'bdeck_corr_south',
    'b_mid_w': 'bdeck_corr_office',
    'b_mid_n': 'corridor_forward',
    'b_mid_s': 'corridor_forward',
    'b_cab_n': 'corridor_forward',
    'b_crew_n': 'corridor_forward',
    'bdeck_cabins': 'corridor_forward',
    'adeck_cabin': 'adeck_cabin',
    'keel_walk': 'keel_walk',
    'keel_b_e': 'keel_walk',
    'keel_m_e': 'keel_walk',
    'keel_m_w': 'keel_walk',
    'keel_e_w': 'keel_walk',
    'control_helm': 'control_helm',
    'girder_nook': 'girder_nook',
    'tour_shoes': 'tour_shoes',
    'tour_cells': 'tour_cells',
    'tour_tanks': 'tour_tanks',
    'tour_end': 'tour_end',
}
# These ready photos have no node in the permanent 36-view game.
UNMAPPED_READY = []
# Painted central opening, and the permanent scene has no data-move hotspot.
CENTER_EXIT = ['keel_walk', 'tour_end']

expected = json.loads((ART / 'hashes.json').read_text())
if expected.get('washroom_stall') != STALL:
    raise SystemExit('north curtain hash drifted')
if hashlib.sha256((ART / 'washroom_stall.webp').read_bytes()).hexdigest() != STALL:
    raise SystemExit('north curtain file changed')
images = {}
for name, sha in expected.items():
    if name in HARMONIZED:
        continue  # bathroom walls are the harmonized set, not the older bytes
    raw = (ART / f'{name}.webp').read_bytes()
    got = hashlib.sha256(raw).hexdigest()
    if got != sha:
        raise SystemExit(f'{name} sha256 {got} != ShareHTML {sha}')
    images[name] = 'data:image/webp;base64,' + base64.b64encode(raw).decode()
for name, sha in HARMONIZED.items():
    raw = (HARM / f'{name}.webp').read_bytes()
    got = hashlib.sha256(raw).hexdigest()
    if got != sha:
        raise SystemExit(f'{name} sha256 {got} != harmonized bathroom {sha}')
    images[name] = 'data:image/webp;base64,' + base64.b64encode(raw).decode()
FACE = ROOT / 'facing-art'
FACING = {
    'cabin_door': '8e387bd2cf4a073c9aa8325b033fa509970feef37e9bb11bd7aa51d030683e17',
    'tour_shoes': 'd99b239f7f7be69697870b8616f7446af2ba680ff83fa9167b05640f8eb56cdf',
    'tour_cells': '332249cca5d13a37ee6115e00223bd237b60897c58fed9ef063d27aec481b1d3',
    'bdeck_stairs_up': 'bd0cf913494ad0eb5b28fc39d1f8cb54f12a2fd063c5b404d3dc30c1f6143878',
    'bdeck_stairs_wall': '66fa02a84722b59b0554d5f347102cd1abe6aa42bf618a055be4f2e497b00dab',
    'bdeck_stairs_door': '703902a47d1fa95f98987ab1ff08b66ea7a5b85841b60bcfe6fee69914d5294f',
    'bdeck_stairs_bar': '3470159d2a2e6cfce8d986a2abec4e90e797aa883b6a68b9ad611cdef9772f68',
    'bdeck_corr_south': '80ddcbde4a947077e7b9b32ba7a4a1303349ee1fe3eef64e552b32674e28480f',
    'lounge_people': '43e8e4b503da6f2151249b6e66dd4780ee217fb88f83e3cca83e281aad854a55',
}
for name, sha in FACING.items():
    raw = (FACE / f'{name}.webp').read_bytes()
    got = hashlib.sha256(raw).hexdigest()
    if got != sha:
        raise SystemExit(f'{name} sha256 {got} != facing art {sha}')
    images[name] = 'data:image/webp;base64,' + base64.b64encode(raw).decode()
UNIQ = FACE / 'unique'
DOOR_MANIFEST = json.loads((UNIQ / 'doors.json').read_text())['views']
seen_art = {}
for face_id, rects in DOOR_MANIFEST.items():
    raw = (UNIQ / f'{face_id}.webp').read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    if digest in seen_art:
        raise SystemExit(f'{face_id} art duplicates {seen_art[digest]}')
    seen_art[digest] = face_id
    images[face_id] = 'data:image/webp;base64,' + base64.b64encode(raw).decode()
    VIEW_ART[face_id] = face_id
CAST_ROOT = ROOT / 'cast'
CAST_MOODS = ('idle', 'smile', 'nod', 'surprised', 'frown', 'shake', 'sad')
cast_pack = {}
if CAST_ROOT.is_dir():
    for folder in sorted(p for p in CAST_ROOT.iterdir() if p.is_dir()):
        entry = {}
        portrait = folder / 'portrait.webp'
        fullbody = folder / 'fullbody.webp'
        if portrait.is_file():
            entry['portrait'] = 'data:image/webp;base64,' + base64.b64encode(portrait.read_bytes()).decode()
        if fullbody.is_file():
            entry['fullbody'] = 'data:image/webp;base64,' + base64.b64encode(fullbody.read_bytes()).decode()
        clips = {}
        for mood in CAST_MOODS:
            clip = folder / f'{mood}.webm'
            if clip.is_file():
                clips[mood] = 'data:video/webm;base64,' + base64.b64encode(clip.read_bytes()).decode()
        if clips:
            entry['clips'] = clips
        if entry:
            cast_pack[folder.name] = entry
if 'steward' not in cast_pack or 'portrait' not in cast_pack['steward']:
    raise SystemExit('cast is missing the steward portrait')

payload = {
    'images': images,
    'viewArt': VIEW_ART,
    'centerExit': CENTER_EXIT,
}
# Keep the relay string byte-for-byte from the baseline.
relay = b"https://hindenburg-ai.secretlabcoat-0ba.workers.dev"
if relay not in BASE:
    raise SystemExit('baseline lost the AI relay URL')

style = r"""
<style id="sharehtml-raster-art">
.scene .scene-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none}
.scene .paint.has-art>:not(.scene-art){opacity:0}
.scene .paint.has-art>:not(.scene-art)[data-move],
.scene .paint.has-art>:not(.scene-art)[data-object],
.scene .paint.has-art>:not(.scene-art)[data-wash],
.scene .paint.has-art>:not(.scene-art)[data-act],
.scene .paint.has-art>:not(.scene-art)[data-x11],
.scene .paint.has-art>.photo-exit{opacity:1;background:transparent;pointer-events:auto;z-index:6;cursor:pointer}
.scene .paint.has-art [data-move]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;color:transparent}
.scene .paint.has-art [data-move]:before,.scene .paint.has-art [data-move]:after{content:none!important}
.photo-exit span{position:absolute;left:50%;bottom:0;transform:translateX(-50%);background:#23190ee8;color:#f3e2c0;font:12px Georgia,serif;padding:3px 6px;white-space:nowrap;opacity:0;pointer-events:none}
.photo-exit:hover span,.photo-exit:focus span{opacity:1}
.scene .paint.has-art [data-person]{opacity:1!important;z-index:7;pointer-events:auto}
.scene .paint.has-art [data-person].in-photo{background:transparent}
.scene .paint.has-art [data-person].in-photo:before,
.scene .paint.has-art [data-person].in-photo:after{content:none!important;display:none!important}
.scene .paint.has-art [data-person].in-photo>.exit-label{bottom:auto;top:-2px}
.scene .paint.has-art [data-person].in-photo:hover,
.scene .paint.has-art [data-person].in-photo:focus-visible{outline:1px solid #f5d89599}
.scene [data-person]:hover>.exit-label,
.scene [data-person]:focus>.exit-label,
.scene [data-person]:focus-visible>.exit-label{opacity:1}
.scene .paint.has-art .wash-curtain{left:34%;width:30%;top:14%;bottom:22%;background:transparent!important;border:0!important}
.scene .paint.has-art .wash-curtain:before,.scene .paint.has-art .wash-curtain:after{content:none!important}
.wash-toilet{position:absolute;left:66%;width:16%;top:50%;height:26%;background:transparent;border:0;padding:0;cursor:pointer;z-index:6}
.scene .paint.has-art .wash-mirror{left:38%;width:24%;top:14%;height:28%}
.scene .paint.has-art .wash-door{left:40%;width:20%;top:16%;height:62%}
.scene .paint.has-art .doorway{left:36%;width:28%;top:16%;height:64%}
.photo-exit{position:absolute;left:42%;top:28%;width:16%;height:36%;background:transparent;border:0;padding:0;cursor:pointer}
.photo-exit:not([data-move]):focus{outline:2px solid #f5d895}
</style>
""".strip()

script = """
<script id="sharehtml-raster-art">
(function(){
const PACK=%s;
function ensureWashroom(){
  nodes.washroom_wall=nodes.washroom_wall||{name:'B-Deck Washroom',facing:'Towel Rail',left:'washroom_door',right:'washroom_stall',forward:null,style:'washwall'};
  const wall=nodes.washroom_wall;
  wall.name='B-Deck Washroom';
  wall.facing='Towel Rail';
  wall.left='washroom_door';
  wall.right='washroom_stall';
  wall.forward=null;
  wall.style='washwall';
  nodes.washroom_stall.left='washroom_wall';
  nodes.washroom_stall.right='washroom_basins';
  nodes.washroom_stall.forward=null;
  nodes.washroom_basins.left='washroom_stall';
  nodes.washroom_basins.right='washroom_door';
  nodes.washroom_basins.forward=null;
  nodes.washroom_door.left='washroom_basins';
  nodes.washroom_door.right='washroom_wall';
  nodes.washroom_door.forward='bdeck_washroom';
}
ensureWashroom();
const oldDraw=draw;
draw=function(){
  ensureWashroom();
  const result=oldDraw.apply(this, arguments);
  const title=document.querySelector('#titleoverlay');
  const paint=document.querySelector('#scene .paint');
  const artId=PACK.viewArt[view];
  if(!paint||!artId||!title||!title.hidden) return result;
  const img=document.createElement('img');
  img.className='scene-art';
  img.alt='';
  img.decoding='sync';
  const mark=()=>{if(img.isConnected)paint.classList.add('has-art')};
  img.onload=mark;
  img.onerror=()=>{img.remove();paint.classList.remove('has-art')};
  img.src=PACK.images[artId];
  paint.insertBefore(img, paint.firstChild);
  mark();
  queueMicrotask(mark);
  if(typeof img.decode==='function') img.decode().then(mark).catch(()=>{});
  const n=nodes[view];
  if(n&&n.forward&&PACK.centerExit.indexOf(view)>=0&&!paint.querySelector('[data-move]')){
    const b=document.createElement('button');
    b.type='button';
    b.className='photo-exit';
    b.dataset.move=n.forward;
    b.setAttribute('aria-label', n.facing);
    b.onclick=()=>travel(b.dataset.move);
    paint.append(b);
  }
  return result;
};
window.HINDENBURG_ART=PACK;
})();
</script>
""" % json.dumps(payload, separators=(',', ':'))

deck_css = r"""
<style id="deck-hud">
#deckhud{position:fixed;z-index:25;left:8px;top:96px;width:152px;box-sizing:border-box;background:#d6e6f5ee;color:#1c2430;border:2px solid #243044;padding:4px}
#deckhud.is-collapsed{width:48px}
#deckhud.is-collapsed #deckhud-open{display:none}
#deckhud-collapse{min-height:36px;width:100%;background:#243044;color:#f4efe6;border:0;font:12px Georgia,serif;margin-bottom:4px}
.deckhud-mini{display:block;width:100%;padding:0;border:0;background:transparent;color:#1c2430;cursor:pointer;text-align:left}
#deckhud-where{display:block;font:11px Georgia,serif;line-height:1.2;margin:0 0 2px}
.deckhud-mini svg{width:100%;height:auto;display:block;pointer-events:none}
#deckpop[hidden]{display:none!important}
#deckpop{position:fixed;inset:0;z-index:50;background:#0c0a0880;display:flex;align-items:center;justify-content:center;padding:16px}
.deckpop-card{background:#d6e6f5;color:#1c2430;border:3px solid #243044;width:min(920px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:12px;box-sizing:border-box}
#deckpop-close{min-height:44px;min-width:44px;background:#243044;color:#f4efe6;border:0;font:14px Georgia,serif;margin-bottom:8px}
#deckhud-deck{min-height:44px;font:16px Georgia,serif;margin-left:6px}
#deckhud-facing{font:14px Georgia,serif;margin:8px 0}
#deckhud-full svg{width:auto;height:min(70vh,640px);max-width:100%;display:block;margin:0 auto}
.exit-left{left:4%;width:28%}
.exit-right{left:68%;width:28%}
.exit-stairs-up{left:28%;width:44%;top:10%;height:78%}
.exit-stairs-door{left:36%;width:28%;top:14%;height:72%}
.exit-hall{left:42%;top:78%;width:16%;height:14%}
.door-crew{left:20%;width:18%;top:16%;height:66%}
.door-cabin{left:62%;width:18%;top:16%;height:66%}
.exit-hot{cursor:pointer}
.exit-label{position:absolute;left:50%;bottom:0;transform:translateX(-50%);background:#23190ee8;color:#f3e2c0;font:12px Georgia,serif;padding:3px 6px;white-space:nowrap;opacity:0;pointer-events:none;z-index:8}
.exit-hot:hover>.exit-label,.exit-hot:focus>.exit-label{opacity:1}
.exit-gated{left:4%;top:62%;width:28%;height:18%}
.exit-climb{left:36%;top:4%;width:28%;height:18%}
.exit-sink{left:8%;top:42%;width:22%;height:22%}
@media(max-width:700px){#deckhud{width:112px;top:84px}#deckhud.is-collapsed{width:44px}#deckhud-full svg{height:min(62vh,520px)}}
html,body{height:100%;overflow:hidden!important}
.shell{height:100dvh!important;max-height:100dvh!important;min-height:0!important;overflow:hidden!important;display:flex!important;flex-direction:column!important;box-sizing:border-box;padding:4px!important;padding-bottom:calc(4px + env(safe-area-inset-bottom))!important;gap:3px!important}
.top{flex:0 0 auto}
.scene{flex:1 1 auto!important;min-height:0!important;height:auto!important}
.navdock{display:none!important}
.bottom{flex:0 0 auto;margin:0!important;display:grid!important;grid-template-columns:72px minmax(0,1fr)!important;gap:4px!important;align-items:stretch}
.arrowcol{display:flex;flex-direction:column;justify-content:center;gap:4px;padding:4px}
.arrowcol button{min-height:36px;font-size:20px;padding:2px 4px}
.viewlabel{font:12px Georgia,serif;color:#d9bd8d;margin:0}
#exitline{font:12px Georgia,serif;color:#f6e7c8;margin:0 0 4px;min-height:1.2em}
.exit-shown>.exit-label{opacity:1;white-space:normal;text-align:center;line-height:1.15;max-width:9.2em}
.scene [data-move]>.exit-label,
.scene [data-gated]>.exit-label,
.scene .doorway>.exit-label{display:none!important}
.scene .doorway{background:transparent!important;border:0!important;color:transparent;cursor:pointer}
.scene .doorway:before,.scene .doorway:after{content:none!important}
.scene .paint:not(.has-art) .doorway{left:41%;width:18%;height:38%;top:auto;bottom:8%}
.scene [data-move],.scene [data-gated]{cursor:pointer;background:transparent;border:0;box-shadow:none;outline:none}
.scene [data-move]:hover,.scene [data-move]:focus,.scene [data-move]:focus-visible,.scene [data-move]:active,
.scene [data-gated]:hover,.scene [data-gated]:focus,.scene [data-gated]:focus-visible,.scene [data-gated]:active,
.scene .doorway:hover,.scene .doorway:focus,.scene .doorway:focus-visible{
  outline:none!important;box-shadow:none!important;filter:none!important;animation:none!important
}
.scene .paint.has-art .r11-berth,
.scene .paint.has-art .r11-basin,
.scene .paint.has-art .r11-desk,
.scene .paint.has-art .r11-wardrobe,
.scene .paint.has-art .r11-bell,
.scene .paint.has-art .r11-shoes,
.scene .paint.has-art .r11-sheet,
.scene .paint.has-art .r11-card,
.scene .paint.has-art .r11-door,
.scene .paint.has-art [data-x11]{background:transparent!important;border:0!important;box-shadow:none!important;color:transparent!important;outline:none!important}
.scene .paint.has-art .r11-door:before,
.scene .paint.has-art .r11-door:after,
.scene .paint.has-art [data-x11]:before,
.scene .paint.has-art [data-x11]:after{content:none!important}
.exit-hot{transition:outline-color .12s,filter .12s}
.exit-hot:not([data-move]):not([data-gated]):hover,
.exit-hot:not([data-move]):not([data-gated]):focus-visible{outline:2px solid #f5d895;outline-offset:1px}
.exit-hot:not([data-move]):not([data-gated]):active{filter:brightness(1.35)}
.scene.travel{opacity:.4;transition:opacity .2s,filter .2s}
#guidebar{position:absolute;left:8px;right:8px;bottom:8px;z-index:9;background:#23190ef2;color:#f6e7c8;border:1px solid #d4b483;padding:8px;font:14px Georgia,serif;display:flex;gap:8px;align-items:center}
#guidebar[hidden]{display:none!important}
#guidebar p{margin:0;flex:1}
#guideskip{min-height:36px;background:#243044;color:#f4efe6;border:0;font:14px Georgia,serif}
.guide-pulse{animation:guidepulse 1.1s ease-in-out infinite}
@keyframes guidepulse{50%{outline:3px solid #f5d895;outline-offset:2px}}
#examinepop{position:fixed;inset:0;z-index:60;background:#0c0a0880;display:flex;align-items:center;justify-content:center;padding:16px}
#examinepop[hidden]{display:none!important}
.examine-card{background:#241910;color:#f6e7c8;border:3px solid #d4b483;width:min(360px,calc(100vw - 32px));padding:12px;font:15px Georgia,serif}
.examine-card strong{display:block;font-size:18px;margin:6px 0}
.examine-card .exam-icon{font-size:40px}
.examine-actions{display:flex;gap:8px;margin-top:10px}
.examine-actions button,#examineclose{min-height:40px;background:#243044;color:#f4efe6;border:0;font:14px Georgia,serif;padding:6px 10px}
#log{scroll-behavior:auto}
.placard{left:auto!important;right:12px;top:10px;max-width:42%;z-index:7}
.dialogue{height:auto!important;max-height:22dvh;min-height:56px}
.inventory{grid-column:1/-1;max-height:64px;overflow:hidden}
.inv{grid-template-columns:repeat(6,minmax(0,1fr))!important}
.item{height:36px!important}
.actbtn{display:none!important}
#scene .cast-figure{width:15%;height:42%;bottom:1%;top:auto;background:transparent!important;filter:drop-shadow(0 10px 6px #120d0acc) sepia(0.18) saturate(0.9) brightness(0.94);z-index:7}
#scene .cast-figure.grade-warm{filter:drop-shadow(0 10px 6px #120d0acc) sepia(0.18) saturate(0.9) brightness(0.94)}
#scene .cast-figure.grade-sunset{filter:drop-shadow(0 10px 6px #120d0acc) sepia(0.32) saturate(1.05) brightness(0.96) hue-rotate(8deg)}
#scene .cast-figure.grade-keel{filter:drop-shadow(0 10px 6px #1a1408cc) sepia(0.22) saturate(0.8) brightness(0.88) hue-rotate(12deg)}
#scene .cast-figure.grade-cool{filter:drop-shadow(0 10px 6px #0d1218aa) sepia(0.06) saturate(0.85) brightness(0.96) hue-rotate(-10deg)}
#scene .cast-figure.child{width:11%;height:32%}
#scene .cast-figure:before,#scene .cast-figure:after{content:none!important;display:none!important}
#scene .cast-figure>span:not(.cast-silhouette):not(.exit-label):not(.cast-shadow){display:none}
.cast-shadow{position:absolute;left:18%;right:18%;bottom:-1%;height:10%;background:radial-gradient(ellipse at center,#120d0acc 0%,#120d0a00 70%);pointer-events:none;z-index:0}
.cast-silhouette{position:absolute;left:0;right:0;bottom:0;height:100%;pointer-events:none}
.cast-head{position:absolute;left:28%;width:44%;top:0;height:18%;border-radius:50%;background:#f0d2b4;box-shadow:0 0 0 2px #2a2118}
.cast-coat{position:absolute;left:8%;right:8%;top:16%;bottom:0;background:linear-gradient(#5a4638,#241910);clip-path:polygon(20% 0,80% 0,100% 100%,0 100%);box-shadow:inset 0 -8px 0 #c4a36a}
#scene .cast-figure>.cast-shadow{position:absolute!important;left:6%!important;right:6%!important;bottom:-2.5%!important;top:auto!important;height:6%!important;width:auto!important;padding:0!important;margin:0!important;transform:none!important;border:0!important;opacity:1!important;background:radial-gradient(ellipse at center,#120d0a99 0%,#120d0a55 45%,#120d0a00 72%)!important;box-shadow:none!important}
.cast-body{position:absolute;left:0;right:0;bottom:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;z-index:1}
#cast-stage{position:absolute;inset:0;z-index:8;background:#140f0c;display:flex;align-items:center;justify-content:center}
#cast-stage[hidden]{display:none!important}
#cast-stage img,#cast-stage video{width:min(100%,640px);height:100%;object-fit:cover;object-position:center 18%;position:relative;z-index:1}
#cast-stage img.cast-backdrop{position:absolute;inset:0;width:100%;height:100%;z-index:0;filter:blur(22px) brightness(.45);transform:scale(1.15)}
#cast-close{position:absolute;top:8px;right:8px;z-index:3;min-height:44px;min-width:44px;padding:6px 14px;background:#23190ef0;color:#f6e7c8;border:1px solid #d4b483;font:15px Georgia,serif;cursor:pointer}
.photo-exit[data-act="tourend"]{left:34%;width:32%;top:auto;bottom:4%;height:11%}
.photo-exit[data-act="tourend"] .exit-label{opacity:1;bottom:50%;transform:translate(-50%,50%)}
#exitstrip{display:none;flex:0 0 auto;gap:6px;flex-wrap:wrap;padding:0}
#exitstrip button{flex:1 1 120px;min-height:44px;background:linear-gradient(#554331,#271c16);border:1px solid #b69563;color:#f5e4c6;border-radius:5px;padding:6px 10px;font:15px Georgia,serif}
#exitstrip button.is-lock{flex:0 1 auto;opacity:.85}
#exitstrip[data-need]:not([hidden]){display:flex}
#exitline{padding-bottom:3px;border-bottom:1px solid #8c690f66;margin-bottom:3px}
#log{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 12px);mask-image:linear-gradient(to bottom,transparent 0,#000 12px)}
#confirmpop{position:fixed;inset:0;z-index:150;background:#0c0a08cc;display:flex;align-items:center;justify-content:center;padding:16px}
#confirmpop[hidden]{display:none!important}
#confirmpop .confirm-card{background:#241910;color:#f6e7c8;border:3px solid #d4b483;width:min(380px,calc(100vw - 32px));padding:16px;font:16px Georgia,serif}
#confirmpop .confirm-card p{margin:0 0 14px}
#confirmpop .confirm-actions{display:flex;gap:10px;flex-wrap:wrap}
#confirmpop button{flex:1 1 140px;min-height:44px;background:#243044;color:#f4efe6;border:0;font:15px Georgia,serif;padding:8px 12px}
#confirmpop button.danger{background:#6b2a1e}
@media(max-width:700px){
  #exitstrip:not([hidden]){display:flex}
  #settingsBtn,#soundbtn{min-height:44px;min-width:44px}
  #deckhud{width:auto;top:84px}
  #deckhud.is-collapsed{width:auto}
  #deckhud-collapse{min-height:44px;min-width:56px;margin:0;padding:0 10px}
  #deckpop{z-index:50}
  #guideskip,.examine-actions button,#examineclose,#deckpop-close,#deckhud-deck{min-height:44px}
  .item,#closeNotebook,#closeInventory{min-height:44px}
  #navleft,#navforward,#navright,#navback,#say,#form button,#form .entry button{min-height:44px;min-width:44px}
  #examineuse,#examineshow,#examineclose,.examine-actions button{min-width:56px;min-height:44px}
  .wash-toilet{min-width:44px}
}
@media(min-width:750px){
  .bottom{grid-template-columns:88px minmax(0,1fr) 210px!important}
  .inventory{grid-column:auto;max-height:none;overflow:visible}
  .item{height:49px!important}
  .dialogue{max-height:140px}
  .scene{min-height:240px!important}
}
</style>
"""
BGM_PATH = ROOT / 'audio' / 'bgm.mp3'
BGM1_PATH = ROOT / 'audio' / 'bgm1.mp3'
if not BGM_PATH.is_file():
    raise SystemExit('missing deploy/audio/bgm.mp3')
if not BGM1_PATH.is_file():
    raise SystemExit('missing deploy/audio/bgm1.mp3')
bgm_bytes = BGM_PATH.read_bytes()
bgm1_bytes = BGM1_PATH.read_bytes()
bgm_uri = 'data:audio/mpeg;base64,' + base64.b64encode(bgm_bytes).decode()
bgm1_uri = 'data:audio/mpeg;base64,' + base64.b64encode(bgm1_bytes).decode()

TITLE_DIR = ROOT / 'video'
TITLE_WEBM = TITLE_DIR / 'title-construction.webm'
TITLE_MP4 = TITLE_DIR / 'title-construction.mp4'
TITLE_POSTER = TITLE_DIR / 'title-construction-poster.jpg'
for path, label in ((TITLE_WEBM, 'title-construction.webm'), (TITLE_MP4, 'title-construction.mp4'), (TITLE_POSTER, 'title-construction-poster.jpg')):
    if not path.is_file():
        raise SystemExit(f'missing deploy/video/{label}')
def data_uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()
title_webm_bytes = TITLE_WEBM.read_bytes()
title_mp4_bytes = TITLE_MP4.read_bytes()
title_poster_bytes = TITLE_POSTER.read_bytes()
title_webm_uri = data_uri(TITLE_WEBM, 'video/webm')
title_mp4_uri = data_uri(TITLE_MP4, 'video/mp4')
title_poster_uri = data_uri(TITLE_POSTER, 'image/jpeg')

plan = json.loads((ROOT / 'deck-plans' / 'plans.json').read_text())
deck_js = (ROOT / 'deck-map.js').read_text()
intro_js = (ROOT / 'intro.js').read_text()
title_js = (ROOT / 'title-bg.js').read_text()
deck_script = (
    '<script id="deck-hud">\n'
    'const DECK_PLAN=' + json.dumps(plan, separators=(',', ':')) + ';\n'
    'const CAST_PACK=' + json.dumps(cast_pack, separators=(',', ':')) + ';\n'
    'const HINDENBURG_DOORS=' + json.dumps(DOOR_MANIFEST, separators=(',', ':')) + ';\n'
    'const HINDENBURG_BGM1=' + json.dumps(bgm1_uri) + ';\n'
    'const HINDENBURG_BGM=' + json.dumps(bgm_uri) + ';\n'
    'const HINDENBURG_TITLE_WEBM=' + json.dumps(title_webm_uri) + ';\n'
    'const HINDENBURG_TITLE_MP4=' + json.dumps(title_mp4_uri) + ';\n'
    'const HINDENBURG_TITLE_POSTER=' + json.dumps(title_poster_uri) + ';\n'
    + deck_js + '\n' + intro_js + '\n' + title_js +
    '\nhindenburgMountDeckHud(DECK_PLAN);\n</script>'
)
html = BASE.decode('utf-8')
if '</body>' not in html:
    raise SystemExit('baseline has no body close')
html = html.replace('</body>', style + '\n' + script + '\n' + deck_css + '\n' + deck_script + '\n</body>', 1)
TITLE_BOOT_HEAD = (
    '<style id="title-boot-style">'
    'html.title-booting #titleoverlay .titlecard{visibility:hidden}'
    '#title-boot{position:fixed;inset:0;z-index:200;background:radial-gradient(ellipse at 50% 25%,#5b5146,#15110f 73%);'
    'display:flex;align-items:center;justify-content:center;padding:20px}'
    '#title-boot[hidden]{display:none!important}'
    '#title-boot .title-boot-card{box-sizing:border-box;width:min(400px,100%);border:6px ridge #b28a53;'
    'background:linear-gradient(#30261f,#130f0d);padding:28px 32px 26px;text-align:center;box-shadow:0 15px 50px #000}'
    '#title-boot .title-boot-kicker{letter-spacing:4px;color:#c4ab80;font-size:11px}'
    '#title-boot h1{font:clamp(24px,7vw,36px) Georgia,serif;letter-spacing:4px;text-indent:4px;white-space:nowrap;color:#e7cf9f;margin:10px 0 16px}'
    '#title-boot p{color:#cbb792;margin:0 0 16px;font:16px Georgia,serif}'
    '#title-boot .title-boot-bar{height:6px;border:1px solid #a7834f;background:#1a1410;overflow:hidden}'
    '#title-boot .title-boot-fill{display:block;height:100%;width:35%;'
    'background:linear-gradient(90deg,#8a6840,#e7cf9f,#8a6840);background-size:200% 100%;'
    'animation:title-boot-slide 1.2s linear infinite}'
    '@keyframes title-boot-slide{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}'
    '</style>'
    '<script>document.documentElement.classList.add("title-booting");'
    'setTimeout(function(){document.documentElement.classList.remove("title-booting");'
    'var b=document.getElementById("title-boot");if(b){b.hidden=true;b.setAttribute("aria-busy","false");}},10000);'
    '</script>'
)
TITLE_BOOT_MARKUP = (
    '<div id="title-boot" role="status" aria-live="polite" aria-busy="true">'
    '<div class="title-boot-card">'
    '<div class="title-boot-kicker">AN ADVENTURE OUT OF TIME</div>'
    '<h1>HINDENBURG</h1>'
    '<p id="title-boot-label">Loading…</p>'
    '<div class="title-boot-bar" aria-hidden="true"><span class="title-boot-fill"></span></div>'
    '</div></div>'
)
if '</head>' not in html or '<body>' not in html:
    raise SystemExit('baseline is missing head or body')
if 'id="title-boot"' not in html:
    html = html.replace('</head>', TITLE_BOOT_HEAD + '</head>', 1)
    html = html.replace('<body>', '<body>' + TITLE_BOOT_MARKUP, 1)
if html.count(relay.decode()) < 1:
    raise SystemExit('relay URL dropped')
for name in OLD_BATHROOM:
    old_b64 = base64.b64encode((ART / f'{name}.webp').read_bytes()).decode()
    if old_b64 in html:
        raise SystemExit(f'old ShareHTML {name} photograph is still embedded')
data = html.encode()
OUT.write_bytes(data)
digest = hashlib.sha256(data).hexdigest()
module = (
    "// ES module package for the EXISTING Worker named hindenburg.\n"
    "// Returns deploy/hindenburg-worker.html for every path.\n"
    "// Do not deploy this file to hindenburg-ai. Do not create a new Worker.\n"
    f"// SHA-256 of the HTML body: {digest}\n"
    "const HTML = " + json.dumps(html) + ";\n"
    "export default {\n"
    "  async fetch() {\n"
    "    return new Response(HTML, {\n"
    "      headers: {\n"
    "        'content-type': 'text/html;charset=utf-8',\n"
    "        'cache-control': 'no-cache'\n"
    "      }\n"
    "    });\n"
    "  }\n"
    "};\n"
)
MODULE.write_text(module)
print(OUT.name, len(data), digest)
print('bgm1', len(bgm1_bytes), hashlib.sha256(bgm1_bytes).hexdigest())
print('bgm', len(bgm_bytes), hashlib.sha256(bgm_bytes).hexdigest())
print('title-webm', len(title_webm_bytes), hashlib.sha256(title_webm_bytes).hexdigest())
print('title-mp4', len(title_mp4_bytes), hashlib.sha256(title_mp4_bytes).hexdigest())
print('title-poster', len(title_poster_bytes), hashlib.sha256(title_poster_bytes).hexdigest())
print('cast', ', '.join(name + ':' + '/'.join(sorted((cast_pack[name].get('clips') or {})) or ['still']) for name in cast_pack))
print('photos', len(images), 'views', len(VIEW_ART), 'unmapped', ','.join(UNMAPPED_READY))
