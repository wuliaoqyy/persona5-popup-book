/* main.js — boot + frame loop */
(function (P) {
  const canvas = document.getElementById('c');

  function boot() {
    try {
      P.buildAtlas();
      P.initWorld(canvas);
      const m = /[?&]ch=(\d+)/.exec(location.search);
      if (m) P.jumpTo(+m[1]); else P.bootHash && P.bootHash();
    } catch (err) {
      console.error(err);
      const l = document.getElementById('load');
      if (l) {
        l.innerHTML = '<div class="loadinner"><div class="lt">ERROR</div><div class="lb" style="font-size:14px;max-width:70vw">'
          + (err && err.message ? err.message : err) + '</div></div>';
      }
      return;
    }

    let last = performance.now();
    let acc = 0;
    function loop(t) {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      acc += dt;
      P.tick(dt, acc);
      P.pump && P.pump();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    setTimeout(function () {
      const l = document.getElementById('load');
      if (l) { l.classList.add('done'); setTimeout(function () { l.remove(); }, 900); }
    }, 260);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.P5);
