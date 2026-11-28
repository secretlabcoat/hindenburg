/* Blurred public-domain construction footage behind the title card only.
   A boot overlay covers the title until the video can paint a frame (or a
   short timeout), so the card is not shown over a blank background. */
(function hindenburgInstallTitleBg() {
  if (typeof document === 'undefined') return;

  var WEBM = typeof HINDENBURG_TITLE_WEBM === 'string' ? HINDENBURG_TITLE_WEBM : '';
  var MP4 = typeof HINDENBURG_TITLE_MP4 === 'string' ? HINDENBURG_TITLE_MP4 : '';
  var POSTER = typeof HINDENBURG_TITLE_POSTER === 'string' ? HINDENBURG_TITLE_POSTER : '';
  var BOOT_MS = 8000;
  var blobWebm = '';
  var blobMp4 = '';
  var blobPoster = '';
  var booting = true;
  var revealed = false;

  var STYLE = [
    '#titleoverlay{background:#100c0a}',
    '#titleoverlay .title-bg{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none;background:#0c0a09}',
    '#titleoverlay .title-bg video,#titleoverlay .title-bg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;filter:grayscale(1) brightness(.55) contrast(1.1) blur(7px);transform:scale(1.12);}',
    '#titleoverlay .title-bg-vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(0,0,0,.08) 20%,rgba(0,0,0,.42) 62%,rgba(8,6,5,.82) 100%)}',
    '#titleoverlay .titlecard{position:relative;z-index:1}',
    '#titleoverlay.title-bg-still .title-bg video{display:none!important}',
    '@media (prefers-reduced-motion:reduce){#titleoverlay .title-bg video{display:none!important}}'
  ].join('');

  function inJsdom() {
    try {
      return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
    } catch (err) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (err) {
      return false;
    }
  }

  function dataUriToBlobUrl(uri) {
    if (!uri) return '';
    if (uri.indexOf('data:') !== 0) return uri;
    if (typeof atob !== 'function' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return uri;
    }
    try {
      var comma = uri.indexOf(',');
      if (comma < 0) return uri;
      var meta = uri.slice(0, comma);
      var mime = (meta.split(':')[1] || 'application/octet-stream').split(';')[0] || 'application/octet-stream';
      var b64 = uri.slice(comma + 1);
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([bytes], { type: mime }));
    } catch (err) {
      return uri;
    }
  }

  function addSource(video, uri, type) {
    if (!uri) return;
    var source = document.createElement('source');
    source.src = uri;
    source.type = type;
    video.appendChild(source);
  }

  function setBootLabel(text) {
    var label = document.getElementById('title-boot-label');
    if (label) label.textContent = text;
  }

  function revealTitle() {
    if (revealed) return;
    revealed = true;
    booting = false;
    var boot = document.getElementById('title-boot');
    if (boot) {
      boot.hidden = true;
      boot.setAttribute('aria-busy', 'false');
    }
    try { document.documentElement.classList.remove('title-booting'); } catch (err) {}
  }

  function waitMs(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function waitForFonts(ms) {
    try {
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
        return Promise.race([document.fonts.ready.then(function () {}, function () {}), waitMs(ms)]);
      }
    } catch (err) {}
    return Promise.resolve();
  }

  function waitForImage(uri, ms) {
    if (!uri) return Promise.resolve();
    return new Promise(function (resolve) {
      var done = false;
      function finish() { if (!done) { done = true; resolve(); } }
      var img = new Image();
      img.onload = finish;
      img.onerror = finish;
      img.src = uri;
      if (img.decode) img.decode().then(finish, finish);
      if (img.complete) finish();
      setTimeout(finish, ms);
    });
  }

  function videoHasFrame(video) {
    return !!(video && video.videoWidth > 0 && video.readyState >= 2);
  }

  function waitForVideoReady(video, ms) {
    if (!video) return Promise.resolve();
    if (inJsdom()) return Promise.resolve();
    if (videoHasFrame(video) || video.readyState >= 3) return Promise.resolve();
    return new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        video.removeEventListener('canplaythrough', finish);
        video.removeEventListener('canplay', onMaybe);
        video.removeEventListener('loadeddata', onMaybe);
        video.removeEventListener('playing', onMaybe);
        video.removeEventListener('error', finish);
        resolve();
      }
      function onMaybe() {
        if (videoHasFrame(video) || video.readyState >= 3) finish();
      }
      video.addEventListener('canplaythrough', finish);
      video.addEventListener('canplay', onMaybe);
      video.addEventListener('loadeddata', onMaybe);
      video.addEventListener('playing', onMaybe);
      video.addEventListener('error', finish);
      onMaybe();
      setTimeout(finish, ms);
    });
  }

  function install() {
    var overlay = document.getElementById('titleoverlay');
    if (!overlay || overlay.querySelector('.title-bg')) {
      if (!overlay) revealTitle();
      return;
    }

    if (!document.getElementById('title-bg-style')) {
      var style = document.createElement('style');
      style.id = 'title-bg-style';
      style.textContent = STYLE;
      document.head.appendChild(style);
    }

    var useBlobs = !inJsdom() && !!(WEBM || MP4 || POSTER);
    if (useBlobs) {
      setBootLabel('Loading…');
      blobWebm = dataUriToBlobUrl(WEBM);
      blobMp4 = dataUriToBlobUrl(MP4);
      blobPoster = dataUriToBlobUrl(POSTER) || POSTER;
    } else {
      blobWebm = WEBM;
      blobMp4 = MP4;
      blobPoster = POSTER;
    }
    var srcWebm = blobWebm || WEBM;
    var srcMp4 = blobMp4 || MP4;
    var srcPoster = blobPoster || POSTER;

    var layer = document.createElement('div');
    layer.className = 'title-bg';
    layer.setAttribute('aria-hidden', 'true');

    var video = document.createElement('video');
    video.id = 'title-bg-video';
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('muted', '');
    video.setAttribute('autoplay', '');
    video.setAttribute('loop', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    if (srcPoster) video.poster = srcPoster;

    var still = document.createElement('img');
    still.id = 'title-bg-still';
    still.alt = '';
    if (srcPoster) still.src = srcPoster;

    var vignette = document.createElement('div');
    vignette.className = 'title-bg-vignette';

    layer.appendChild(still);
    if (srcWebm || srcMp4) layer.appendChild(video);
    layer.appendChild(vignette);
    overlay.insertBefore(layer, overlay.firstChild);

    function attachSources() {
      if (!(srcWebm || srcMp4)) return;
      if (video.querySelector('source')) return;
      addSource(video, srcWebm, 'video/webm');
      addSource(video, srcMp4, 'video/mp4');
      try { video.load(); } catch (err) {}
    }

    function pauseAndRemove() {
      overlay.classList.add('title-bg-still');
      if (!video) return;
      try { video.pause(); } catch (err) {}
      try { video.style.display = 'none'; } catch (err) {}
    }

    function playFootage() {
      overlay.classList.remove('title-bg-still');
      attachSources();
      video.style.display = '';
      video.muted = true;
      try {
        var play = video.play();
        if (play && typeof play.catch === 'function') play.catch(function () {});
      } catch (err) {}
    }

    function sync() {
      if (booting) return;
      if (overlay.hidden) {
        pauseAndRemove();
        return;
      }
      if (prefersReducedMotion() || !(srcWebm || srcMp4)) {
        overlay.classList.add('title-bg-still');
        try { video.pause(); } catch (err) {}
        return;
      }
      playFootage();
    }

    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
    }
    document.addEventListener('visibilitychange', function () {
      if (booting) return;
      if (document.hidden) {
        try { video.pause(); } catch (err) {}
      } else {
        sync();
      }
    });
    try {
      if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        var onChange = function () { if (!booting) sync(); };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
      }
    } catch (err) {}

    function finishBoot() {
      booting = false;
      if (overlay.hidden) {
        pauseAndRemove();
        revealTitle();
        return;
      }
      if (prefersReducedMotion() || !(srcWebm || srcMp4)) {
        overlay.classList.add('title-bg-still');
        try { video.pause(); } catch (err) {}
        revealTitle();
        return;
      }
      playFootage();
      revealTitle();
    }

    if (inJsdom() || !(srcWebm || srcMp4 || srcPoster)) {
      finishBoot();
      return;
    }

    attachSources();
    var tasks = [waitForFonts(BOOT_MS), waitForImage(srcPoster, BOOT_MS)];
    if (!prefersReducedMotion() && (srcWebm || srcMp4)) {
      video.muted = true;
      try {
        var play = video.play();
        if (play && typeof play.catch === 'function') play.catch(function () {});
      } catch (err) {}
      tasks.push(waitForVideoReady(video, BOOT_MS));
    }
    Promise.race([
      Promise.all(tasks),
      waitMs(BOOT_MS)
    ]).then(finishBoot, finishBoot);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
