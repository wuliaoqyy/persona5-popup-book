/* ui.js — overlay, routing, audio */
window.P5 = window.P5 || {};
(function (P) {
  const $ = function (s) { return document.querySelector(s); };

  /* ---------- audio ---------- */
  /* 所有音效/循环由 js/sfx.js 程序化合成，这里只负责 UI 开关与触发点 */
  const A = P.audio;

  /* ---------- chapter UI ---------- */
  const elNum = $('#chNum'), elTitle = $('#chTitle'), elRegion = $('#chRegion'),
    elHint = $('#chHint'), elLine = $('#jLine'), elCount = $('#pCount');

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* 写 hash 路由：file:// 与 srcdoc(origin null) 下 pushState 会抛 SecurityError，
     这里降级为 replaceState / 纯内存路由，保证不打断章节切换 */
  function setHash(key) {
    if (location.hash === key) return;
    try {
      history.pushState(null, '', key);
    } catch (e1) {
      try {
        history.replaceState(null, '', key);
      } catch (e2) {
        /* 无法写历史：hash 路由失效，但翻页/切章照常 */
      }
    }
  }

  P.onChapter = function (i) {
    const ch = P.chapters[i];
    elNum.textContent = 'CHAPTER ' + ch.num + ' / 05';
    elTitle.textContent = ch.title;
    elRegion.textContent = ch.region;
    elHint.textContent = ch.hint;
    elLine.textContent = ch.line;
    elCount.textContent = ch.num + ' / 05';
    document.querySelectorAll('.dotp').forEach(function (d, k) {
      d.classList.toggle('active', k === i);
    });
    if (location.hash !== ch.key) setHash(ch.key);
    P.sound('chime');
    fillCard(i);
  };

  /* ---------- read card ---------- */
  const card = $('#card');
  function fillCard(i) {
    const ch = P.chapters[i];
    $('#cardNum').textContent = 'PLATE ' + ch.num;
    $('#cardTitle').textContent = ch.title;
    $('#cardStory').textContent = ch.story;
    $('#cardNote').textContent = ch.note;
    $('#cardBtn').textContent = ch.propLabel;
  }
  $('#btnRead').addEventListener('click', function () {
    document.body.classList.add('reading');
    fillCard(P.W.idx);
    card.classList.add('open');
    P.sound('pages');
  });
  $('#cardClose').addEventListener('click', function () {
    card.classList.remove('open');
    document.body.classList.remove('reading');
    P.sound('cancel');
  });
  $('#cardBtn').addEventListener('click', function () {
    P.triggerProp();
    P.sound('select');
  });

  /* ---------- dots ---------- */
  const dotsBox = $('#dots');
  P.chapters.forEach(function (ch, i) {
    const b = document.createElement('button');
    b.className = 'dotp' + (i === 0 ? ' active' : '');
    b.title = ch.title;
    b.addEventListener('click', function (e) { e.stopPropagation(); P.W.goTo(i); P.sound('select'); });
    dotsBox.appendChild(b);
  });
  // scrub
  dotsBox.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    const r = dotsBox.getBoundingClientRect();
    const move = function (ev) {
      const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      const i = Math.round(f * (P.chapters.length - 1));
      if (i !== P.W.idx) P.W.goTo(i);
    };
    move(e);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', function () {
      window.removeEventListener('pointermove', move);
    }, { once: true });
  });

  /* ---------- buttons ---------- */
  $('#btnNext').addEventListener('click', function () { P.W.goTo(Math.min(4, P.W.idx + 1)); });
  $('#btnPrev').addEventListener('click', function () { P.W.goTo(Math.max(0, P.W.idx - 1)); });

  $('#btnReset').addEventListener('click', function () {
    P.resetView && P.resetView();
    P.sound('whoosh');
  });

  const btnSfx = $('#btnSfx'), btnBgm = $('#btnBgm');
  if (btnSfx) btnSfx.addEventListener('click', function () {
    const v = !A.sfxOn;
    if (!v) P.sound('cancel');
    A.setSfx(v);
    this.classList.toggle('on', v);
    $('#sfxLabel').textContent = v ? '音效开' : '音效';
  });
  if (btnBgm) btnBgm.addEventListener('click', function () {
    const v = !A.bgmOn;
    A.setBgm(v);
    this.classList.toggle('on', v);
    $('#bgmLabel').textContent = v ? '音乐开' : '音乐';
  });

  /* ---------- keyboard ---------- */
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); P.W.goTo(Math.min(4, P.W.idx + 1)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); P.W.goTo(Math.max(0, P.W.idx - 1)); }
    if (e.key === 'Escape') { $('#mapview').classList.remove('open'); card.classList.remove('open'); }
  });

  /* ---------- map ---------- */
  const MAP = [[168, 336], [318, 176], [452, 262], [578, 152], [632, 392]];
  function buildMap() {
    const svg = $('#mapSvg');
    const NS = 'http://www.w3.org/2000/svg';
    let html = '';
    html += '<defs><filter id="soft"><feGaussianBlur stdDeviation="1.4"/></filter></defs>';
    html += '<path d="M120,300 C104,190 190,120 300,116 C392,112 420,150 500,146 '
      + 'C596,142 620,96 690,140 C742,174 736,250 700,300 C660,356 690,420 620,438 '
      + 'C548,456 480,404 400,436 C320,468 210,452 170,404 C132,358 132,364 120,300 Z" '
      + 'fill="#2f5347" stroke="#fbf3d0" stroke-opacity=".35" stroke-width="2"/>';
    html += '<path d="M120,300 C104,190 190,120 300,116 C392,112 420,150 500,146 '
      + 'C596,142 620,96 690,140 C742,174 736,250 700,300 C660,356 690,420 620,438 '
      + 'C548,456 480,404 400,436 C320,468 210,452 170,404 C132,358 132,364 120,300 Z" '
      + 'fill="none" stroke="#94a678" stroke-opacity=".22" stroke-width="26"/>';
    // contour lines
    for (let i = 0; i < 4; i++) {
      html += '<path d="M' + (150 + i * 12) + ',' + (320 - i * 20) + ' C'
        + (200 + i * 10) + ',' + (200 - i * 15) + ' ' + (400 + i * 8) + ',' + (170 + i * 8)
        + ' ' + (620 - i * 14) + ',' + (250 + i * 14) + '" fill="none" stroke="#fbf3d0" '
        + 'stroke-opacity=".10" stroke-width="1.4"/>';
    }
    // dashed route
    html += '<path d="M168,336 C240,300 268,220 318,176 C372,206 404,250 452,262 '
      + 'C504,276 540,190 578,152 C610,192 626,300 632,392" fill="none" stroke="#e0b03c" '
      + 'stroke-width="2.4" stroke-dasharray="7 9" stroke-linecap="round" opacity=".85"/>';
    // river
    html += '<path d="M232,404 C300,360 330,300 452,262 C520,240 560,300 632,392" '
      + 'fill="none" stroke="#6f8f96" stroke-width="7" opacity=".55" stroke-linecap="round"/>';

    P.chapters.forEach(function (ch, i) {
      const p = MAP[i];
      html += '<g class="pin" data-i="' + i + '" transform="translate(' + p[0] + ',' + p[1] + ')">'
        + '<circle r="19" fill="#15110f" opacity=".35" cx="0" cy="3"/>'
        + '<circle r="20" fill="#fbf3d0"/>'
        + '<circle r="20" fill="none" stroke="#c8102e" stroke-width="2.4"/>'
        + '<text y="6.5" text-anchor="middle" font-family="Georgia,serif" font-size="17" '
        + 'font-weight="700" fill="#c8102e">' + (i + 1) + '</text>'
        + '<text y="50" text-anchor="middle" font-family="Georgia,serif" font-size="15" '
        + 'font-weight="700" letter-spacing="1.2" fill="#fbf3d0" stroke="#0d1614" stroke-width="3" '
        + 'paint-order="stroke" stroke-linejoin="round">' + ch.title + '</text>'
        + '</g>';
    });
    svg.innerHTML = html;
    svg.querySelectorAll('.pin').forEach(function (g) {
      g.addEventListener('click', function () {
        const i = +g.dataset.i;
        $('#mapview').classList.remove('open');
        P.sound('select');
        P.W.goTo(i);
      });
    });
  }
  buildMap();

  $('#btnMap').addEventListener('click', function () {
    $('#mapview').classList.add('open');
    P.sound('whoosh');
  });
  $('#mapClose').addEventListener('click', function () {
    $('#mapview').classList.remove('open');
    P.sound('cancel');
  });
  $('#mapview').addEventListener('click', function (e) {
    if (e.target === this) { this.classList.remove('open'); P.sound('cancel'); }
  });

  /* ---------- hash routing ---------- */
  function fromHash() {
    const h = location.hash;
    const i = P.chapters.findIndex(function (c) { return c.key === h; });
    return i;
  }
  window.addEventListener('hashchange', function () {
    const i = fromHash();
    if (i >= 0 && i !== P.W.idx) P.W.goTo(i);
  });
  P.bootHash = function () {
    const i = fromHash();
    if (i > 0) P.W.goTo(i);
  };

  /* ---------- hotspot pins ---------- */
  const hintLayer = $('#hotspots');
  const hintMap = {};
  P.drawHints = function (pts) {
    if (!hintLayer) return;
    const alive = {};
    pts.forEach(function (p, i) {
      const key = p.name + '#' + i;
      alive[key] = 1;
      let el = hintMap[key];
      if (!el) {
        el = document.createElement('div');
        el.className = 'hotspot' + (p.drag ? ' drag' : '');
        el.innerHTML = '<i></i>';
        el.style.animationDelay = (i * 0.4) + 's';
        hintLayer.appendChild(el);
        hintMap[key] = el;
      }
      el.classList.toggle('drag', !!p.drag);
      el.classList.toggle('flash', !!p.flash);
      el.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)';
    });
    Object.keys(hintMap).forEach(function (k) {
      if (!alive[k]) { hintMap[k].remove(); delete hintMap[k]; }
    });
  };

  /* ---------- first-run guide ---------- */
  const guide = $('#guide');
  if (guide && goodToShow()) {
    let gone = false;
    const hide = function () {
      if (gone) return;
      gone = true;
      guide.classList.add('hide');
      setTimeout(function () { guide.remove(); }, 900);
    };
    setTimeout(hide, 9000);
    window.addEventListener('pointerdown', function () { setTimeout(hide, 1200); });
    window.addEventListener('wheel', hide, { once: true });
  } else if (guide) {
    guide.remove();
  }
  function goodToShow() {
    return !/[?&]ch=\d/.test(location.search);
  }

  /* ---------- hover blip on every control ---------- */
  const HOVERABLE = '.pill, .dotp, .parrow, .jread, .cbtn, .cclose, .pin, .mapclose';
  let lastHoverEl = null;
  document.addEventListener('pointermove', function (e) {
    const el = e.target && e.target.closest ? e.target.closest(HOVERABLE) : null;
    if (el && el !== lastHoverEl) { lastHoverEl = el; A.hover(); }
    else if (!el) lastHoverEl = null;
  }, { passive: true });
})(window.P5);
