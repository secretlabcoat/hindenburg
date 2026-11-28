/* Blurred public-domain construction footage behind the title card only. */
(function hindenburgInstallTitleBg() {
  if (typeof document === 'undefined') return;

  var WEBM = typeof HINDENBURG_TITLE_WEBM === 'string' ? HINDENBURG_TITLE_WEBM : '';
  var MP4 = typeof HINDENBURG_TITLE_MP4 === 'string' ? HINDENBURG_TITLE_MP4 : '';
  var POSTER = typeof HINDENBURG_TITLE_POSTER === 'string' ? HINDENBURG_TITLE_POSTER : '';
  if (!WEBM && !MP4 && !POSTER) return;

  var STYLE = [
    '#titleoverlay{background:#100c0a}',
    '#titleoverlay .title-bg{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none;background:#0c0a09}',
    '#titleoverlay .title-bg video,#titleoverlay .title-bg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;filter:grayscale(1) brightness(.55) contrast(1.1) blur(7px);transform:scale(1.12);}',
    '#titleoverlay .title-bg-vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(0,0,0,.08) 20%,rgba(0,0,0,.42) 62%,rgba(8,6,5,.82) 100%)}',
    '#titleoverlay .titlecard{position:relative;z-index:1}',
    '#titleoverlay.title-bg-still .title-bg video{display:none!important}',
    '@media (prefers-reduced-motion:reduce){#titleoverlay .title-bg video{display:none!important}}'
  ].join('');

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (err) {
      return false;
    }
  }

  function addSource(video, uri, type) {
    if (!uri) return;
    var source = document.createElement('source');
    source.src = uri;
    source.type = type;
    video.appendChild(source);
  }

  function install() {
    var overlay = document.getElementById('titleoverlay');
    if (!overlay || overlay.querySelector('.title-bg')) return;

    if (!document.getElementById('title-bg-style')) {
      var style = document.createElement('style');
      style.id = 'title-bg-style';
      style.textContent = STYLE;
      document.head.appendChild(style);
    }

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
    if (POSTER) video.poster = POSTER;
    addSource(video, WEBM, 'video/webm');
    addSource(video, MP4, 'video/mp4');

    var still = document.createElement('img');
    still.id = 'title-bg-still';
    still.alt = '';
    if (POSTER) still.src = POSTER;

    var vignette = document.createElement('div');
    vignette.className = 'title-bg-vignette';

    layer.appendChild(still);
    if (WEBM || MP4) layer.appendChild(video);
    layer.appendChild(vignette);
    overlay.insertBefore(layer, overlay.firstChild);

    function pauseAndRemove() {
      overlay.classList.add('title-bg-still');
      if (!video) return;
      try { video.pause(); } catch (err) {}
      try {
        while (video.firstChild) video.removeChild(video.firstChild);
        video.removeAttribute('src');
        video.load();
      } catch (err) {}
    }

    function attachSources() {
      if (!(WEBM || MP4)) return;
      if (video.querySelector('source')) return;
      addSource(video, WEBM, 'video/webm');
      addSource(video, MP4, 'video/mp4');
      try { video.load(); } catch (err) {}
    }

    function playFootage() {
      overlay.classList.remove('title-bg-still');
      attachSources();
      video.muted = true;
      try {
        var play = video.play();
        if (play && typeof play.catch === 'function') play.catch(function () {});
      } catch (err) {}
    }

    function sync() {
      if (overlay.hidden) {
        pauseAndRemove();
        return;
      }
      if (prefersReducedMotion() || !(WEBM || MP4)) {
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
      if (document.hidden) {
        try { video.pause(); } catch (err) {}
      } else {
        sync();
      }
    });
    try {
      if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        var onChange = function () { sync(); };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
      }
    } catch (err) {}

    sync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
