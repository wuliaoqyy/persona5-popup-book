/* world.js — book, page curl, camera, light, interaction */
window.P5 = window.P5 || {};
(function (P) {
  const DEG = Math.PI / 180;
  const PW = 3.0, PH = 4.2;
  const ELEV = 30 * DEG;
  const FOV = 32;
  const LOOK_Y = 0.62;
  const TAU = Math.PI * 2;

  let renderer, scene, camera, book, pageL, pageR, leafG, matFront, matBack;
  let geoF, geoB, dirLight, tableMesh, tableMat;
  const dioramas = [];
  const state = {
    idx: 0, p: 0, dir: 0, turning: false,
    anim: null, queue: [], drag: null, sail: null, hover: null
  };

  P.W = {
    state: state, dioramas: dioramas,
    get idx() { return state.idx; },
    goTo: goTo, next: function () { autoTurn(1); }, prev: function () { autoTurn(-1); }
  };

  function setU(geo, fn) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, fn(uv.getX(i)));
    uv.needsUpdate = true;
  }

  /* ---------------- book ---------------- */
  function makePage(side) {
    const geo = new THREE.PlaneGeometry(PW, PH, 1, 1);
    if (side === 'L') setU(geo, function (u) { return u * 0.5; });
    else setU(geo, function (u) { return 0.5 + u * 0.5; });
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(side === 'L' ? -PW / 2 : PW / 2, 0.001, 0);
    m.receiveShadow = true;
    return m;
  }

  function leafGeometry(mirror) {
    const g = new THREE.PlaneGeometry(PW, PH, 56, 2);
    g.translate(PW / 2, 0, 0);
    setU(g, function (u) { return mirror ? 0.5 - u * 0.5 : 0.5 + u * 0.5; });
    g.userData.base = Float32Array.from(g.attributes.position.array);
    return g;
  }

  function bend(theta) {
    const k = Math.sin(theta);
    [geoF, geoB].forEach(function (g) {
      const pos = g.attributes.position;
      const base = g.userData.base;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const lift = 0.34 * Math.pow(x / PW, 2.2) * k;
        pos.setZ(i, base[i * 3 + 2] + lift);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    });
  }

  function buildBook() {
    book = new THREE.Group();
    scene.add(book);

    // cover (red-brown, slightly larger than the pages)
    const coverMat = P.M('#7d2a22');
    const cover = new THREE.Mesh(new THREE.BoxGeometry(2 * PW + 0.26, 0.14, PH + 0.24), coverMat);
    cover.position.y = -0.09;
    cover.castShadow = true; cover.receiveShadow = true;
    book.add(cover);

    // page block
    const blockMat = P.M('#e6d7b4');
    const block = new THREE.Mesh(new THREE.BoxGeometry(2 * PW + 0.03, 0.07, PH + 0.02), blockMat);
    block.position.y = -0.035;
    block.castShadow = true; block.receiveShadow = true;
    book.add(block);

    // spine shadow strip
    const spineMat = new THREE.MeshBasicMaterial({ color: 0x2a1b14, transparent: true, opacity: 0.42 });
    const spine = new THREE.Mesh(new THREE.PlaneGeometry(0.16, PH + 0.02), spineMat);
    spine.rotation.x = -Math.PI / 2;
    spine.position.set(0, 0.0035, 0);
    book.add(spine);

    pageL = makePage('L');
    pageR = makePage('R');
    book.add(pageL, pageR);

    // ribbon
    const rib = new THREE.Mesh(new THREE.PlaneGeometry(0.055, PH * 1.02), P.M('#c8102e'));
    rib.rotation.x = -Math.PI / 2;
    rib.position.set(0.02, 0.004, -0.1);
    book.add(rib);

    // leaf
    geoF = leafGeometry(false);
    geoB = leafGeometry(true);
    matFront = new THREE.MeshStandardMaterial({ roughness: 0.94, side: THREE.FrontSide });
    matBack = new THREE.MeshStandardMaterial({ roughness: 0.94, side: THREE.BackSide });
    leafG = new THREE.Group();
    leafG.position.y = 0.004;
    leafG.visible = false;
    const f = new THREE.Mesh(geoF, matFront);
    const b = new THREE.Mesh(geoB, matBack);
    f.rotation.x = -Math.PI / 2; f.castShadow = true; f.receiveShadow = true;
    b.rotation.x = -Math.PI / 2; b.castShadow = true;
    leafG.add(f, b);
    book.add(leafG);
  }

  /* ---------------- dioramas ---------------- */
  function buildDioramas() {
    P.chapters.forEach(function (def, i) {
      const api = def.build();
      api.group.visible = false;
      api.index = i;
      def.pal = api.pal;
      book.add(api.group);
      (api.group.userData.puppets || []).forEach(function (h) {
        api.hotspots = (api.hotspots || []).concat([h]);
      });
      api.k = 0; api.target = 0; api.t = 1; api.dur = 1; api.from = 0;
      dioramas.push(api);
    });
    applyFold(dioramas[0].group, 1);
    dioramas[0].k = 1; dioramas[0].target = 1; dioramas[0].from = 1;
    dioramas[0].t = dioramas[0].dur;
    dioramas[0].group.visible = true;
  }

  function easeBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function setFold(d, target) {
    if (!isFinite(d.from)) d.from = isFinite(d.k) ? d.k : 0;
    if (target > 0.5 && d.target !== 1) { d.target = 1; d.from = d.k; d.t = 0; d.dur = 0.66; }
    else if (target < 0.5 && d.target !== 0) { d.target = 0; d.from = d.k; d.t = 0; d.dur = 0.34; }
  }
  function stepFold(d, dt) {
    if (!isFinite(d.from)) d.from = isFinite(d.k) ? d.k : 0;
    if (!isFinite(d.k)) d.k = d.from;
    if (d.t < d.dur) {
      d.t = Math.min(d.dur, d.t + dt);
      const p = d.t / d.dur;
      const e = d.target > 0.5 ? easeBack(p) : (p * p * (3 - 2 * p));
      d.k = d.from + (d.target - d.from) * e;
    } else {
      d.k = d.target;
    }
    if (d.target === 0 && d.k < 0) d.k = 0;
    if (!isFinite(d.k)) d.k = 0;
  }

  function applyFold(g, k) {
    if (!isFinite(k)) k = 0;
    g.visible = k > 0.005;
    if (!g.visible) return;
    const pieces = g.userData.pieces || [];
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      const local = Math.max(0, Math.min(1, k * 1.55 - (i % 12) * 0.035));
      p.scale.y = 0.02 + 0.98 * local;
      p.rotation.x = -(1 - local) * Math.PI * 0.48;
    }
  }

  function setTextures(i) {
    const tex = P.spreadTexture(P.chapters[i]);
    pageL.material.map = tex;
    pageR.material.map = tex;
    pageL.material.needsUpdate = true;
    pageR.material.needsUpdate = true;
  }

  /* ---------------- turn ---------------- */
  function canTurn(dir) {
    const t = state.idx + dir;
    return t >= 0 && t < P.chapters.length;
  }

  function startTurn(dir) {
    if (!canTurn(dir)) return false;
    state.dir = dir;
    state.turning = true;
    state.p = 0;
    state.swapped = false;
    const t = state.idx + dir;
    const texCur = P.spreadTexture(P.chapters[state.idx]);
    const texNext = P.spreadTexture(P.chapters[t]);

    if (dir > 0) {
      matFront.map = texCur;
      matBack.map = texNext;     // mirrored UVs on geoB
      pageR.material.map = texNext;
      pageR.material.needsUpdate = true;
    } else {
      matBack.map = texCur;
      matFront.map = texNext;
      pageL.material.map = texNext;
      pageL.material.needsUpdate = true;
    }
    matFront.needsUpdate = true; matBack.needsUpdate = true;
    leafG.visible = true;
    state.foldSfx = false;
    P.sound && P.sound('turn');
    setP(0);
    return true;
  }

  function setP(p) {
    state.p = Math.max(0, Math.min(1, p));
    const dir = state.dir;
    const theta = dir > 0 ? state.p * Math.PI : Math.PI - state.p * Math.PI;
    leafG.rotation.z = theta;
    bend(theta);

    if (!state.swapped && state.p >= 0.5) {
      state.swapped = true;
      const t = state.idx + dir;
      const tex = P.spreadTexture(P.chapters[t]);
      if (dir > 0) { pageL.material.map = tex; pageL.material.needsUpdate = true; }
      else { pageR.material.map = tex; pageR.material.needsUpdate = true; }
    }
    if (state.turning && !state.foldSfx && state.p >= 0.58) {
      state.foldSfx = true;
      P.sound && P.sound('fold');
    }
    if (state.swapped && state.p < 0.5) {
      state.swapped = false;
      const c = P.spreadTexture(P.chapters[state.idx]);
      if (dir > 0) { pageL.material.map = c; pageL.material.needsUpdate = true; }
      else { pageR.material.map = c; pageR.material.needsUpdate = true; }
    }
  }

  function finishTurn() {
    state.idx += state.dir;
    state.turning = false;
    state.dir = 0;
    state.p = 0;
    leafG.visible = false;
    leafG.rotation.z = 0;
    setTextures(state.idx);
    P.sound && P.sound('thud');
    P.onChapter && P.onChapter(state.idx);
  }

  function cancelTurn() {
    state.turning = false;
    state.dir = 0;
    state.p = 0;
    leafG.visible = false;
    leafG.rotation.z = 0;
    setTextures(state.idx);
    P.sound && P.sound('whoosh');
  }

  function animateP(to, dur, done) {
    state.anim = { from: state.p, to: to, t: 0, dur: dur, done: done };
  }

  function turnTo(dir, done) {
    if (!startTurn(dir)) { done && done(); return; }
    animateP(1, 0.9, function () { finishTurn(); done && done(); });
  }

  function autoTurn(dir, done) {
    if (state.turning || state.anim) return;
    turnTo(dir, done);
  }

  function goTo(target) {
    if (target < 0 || target >= P.chapters.length) return;
    state.want = target;
    if (state.turning || state.anim) return;
    stepToward();
  }
  function stepToward() {
    if (state.want == null) return;
    if (state.want === state.idx) { state.want = null; return; }
    const dir = state.want > state.idx ? 1 : -1;
    turnTo(dir, function () {
      if (state.want === state.idx) state.want = null;
      stepToward();
    });
  }
  P.pump = function () {
    if (!state.turning && !state.anim && state.want != null) stepToward();
  };

  /* ---------------- camera ---------------- */
  function fit() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const portrait = w / h < 0.95;
    const elev = portrait ? 37 * DEG : ELEV;
    const fitX = portrait ? 1.06 : 0.965;   // portrait: let the book bleed past the edges
    const fitY = portrait ? 0.9 : 0.94;

    const pts = [
      new THREE.Vector3(-PW, 0, -PH / 2), new THREE.Vector3(PW, 0, -PH / 2),
      new THREE.Vector3(-PW, 0, PH / 2), new THREE.Vector3(PW, 0, PH / 2),
      new THREE.Vector3(1.05, 1.5, -0.55), new THREE.Vector3(-1.2, 1.2, -1.2)
    ];
    let d = 10;
    for (let i = 0; i < 8; i++) {
      camera.position.set(0, Math.sin(elev) * d + LOOK_Y, Math.cos(elev) * d);
      camera.lookAt(0, LOOK_Y, 0);
      camera.updateMatrixWorld(true);
      let mx = 0, my = 0;
      for (let k = 0; k < pts.length; k++) {
        const v = pts[k].clone().project(camera);
        mx = Math.max(mx, Math.abs(v.x));
        my = Math.max(my, Math.abs(v.y));
      }
      const k = Math.max(mx / fitX, my / fitY);
      if (Math.abs(k - 1) < 0.004) break;
      d *= k;
    }
    camera.position.set(0, Math.sin(elev) * d + LOOK_Y, Math.cos(elev) * d);
    camera.lookAt(0, LOOK_Y, 0);
    camera.updateProjectionMatrix();
  }

  /* ---------------- interaction ---------------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function pick(clientX, clientY, objs) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(objs, true);
    return hits.length ? hits[0] : null;
  }

  function bookQuad() {
    const pts = [[-PW, -PH / 2], [PW, -PH / 2], [PW, PH / 2], [-PW, PH / 2]].map(function (p) {
      const v = new THREE.Vector3(p[0], 0, p[1]);
      v.applyMatrix4(book.matrixWorld);
      return v.project(camera);
    });
    return pts.map(function (v) {
      return [(v.x * 0.5 + 0.5) * window.innerWidth, (-v.y * 0.5 + 0.5) * window.innerHeight];
    });
  }

  function inQuad(x, y, q) {
    let inside = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const xi = q[i][0], yi = q[i][1], xj = q[j][0], yj = q[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function objCenterPx(obj) {
    const bb = new THREE.Box3().setFromObject(obj);
    if (bb.isEmpty()) return null;
    const c = bb.getCenter(new THREE.Vector3()).project(camera);
    return [(c.x * 0.5 + 0.5) * window.innerWidth, (-c.y * 0.5 + 0.5) * window.innerHeight];
  }

  // one resolver for hover, tap and drag-starters
  function hitHotspot(x, y) {
    const api = dioramas[state.idx];
    if (!api) return null;
    const hs = (api.hotspots || []).filter(function (h) { return h && h.obj; });
    if (!hs.length) return null;

    const hit = pick(x, y, hs.map(function (h) { return h.obj; }));
    if (hit) {
      let o = hit.object;
      while (o) {
        for (let i = 0; i < hs.length; i++) if (hs[i].obj === o) return hs[i];
        o = o.parent;
      }
    }

    let best = null, bd = 30 * 30;
    hs.forEach(function (h) {
      if (h.name === 'puppet') return;   // puppets need a direct card hit, never steal a tap
      const p = objCenterPx(h.obj);
      if (!p) return;
      const dx = p[0] - x, dy = p[1] - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = h; }
    });
    return best;
  }

  // screen-space guide pins, drawn by the DOM layer
  P.hintPoints = function () {
    const api = dioramas[state.idx];
    if (!api || state.turning || state.anim) return [];
    const out = [], seenName = {}, seenAt = [];
    (api.hotspots || []).forEach(function (h) {
      if (!h || !h.obj || h.name === 'puppet') return;
      const key = h.name.replace(/[LR]$/, '');
      if (seenName[key]) return;
      seenName[key] = 1;
      const p = objCenterPx(h.obj);
      if (!p) return;
      for (let i = 0; i < seenAt.length; i++) {
        if (Math.hypot(seenAt[i][0] - p[0], seenAt[i][1] - p[1]) < 40) return;
      }
      seenAt.push(p);
      out.push({ name: key, x: p[0], y: p[1], drag: !!h.drag, flash: h._flash > 0 });
    });
    (api.hotspots || []).forEach(function (h) { if (h && h._flash > 0) h._flash -= 0.06; });
    return out;
  };

  function bindInput() {
    const el = renderer.domElement;
    let press = null;

    el.addEventListener('pointerdown', function (e) {
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      const q = bookQuad();
      const onBook = inQuad(e.clientX, e.clientY, q);
      press = { x: e.clientX, y: e.clientY, onBook: onBook, moved: false, hot: null, sail: null };

      if (!state.turning && !state.anim) {
        const h = hitHotspot(e.clientX, e.clientY);
        if (h) {
          press.hot = h;
          if (h.drag) press.sail = { x: e.clientX, last: e.clientX };
        }
      }
      if (onBook && !state.turning && !press.sail) {
        const mid = (q[0][0] + q[1][0]) / 2;
        const half = e.clientX < mid ? -1 : 1;
        if (canTurn(half)) press.half = half;
        else press.onBook = false;   // no page to turn -> drag the book instead
      }
      state.drag = press;
      el.classList.add('dragging');
    });

    el.addEventListener('pointermove', function (e) {
      if (!press) {
        if (state.turning) { el.style.cursor = ''; return; }
        let h = null;
        try { h = hitHotspot(e.clientX, e.clientY); }
        catch (err) { P.__hoverErr = String(err && err.message); }
        el.style.cursor = h ? 'pointer' : '';
        if (h && h !== state.hover) { state.hover = h; P.audio && P.audio.hover(); }
        else if (!h) state.hover = null;
        return;
      }
      const dx = e.clientX - press.x;
      if (!press.moved && Math.abs(dx) > 8) press.moved = true;

      if (press.sail) {
        const dv = (e.clientX - press.sail.last) * 0.016;
        press.sail.last = e.clientX;
        const api = dioramas[state.idx];
        if (api.spin) api.spin(Math.max(-8, Math.min(8, dv * 6)));
        return;
      }

      if (!press.moved) return;

      if (press.onBook) {
        if (!state.turning) {
          const dir = state.p > 0 ? state.dir : press.half;
          if (!startTurn(dir)) return;
        }
        if (state.turning) {
          const w = window.innerWidth * 0.42;
          let p = Math.abs(dx) / w;
          if (state.dir < 0) p = Math.abs(dx) / w;
          setP(Math.min(1, p));
        }
      } else {
        // table drag -> rotate book
        const rot = state.rot || 0;
        state.rot = Math.max(-25 * DEG, Math.min(25 * DEG, rot + dx * 0.0035));
        book.rotation.y = state.rot;
        press.x = e.clientX;
      }
    });

    function up(e) {
      el.classList.remove('dragging');
      if (!press) return;
      const pr = press; press = null; state.drag = null;

      if (pr.sail) { return; }

      if (pr.onBook && state.turning) {
        if (state.p > 0.5) animateP(1, 0.9 * (1 - state.p) + 0.25, function () { finishTurn(); });
        else animateP(0, 0.45 * state.p + 0.2, function () { cancelTurn(); });
        return;
      }
      if (!pr.moved && pr.hot) {
        triggerHot(pr.hot);
        return;
      }
      if (!pr.moved && pr.onBook) {
        // a plain tap turns the page, like a real pop-up book
        const q = bookQuad();
        const mid = (q[0][0] + q[1][0]) / 2;
        autoTurn(e.clientX < mid ? -1 : 1);
        return;
      }
      if (!pr.onBook && state.rot) {
        state.rotEase = true;
      }
    }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    el.addEventListener('dblclick', function (e) {
      if (inQuad(e.clientX, e.clientY, bookQuad())) autoTurn(e.clientX > window.innerWidth / 2 ? 1 : -1);
    });
  }

  function triggerHot(h) {
    const api = dioramas[state.idx];
    if (!api) return;
    h._flash = 6;
    if (h.name === 'puppet') {
      P.wigglePuppet && P.wigglePuppet(h.obj);
      P.sound && P.sound('pop');
      return;
    }
    const r = api.action && api.action(h.name);
    P.sound && P.sound(r || 'select');
  }

  P.triggerProp = function () {
    const api = dioramas[state.idx];
    if (!api) return;
    const hs = api.hotspots || [];
    const target = hs.find(function (h) { return !h.drag && h.name !== 'puppet'; }) || hs[0];
    if (target) triggerHot(target);
  };

  P.wigglePuppet = function (obj) {
    if (!obj) return;
    const st = obj.userData.st;
    st.amp = 4.5;
    let t = 0;
    const iv = setInterval(function () {
      t += 1 / 60;
      st.amp = Math.max(1, 4.5 - t * 4);
      if (t > 0.9) { st.amp = 1; clearInterval(iv); }
    }, 16);
  };

  /* ---------------- init ---------------- */
  P.initWorld = function (canvas) {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#14211d');
    scene.fog = new THREE.Fog('#14211d', 14, 30);

    camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    P.__cam = camera;

    // table
    tableMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1f4038'), roughness: 0.96, metalness: 0 });
    tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), tableMat);
    tableMesh.rotation.x = -Math.PI / 2;
    tableMesh.position.y = -0.16;
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    // lights
    dirLight = new THREE.DirectionalLight(0xffe6bf, 2.1);
    dirLight.position.set(-5.5, 8.5, 4.5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 6;
    dirLight.shadow.camera.bottom = -6;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 26;
    dirLight.shadow.bias = -0.0006;
    dirLight.shadow.normalBias = 0.02;
    dirLight.shadow.radius = 3;
    scene.add(dirLight);

    const hemi = new THREE.HemisphereLight(0xc9dbc9, 0x5c4a34, 0.6);
    scene.add(hemi);
    const fill = new THREE.DirectionalLight(0x9dbfd6, 0.3);
    fill.position.set(6, 4, -5);
    scene.add(fill);

    // soft contact shadow under the book
    const sc = document.createElement('canvas');
    sc.width = sc.height = 256;
    const sg = sc.getContext('2d');
    const rg = sg.createRadialGradient(128, 128, 10, 128, 128, 126);
    rg.addColorStop(0, 'rgba(0,0,0,.62)');
    rg.addColorStop(.55, 'rgba(0,0,0,.30)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = rg; sg.fillRect(0, 0, 256, 256);
    const shTex = new THREE.CanvasTexture(sc);
    const shPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 6.2),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: .62 })
    );
    shPlane.rotation.x = -Math.PI / 2;
    shPlane.position.y = -0.155;
    scene.add(shPlane);

    buildBook();
    buildDioramas();
    setTextures(0);
    bindInput();
    fit();

    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 120); });

    P.onChapter && P.onChapter(0);
    P.attachPuppet = function (group, id, obj) {
      (group.userData.puppets = group.userData.puppets || []).push({ obj: obj, name: 'puppet', id: id });
    };
  };

  P.attachPuppet = function (group, id, obj) {
    (group.userData.puppets = group.userData.puppets || []).push({ obj: obj, name: 'puppet', id: id });
  };

  /* ---------------- frame ---------------- */
  let hintClock = 0;

  P.tick = function (dt, time) {
    if (state.anim) {
      const a = state.anim;
      a.t += dt;
      let k = Math.min(1, a.t / a.dur);
      k = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setP(a.from + (a.to - a.from) * k);
      if (a.t >= a.dur) { state.anim = null; a.done && a.done(); }
    }

    if (!state.turning && !state.drag && state.rot && state.rot !== 0) {
      state.rot *= Math.pow(0.02, dt);
      if (Math.abs(state.rot) < 0.0006) state.rot = 0;
    }
    if (state.rot) {
      book.rotation.y = state.rot;
      const k = 1 - 0.14 * Math.min(1, Math.abs(state.rot) / (25 * DEG));
      book.scale.setScalar(k);
    } else if (book.scale.x !== 1) {
      book.rotation.y = 0;
      book.scale.setScalar(1);
    }

    // diorama fold states
    const nextIdx = state.turning ? state.idx + state.dir : state.idx;
    for (let i = 0; i < dioramas.length; i++) {
      const d = dioramas[i];
      let target = 0;
      if (!state.turning && i === state.idx) target = 1;
      else if (state.turning && i === nextIdx && state.p > 0.58) target = 1;
      setFold(d, target);
      stepFold(d, dt);
      applyFold(d.group, d.k);
      if (d.update && d.group.visible) d.update(dt, time);

      (d.group.userData.puppets || []).forEach(function (h) {
        if (h.obj.userData.update) h.obj.userData.update(dt, time);
      });
    }

    P.tickTweens(dt);

    if (P.drawHints) {
      hintClock += dt;
      if (hintClock > 0.09) { hintClock = 0; P.drawHints(P.hintPoints()); }
    }

    // palette shift for night chapter
    const api = dioramas[state.idx];
    if (api) {
      const hex = api.table || '#27483f';
      const target = new THREE.Color(hex);
      const k = 1 - Math.pow(0.015, dt);
      tableMat.color.lerp(target, k);
      scene.background.lerp(new THREE.Color(hex).multiplyScalar(0.4), k);
      scene.fog.color.copy(scene.background);
    }

    renderer.render(scene, camera);
  };

  P.__cam = null;

  P.dbg = function () {
    return {
      table: tableMat.color.getHexString(),
      bg: scene.background.getHexString(),
      fog: scene.fog.color.getHexString(),
      exp: renderer.toneMappingExposure,
      idx: state.idx, rot: +(state.rot||0).toFixed(3), drag: !!state.drag, turning: state.turning,
      lights: scene.children.filter(function (c) { return c.isLight; }).map(function (c) { return c.type + ':' + c.intensity; })
    };
  };

  P.resize = function () { fit(); };

  P.jumpTo = function (i) {
    if (i < 0 || i >= P.chapters.length) return;
    state.idx = i; state.turning = false; state.anim = null; state.dir = 0; state.p = 0;
    state.want = null;
    leafG.visible = false;
    setTextures(i);
    dioramas.forEach(function (d, k) {
      d.k = (k === i) ? 1 : 0;
      d.target = d.k; d.t = d.dur;
      applyFold(d.group, d.k);
    });
    P.onChapter && P.onChapter(i);
  };

  P.resetView = function () {
    state.rot = 0;
    book.rotation.y = 0;
    fit();
  };
})(window.P5);
