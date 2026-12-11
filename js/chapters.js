/* chapters.js — five paper dioramas, built in code */
window.P5 = window.P5 || {};
(function (P) {
  const TAU = Math.PI * 2;

  /* ---------- tiny tween engine ---------- */
  P.tweens = [];
  P.tw = function (obj, prop, to, dur, delay, ease) {
    P.tweens.push({
      obj: obj, prop: prop, from: obj[prop], to: to,
      t: -(delay || 0), dur: dur || 0.5, ease: ease || easeOutCubic
    });
  };
  P.tickTweens = function (dt) {
    for (let i = P.tweens.length - 1; i >= 0; i--) {
      const w = P.tweens[i];
      w.t += dt;
      if (w.t < 0) continue;
      let k = Math.min(1, w.t / w.dur);
      k = w.ease(k);
      w.obj[w.prop] = w.from + (w.to - w.from) * k;
      if (w.t >= w.dur) P.tweens.splice(i, 1);
    }
  };
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  P.easeOutBack = function (t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  /* ---------- material + geometry helpers ---------- */
  const MATS = {};
  function M(c, o) {
    const key = c + (o ? JSON.stringify(o) : '');
    if (!MATS[key]) {
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(c), flatShading: true, roughness: 0.97, metalness: 0
      });
      if (o) Object.assign(m, o);
      MATS[key] = m;
    }
    return MATS[key];
  }
  P.M = M;

  function mesh(geo, mat, y) {
    const m = new THREE.Mesh(geo, mat);
    if (y != null) m.position.y = y;
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function box(w, h, d, c, y) { return mesh(new THREE.BoxGeometry(w, h, d), M(c), y); }
  function cone(r, h, c, seg, y) { return mesh(new THREE.ConeGeometry(r, h, seg || 6), M(c), y); }
  function cyl(rt, rb, h, c, seg, y) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 8), M(c), y); }
  function disc(r, c, y) {
    const m = mesh(new THREE.CircleGeometry(r, 18), M(c), y);
    return m;
  }
  function slab(w, h, d, c, y) {
    const m = box(w, h, d, c);
    m.position.y = y == null ? h / 2 : y;
    return m;
  }

  function piece(parent, x, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, 0.014, z);
    g.rotation.y = ry || 0;
    parent.add(g);
    (parent.userData.pieces = parent.userData.pieces || []).push(g);
    return g;
  }

  /* ---------- reusable props ---------- */
  function pine(par, x, z, s, c1, c2) {
    const g = piece(par, x, z, Math.random() * TAU);
    const trunk = cyl(0.025 * s, 0.033 * s, 0.16 * s, '#6b4a32', 5, 0.08 * s);
    g.add(trunk);
    let y = 0.14 * s;
    for (let i = 0; i < 3; i++) {
      const c = cone(0.18 * s * (1 - i * 0.22), 0.34 * s, i === 1 ? c2 : c1, 6, y + 0.14 * s);
      g.add(c);
      y += 0.2 * s;
    }
    return g;
  }
  function bush(par, x, z, s, c) {
    const g = piece(par, x, z, Math.random() * TAU);
    const m = mesh(new THREE.IcosahedronGeometry(0.1 * s, 0), M(c), 0.08 * s);
    m.scale.set(1, 0.8, 1);
    g.add(m);
    return g;
  }
  function flower(par, x, z, s, c) {
    const g = piece(par, x, z, Math.random() * TAU);
    g.add(cyl(0.008, 0.008, 0.13 * s, '#7c8a52', 4, 0.065 * s));
    g.add(mesh(new THREE.IcosahedronGeometry(0.032 * s, 0), M(c), 0.135 * s));
    return g;
  }
  function grass(par, x, z, s, c) {
    const g = piece(par, x, z, Math.random() * TAU);
    for (let i = 0; i < 3; i++) {
      const b = box(0.012 * s, 0.12 * s + Math.random() * 0.06, 0.012 * s, c, 0.06 * s);
      b.position.x = (i - 1) * 0.03 * s;
      b.rotation.z = (i - 1) * 0.22;
      g.add(b);
    }
    return g;
  }
  function mountain(par, x, z, w, h, c) {
    const g = piece(par, x, z, 0);
    const m = cone(w, h, c, 5, h / 2);
    m.rotation.y = Math.random();
    g.add(m);
    if (h > 0.82) { g.add(cone(w * 0.19, h * 0.22, '#efe3c8', 5, h * 0.88)); }
    return g;
  }
  function stick(par, x, z, h, c) {
    const g = piece(par, x, z, 0);
    g.add(cyl(0.012, 0.012, h, c, 4, h / 2));
    return g;
  }
  function cloud(par, x, z, s, y) {
    const g = piece(par, x, z, 0);
    g.add(cyl(0.01, 0.01, y, '#d9cba8', 4, y / 2));
    const c = M('#f6eedd');
    [[-0.13, 0], [0, 0.05], [0.14, -0.01]].forEach(function (o) {
      const m = mesh(new THREE.IcosahedronGeometry(0.12 * s, 0), c, y + o[1]);
      m.position.x = o[0] * s;
      m.scale.set(1, 0.72, 0.5);
      g.add(m);
    });
    return g;
  }

  /* =========================================================
     CH 01 — 秀尽学园·校门   (meadow, bell gate)
     ========================================================= */
  function chGate() {
    const group = new THREE.Group();
    const S = P.PAL;
    const pal = {
      regions: [
        { x: 120, y: 260, w: 780, h: 620, c: '#b7c599' },
        { x: 1180, y: 180, w: 720, h: 520, c: '#dcc38d' },
        { x: 620, y: 900, w: 900, h: 460, c: '#adbd8c' }
      ],
      dot: { x: 1240, y: 700, w: 620, h: 460, c: '#93a677' }
    };

    [0, 1, 2, 3, 4].forEach(function (i) {
      mountain(group, -2.2 + i * 1.06, -2.16 + (i % 2) * 0.06, 0.52 + Math.random() * 0.12, 0.30 + Math.random() * 0.12, i % 2 ? '#8fa07a' : '#9dae83');
    });
    for (let i = 0; i < 7; i++) {
      pine(group, -2.5 + i * 0.72 + Math.random() * 0.18, -1.62 + Math.random() * 0.3, 0.5 + Math.random() * 0.16, '#3c6b56', '#31594a');
    }
    for (let i = 0; i < 7; i++) grass(group, -2.4 + i * 0.8, 0.1 + Math.random() * 0.9, 1, '#7d8f5c');
    for (let i = 0; i < 6; i++) flower(group, -2.2 + i * 0.78, 1.35 + Math.random() * 0.45, 1, i % 2 ? '#d9614a' : '#e2b03c');
    bush(group, 2.3, 0.2, 1.1, '#4d7a5e');

    // gatehouse — landmark
    const gate = piece(group, 1.05, -0.55, 0.05);
    gate.add(box(1.3, 0.06, 0.52, '#cdbfa0', 0.03));
    [-0.5, 0.5].forEach(function (dx) {
      const p = box(0.15, 1.04, 0.15, '#e7dcc0', 0.52);
      p.position.x = dx; gate.add(p);
      const cap = box(0.2, 0.05, 0.2, '#c8102e', 1.06);
      cap.position.x = dx; gate.add(cap);
    });
    const lintel = box(1.24, 0.09, 0.16, '#8f3a2c', 1.03); gate.add(lintel);
    // back wall so the gate reads as a building
    gate.add(box(1.04, 0.92, 0.04, '#8fa593', 0.48));
    const innerGlow = new THREE.PointLight(0xffd8a6, 1.1, 1.6, 2);
    innerGlow.position.set(0, 0.5, 0.05); gate.add(innerGlow);
    const roof = cone(0.66, 0.26, '#a4402f', 4, 1.16);
    roof.rotation.y = Math.PI / 4; roof.scale.set(1.2, 1, 0.66);
    gate.add(roof);
    // doors
    const dl = new THREE.Group(); dl.position.set(-0.17, 0.05, 0.09); gate.add(dl);
    dl.add(box(0.33, 0.78, 0.04, '#7a9c86', 0.39));
    const dr = new THREE.Group(); dr.position.set(0.17, 0.05, 0.09); gate.add(dr);
    dr.add(box(0.33, 0.78, 0.04, '#7a9c86', 0.39));
    // bell
    const bell = new THREE.Group(); bell.position.set(0, 0.9, 0.14); gate.add(bell);
    bell.add(cyl(0.1, 0.13, 0.14, '#d9a63c', 10, -0.07));
    bell.add(cyl(0.028, 0.028, 0.06, '#b98c2c', 6, 0.05));
    bell.userData.isBell = true;
    // flag
    const flag = box(0.3, 0.16, 0.01, '#c8102e', 1.42);
    flag.position.x = 0.18; gate.add(flag);

    // characters
    const joker = P.makePuppet('joker', 0.82);
    joker.position.set(-0.62, 0, 1.1); joker.rotation.y = 0.25; group.add(joker);
    const crow = P.makePuppet('crow', 0.82);
    crow.position.set(0.35, 0, 0.95); crow.rotation.y = -0.32; group.add(crow);
    P.attachPuppet(group, 'crow', crow);
    const mona = P.makePuppet('mona', 0.42);
    mona.position.set(-1.5, 0, 1.42); mona.rotation.y = 0.4; group.add(mona);
    P.attachPuppet(group, 'mona', mona);

    cloud(group, -2.35, -0.55, 1.1, 1.15);
    const sun = stick(group, -1.95, -0.3, 1.55, '#d9cba8');
    sun.add(disc(0.26, '#e8c25a', 1.55));
    const sunBack = disc(0.26, '#e8c25a', 1.548); sunBack.rotation.y = Math.PI; sun.add(sunBack);

    let opened = false;
    const api = {
      group: group, pal: pal, table: '#27483f',
      hotspots: [
        { obj: bell, name: 'bell' },
        { obj: dl, name: 'doorL' },
        { obj: dr, name: 'doorR' }
      ],
      action: function (name) {
        if (name === 'bell') {
          P.tw(bell.rotation, 'z', 0.6, 0.28, 0, P.easeOutBack);
          P.tw(bell.rotation, 'z', -0.5, 0.5, 0.3);
          P.tw(bell.rotation, 'z', 0, 0.6, 0.85);
          if (!opened) {
            opened = true;
            P.tw(dl.rotation, 'y', -1.1, 0.9, 0.35, P.easeOutBack);
            P.tw(dr.rotation, 'y', 1.1, 0.9, 0.35, P.easeOutBack);
          }
          return 'bell';
        }
        if (name === 'doorL' || name === 'doorR') {
          opened = !opened;
          P.tw(dl.rotation, 'y', opened ? -1.1 : 0, 0.8, 0, P.easeOutBack);
          P.tw(dr.rotation, 'y', opened ? 1.1 : 0, 0.8, 0, P.easeOutBack);
          return 'door';
        }
      }
    };
    return api;
  }

  /* =========================================================
     CH 02 — 涩谷·人行天桥   (river, sagging bridge)
     ========================================================= */
  function chBridge() {
    const group = new THREE.Group();
    const pal = {
      regions: [
        { x: 80, y: 300, w: 860, h: 900, c: '#a9bda6' },
        { x: 1000, y: 420, w: 900, h: 780, c: '#d3bd85' }
      ],
      dot: { x: 150, y: 780, w: 520, h: 420, c: '#8ba79c' }
    };

    // river
    const river = piece(group, 0, -0.22, 0);
    const water = box(6.24, 0.02, 1.06, '#6f8f96', 0.02);
    water.castShadow = false; water.receiveShadow = true; river.add(water);
    for (let i = 0; i < 12; i++) {
      const rip = box(0.34 + Math.random() * 0.3, 0.01, 0.02, '#a3c0c4', 0.031);
      rip.position.set(-2.7 + Math.random() * 5.4, 0.031, -0.68 + Math.random() * 0.95);
      rip.castShadow = false; river.add(rip);
    }
    // far bank
    const bankB = piece(group, 0, -1.02, 0);
    bankB.add(slab(6.24, 0.07, 0.46, '#8a9668', 0.035));

    // timber towers
    const towers = [];
    [-1.5, 1.5].forEach(function (x) {
      const g = piece(group, x, 0, 0);
      [-0.24, 0.24].forEach(function (z) {
        const leg = box(0.1, 0.98, 0.1, '#8a6a4a', 0.49);
        leg.position.z = z; g.add(leg);
      });
      g.add(box(0.14, 0.06, 0.66, '#7a5a3c', 0.9));
      g.add(box(0.2, 0.05, 0.72, '#8f3a2c', 0.95));
      towers.push(g);
    });

    // sagging deck
    const N = 15;
    const planks = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const x = -1.42 + u * 2.84;
      const sag = Math.sin(u * Math.PI) * 0.19;
      const deckY = 0.8 - sag;
      const p = piece(group, x, 0, 0);
      const pl = box(0.24, 0.045, 0.44, '#b5814f', 0);
      p.add(pl);
      p.userData.home = { y: deckY };
      const isGap = Math.abs(x) < 0.24;
      if (isGap) {
        pl.position.set(0, 0.026, 1.02);
        pl.rotation.z = 0.55;
        pl.rotation.y = 0.2;
      } else {
        pl.position.y = deckY;
        pl.rotation.z = Math.cos(u * Math.PI) * 0.2;
      }
      planks.push(p);
    }

    // handrails
    [-0.3, 0.3].forEach(function (z) {
      const g = piece(group, 0, 0, 0);
      for (let i = 0; i <= 6; i++) {
        const u = i / 6;
        const x = -1.42 + u * 2.84;
        const sag = Math.sin(u * Math.PI) * 0.19;
        const post = box(0.026, 0.26, 0.026, '#7a5a3c', 0.8 - sag + 0.13);
        post.position.set(x, 0.8 - sag + 0.13, z); g.add(post);
        if (i < 6) {
          const sag2 = Math.sin((i + 1) / 6 * Math.PI) * 0.19;
          const y2 = 0.8 - sag2 + 0.26;
          const bar = box(0.474, 0.022, 0.022, '#7a5a3c', (0.8 - sag + 0.26 + y2) / 2);
          bar.position.set(x + 0.237, (0.8 - sag + 0.26 + y2) / 2, z);
          bar.rotation.z = Math.atan2(y2 - (0.8 - sag + 0.26), 0.474);
          g.add(bar);
        }
      }
    });

    // bunting
    const bunt = piece(group, 0, 0, 0);
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const x = -1.4 + u * 2.8;
      const y = 1.28 - Math.sin(u * Math.PI) * 0.16;
      const t = box(0.09, 0.12, 0.01, ['#c8102e', '#e2b03c', '#f3e6c4'][i % 3], y);
      t.position.x = x; t.rotation.z = 0.32; bunt.add(t);
    }

    for (let i = 0; i < 7; i++) pine(group, -2.5 + i * 0.72, -1.62 + Math.random() * 0.2, 0.52 + Math.random() * 0.14, '#456b58', '#37584a');
    for (let i = 0; i < 6; i++) grass(group, -2.3 + i * 0.85, 1.5 + Math.random() * 0.3, 1, '#7d8f5c');
    for (let i = 0; i < 4; i++) flower(group, -1.9 + i * 1.1, 1.75 + Math.random() * 0.2, 1, '#d9614a');

    const joker = P.makePuppet('joker', 0.82);
    joker.position.set(-0.78, 0, 1.36); joker.rotation.y = 0.2; group.add(joker);
    const skull = P.makePuppet('skull', 0.82);
    skull.position.set(0.46, 0, 1.18); skull.rotation.y = -0.26; group.add(skull);
    P.attachPuppet(group, 'skull', skull);
    const mona = P.makePuppet('mona', 0.42);
    mona.position.set(-1.7, 0, 1.5); mona.rotation.y = 0.5; group.add(mona);
    P.attachPuppet(group, 'mona', mona);

    let fixed = false;
    const api = {
      group: group, pal: pal, table: '#27483f',
      hotspots: [
        { obj: planks[7], name: 'bridge' },
        { obj: planks[6], name: 'bridge' },
        { obj: towers[0], name: 'bridge' },
        { obj: towers[1], name: 'bridge' }
      ],
      action: function (name) {
        if (name !== 'bridge') return;
        fixed = !fixed;
        planks.forEach(function (p) {
          const pl = p.children[0];
          if (!p.userData.home) return;
          if (Math.abs(p.position.x) < 0.24) {
            if (fixed) {
              P.tw(pl.position, 'y', p.userData.home.y, 0.62, 0.1, P.easeOutBack);
              P.tw(pl.position, 'z', 0, 0.62, 0.1);
              P.tw(pl.rotation, 'z', 0, 0.62, 0.1);
              P.tw(pl.rotation, 'y', 0, 0.62, 0.1);
            } else {
              P.tw(pl.position, 'y', 0.026, 0.5, 0);
              P.tw(pl.position, 'z', 1.02, 0.5, 0);
              P.tw(pl.rotation, 'z', 0.55, 0.5, 0);
            }
          }
        });
        return 'clack';
      }
    };
    return api;
  }

  /* =========================================================
     CH 03 — 美术馆·书之屋   (library under a giant book)
     ========================================================= */
  function chLibrary() {
    const group = new THREE.Group();
    const pal = {
      regions: [
        { x: 150, y: 320, w: 900, h: 760, c: '#d8c091' },
        { x: 1080, y: 260, w: 760, h: 620, c: '#c6b183' },
        { x: 700, y: 980, w: 880, h: 380, c: '#bfae86' }
      ],
      dot: { x: 1330, y: 760, w: 560, h: 420, c: '#a9966f' }
    };

    // ground deck
    const deck = piece(group, 1.0, -0.15, 0.02);
    deck.add(slab(1.95, 0.09, 1.5, '#d8c8a4', 0.045));
    for (let i = 0; i < 3; i++) {
      const s2 = box(2.2 - i * 0.14, 0.06, 0.14, '#cabf9f', 0.03 + i * 0.05);
      s2.position.z = 0.78 + i * 0.14; deck.add(s2);
    }

    // columns
    [[-0.86, -0.56], [0.86, -0.56], [-0.86, 0.56], [0.86, 0.56]].forEach(function (c) {
      const col = cyl(0.045, 0.052, 0.9, '#efe4cb', 8, 0.45);
      col.position.set(c[0], 0.45, c[1]); deck.add(col);
      const cap = box(0.13, 0.05, 0.13, '#e0d3b4', 0.92);
      cap.position.set(c[0], 0.92, c[1]); deck.add(cap);
    });
    // back wall
    const wall = box(1.7, 0.86, 0.05, '#e7dcc0', 0.46);
    wall.position.z = -0.54; deck.add(wall);
    // warm interior light
    const lampLight = new THREE.PointLight(0xffd9a4, 1.9, 3.0, 2);
    lampLight.position.set(0, 0.72, 0.2); deck.add(lampLight);
    // shelves
    [-0.55, 0.05, 0.6].forEach(function (dx) {
      const sh = box(0.34, 0.6, 0.2, '#8a6a4a', 0.32);
      sh.position.set(dx, 0.32, -0.36); deck.add(sh);
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 4; i++) {
          const b = box(0.045, 0.15, 0.16, ['#c8102e', '#2f5347', '#e2b03c', '#3a5a86'][i % 4], 0);
          b.position.set(dx - 0.11 + i * 0.075, 0.2 + k * 0.29, -0.35);
          b.scale.y = 0.85 + Math.random() * 0.35;
          deck.add(b);
        }
      }
    });

    // the giant open book roof
    const roof = new THREE.Group();
    roof.position.set(0, 1.13, -0.02);
    deck.add(roof);
    const L = box(0.82, 0.035, 1.0, '#fbf3d0', 0);
    L.position.set(-0.40, 0, 0); L.rotation.z = 0.29; roof.add(L);
    const R = box(0.82, 0.035, 1.0, '#f6ebd2', 0);
    R.position.set(0.40, 0, 0); R.rotation.z = -0.29; roof.add(R);
    // board covers under the paper pages
    const cl = box(0.84, 0.03, 1.02, '#a4402f', 0);
    cl.position.set(-0.405, -0.045, 0); cl.rotation.z = 0.29; roof.add(cl);
    const cr = box(0.84, 0.03, 1.02, '#a4402f', 0);
    cr.position.set(0.405, -0.045, 0); cr.rotation.z = -0.29; roof.add(cr);
    const spine = box(0.08, 0.12, 1.06, '#8f3a2c', 0);
    spine.position.set(0, -0.01, 0); roof.add(spine);
    // page block under the cover
    const blockL = box(0.60, 0.07, 0.94, '#efe4c6', 0);
    blockL.position.set(-0.36, -0.075, 0); blockL.rotation.z = 0.29; roof.add(blockL);
    const blockR = box(0.60, 0.07, 0.94, '#eadfc2', 0);
    blockR.position.set(0.36, -0.075, 0); blockR.rotation.z = -0.29; roof.add(blockR);

    // page stacks along the outer edges
    const pages = [];
    for (let i = 0; i < 6; i++) {
      [-1, 1].forEach(function (side) {
        const p = box(0.9, 0.018, 1.1, i % 2 ? '#fbf3d0' : '#f2e5c6', 0);
        p.position.set(side * 0.46, -0.09 - i * 0.022, 0);
        p.rotation.z = -side * 0.34;
        roof.add(p);
        pages.push(p);
      });
    }
    // bookmark ribbon
    const rib = box(0.05, 0.42, 0.012, '#c8102e', 0);
    rib.position.set(0, -0.24, 0.5); rib.rotation.z = 0.06; roof.add(rib);

    // easel
    const easel = piece(group, -1.35, 0.6, 0.42);
    for (let i = 0; i < 3; i++) {
      const l = box(0.028, 0.86, 0.028, '#8a6a4a', 0.43);
      l.position.set(Math.cos(i * 2.1) * 0.13, 0.43, Math.sin(i * 2.1) * 0.1);
      l.rotation.z = (i - 1) * 0.1; easel.add(l);
    }
    const canvas = box(0.44, 0.44, 0.02, '#f3e6c4', 0.62);
    canvas.rotation.x = -0.1; easel.add(canvas);
    easel.add(box(0.18, 0.1, 0.012, '#c8102e', 0.66));

    // statue
    const statue = piece(group, 2.45, 0.35, -0.45);
    statue.add(box(0.32, 0.2, 0.32, '#cfc3a6', 0.1));
    statue.add(cyl(0.05, 0.08, 0.34, '#e6dcc4', 6, 0.37));
    statue.add(mesh(new THREE.IcosahedronGeometry(0.1, 0), M('#e6dcc4'), 0.6));

    for (let i = 0; i < 6; i++) bush(group, -2.4 + i * 0.9, 1.6 + Math.random() * 0.3, 1.0, '#6a8455');
    for (let i = 0; i < 5; i++) flower(group, -2.1 + i * 1.0, 1.9 + Math.random() * 0.2, 1, i % 2 ? '#e2b03c' : '#d9614a');
    for (let i = 0; i < 4; i++) pine(group, -2.5 + i * 1.6, -1.65, 0.6, '#4a6b58', '#3a584a');

    const joker = P.makePuppet('joker', 0.82);
    joker.position.set(-1.0, 0, 1.42); joker.rotation.y = 0.18; group.add(joker);
    const fox = P.makePuppet('fox', 0.82);
    fox.position.set(0.42, 0, 1.24); fox.rotation.y = -0.28; group.add(fox);
    P.attachPuppet(group, 'fox', fox);
    const mona = P.makePuppet('mona', 0.42);
    mona.position.set(-1.9, 0, 1.55); mona.rotation.y = 0.45; group.add(mona);
    P.attachPuppet(group, 'mona', mona);

    const api = {
      group: group, pal: pal, table: '#27483f',
      hotspots: [{ obj: L, name: 'roof' }, { obj: R, name: 'roof' }, { obj: roof, name: 'roof' }],
      action: function () {
        pages.forEach(function (p, i) {
          P.tw(p.rotation, 'x', (i % 2 ? 1 : -1) * 1.0, 0.45, i * 0.05, P.easeOutBack);
          P.tw(p.rotation, 'x', 0, 0.5, 0.6 + i * 0.04);
          P.tw(p.position, 'y', p.position.y + 0.12, 0.35, i * 0.04, P.easeOutBack);
          P.tw(p.position, 'y', p.position.y, 0.4, 0.5 + i * 0.04);
        });
        return 'pages';
      }
    };
    return api;
  }

  /* =========================================================
     CH 04 — 时钟塔·齿轮   (windmill of gears)
     ========================================================= */
  function chMill() {
    const group = new THREE.Group();
    const pal = {
      regions: [
        { x: 120, y: 380, w: 880, h: 720, c: '#dcbe71' },
        { x: 1060, y: 300, w: 780, h: 700, c: '#d2ab5a' },
        { x: 560, y: 980, w: 1000, h: 380, c: '#c3a75f' }
      ],
      dot: { x: 200, y: 800, w: 560, h: 400, c: '#bb9a55' }
    };

    // wheat field
    for (let i = 0; i < 26; i++) {
      const w = piece(group, -2.6 + (i % 13) * 0.42, 0.95 + Math.floor(i / 13) * 0.5 + Math.random() * 0.2, 0);
      for (let j = 0; j < 4; j++) {
        const st = box(0.012, 0.3 + Math.random() * 0.1, 0.012, '#c9a556', 0.16);
        st.position.x = (j - 1.5) * 0.03; st.rotation.z = (j - 1.5) * 0.12; w.add(st);
        const ear = box(0.03, 0.09, 0.03, '#e2b03c', 0.34);
        ear.position.x = (j - 1.5) * 0.05; w.add(ear);
      }
    }
    for (let i = 0; i < 5; i++) pine(group, -2.5 + i * 1.3, -1.6, 0.8, '#5a7355', '#48614c');

    // tower
    const tower = piece(group, 1.05, -0.35, 0.04);
    tower.add(cyl(0.42, 0.56, 1.35, '#d9cdb2', 9, 0.7));
    tower.add(cyl(0.46, 0.46, 0.1, '#c5b795', 9, 1.45));
    const roof = cone(0.6, 0.52, '#a4402f', 8, 1.76);
    tower.add(roof);
    tower.add(cyl(0.02, 0.02, 0.16, '#7a6a52', 4, 2.1));
    // clock face
    const face = disc(0.26, '#f3e6c4', 1.0);
    face.position.z = 0.53; face.position.x = 0;
    tower.add(face);
    const ringC = mesh(new THREE.RingGeometry(0.24, 0.28, 22), M('#c8102e'), 0);
    ringC.position.set(0, 1.0, 0.531); tower.add(ringC);
    for (let i = 0; i < 4; i++) {
      const tk = box(0.03, 0.06, 0.005, '#15110f', 0);
      const a = i * Math.PI / 2;
      tk.position.set(Math.sin(a) * 0.18, 1.0 + Math.cos(a) * 0.18, 0.532);
      tower.add(tk);
    }
    const handH = box(0.022, 0.16, 0.006, '#15110f', 0);
    handH.position.set(0, 1.07, 0.534); tower.add(handH);
    const handM = box(0.022, 0.22, 0.006, '#15110f', 0);
    handM.position.set(0.07, 1.0, 0.535); handM.rotation.z = -1.1; tower.add(handM);

    // gear sails
    const sailRoot = new THREE.Group();
    sailRoot.position.set(0, 1.0, 0.6);
    sailRoot.userData.isSail = true;
    tower.add(sailRoot);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = i * Math.PI / 2 + Math.PI / 4;
      const spar = box(0.06, 1.1, 0.05, '#7a5a3c', 0);
      spar.position.y = 0.55; arm.add(spar);
      const cloth = box(0.34, 0.72, 0.02, '#efe2c0', 0);
      cloth.position.set(0.2, 0.62, 0); arm.add(cloth);
      const rib = box(0.36, 0.03, 0.03, '#8f3a2c', 0);
      rib.position.set(0.2, 0.3, 0.02); arm.add(rib);
      sailRoot.add(arm);
    }
    sailRoot.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), M('#8f3a2c'), 0));
    sailRoot.children[sailRoot.children.length - 1].rotation.x = Math.PI / 2;

    // cottage
    const cot = piece(group, -1.55, -0.55, 0.12);
    cot.add(box(0.66, 0.4, 0.5, '#e3d5b4', 0.2));
    const cr = cone(0.5, 0.3, '#a4402f', 4, 0.55);
    cr.rotation.y = Math.PI / 4; cr.scale.z = 0.8; cot.add(cr);
    cot.add(box(0.14, 0.2, 0.02, '#5e7a68', 0.1));
    cot.add(box(0.09, 0.1, 0.02, '#8f3a2c', 0.3));

    const joker = P.makePuppet('joker', 0.82);
    joker.position.set(-0.55, 0, 1.5); joker.rotation.y = 0.22; group.add(joker);
    const queen = P.makePuppet('queen', 0.82);
    queen.position.set(0.55, 0, 1.35); queen.rotation.y = -0.3; group.add(queen);
    P.attachPuppet(group, 'queen', queen);
    const mona = P.makePuppet('mona', 0.42);
    mona.position.set(-1.4, 0, 1.7); mona.rotation.y = 0.5; group.add(mona);
    P.attachPuppet(group, 'mona', mona);

    let vel = 0;
    const api = {
      group: group, pal: pal, table: '#27483f',
      hotspots: [
        { obj: sailRoot, name: 'sail', drag: true },
        { obj: sailRoot.children[0], name: 'sail', drag: true }
      ],
      action: function () {
        vel = 3.2;
        return 'wind';
      },
      spin: function (v) { vel = v; },
      update: function (dt) {
        if (Math.abs(vel) > 0.0005) {
          sailRoot.rotation.z += vel * dt;
          vel *= Math.pow(0.35, dt);
        } else { vel = 0; }
        // clock hands creep
        handM.rotation.z -= dt * 0.04;
        handH.rotation.z -= dt * 0.0033;
      }
    };
    return api;
  }

  /* =========================================================
     CH 05 — 东京塔·夜   (night, lighthouse)
     ========================================================= */
  function chLighthouse() {
    const group = new THREE.Group();
    const pal = {
      regions: [
        { x: 100, y: 500, w: 1948, h: 420, c: '#2e4f57' },
        { x: 380, y: 240, w: 700, h: 420, c: '#35615c' },
        { x: 1080, y: 220, w: 760, h: 400, c: '#3a5a5c' }
      ],
      dot: { x: 120, y: 200, w: 700, h: 420, c: '#44696e' }
    };

    // sea
    const sea = piece(group, 0, -0.15, 0);
    const water = box(5.96, 0.012, 2.4, '#2c4f58', 0.008);
    water.castShadow = false; water.receiveShadow = true; sea.add(water);
    for (let i = 0; i < 14; i++) {
      const rip = box(0.4, 0.012, 0.02, '#4e7b83', 0.031);
      rip.position.set(-3 + Math.random() * 6, 0.031, -1.4 + Math.random() * 2.4);
      rip.castShadow = false; sea.add(rip);
    }
    // rocks
    for (let i = 0; i < 6; i++) {
      const r = piece(group, 2.0 + Math.random() * 0.9, -0.9 + Math.random() * 1.4, 0);
      const m = mesh(new THREE.DodecahedronGeometry(0.12 + Math.random() * 0.12, 0), M('#4a5250'), 0.06);
      m.scale.set(1.4, 0.7, 1.2); r.add(m);
    }
    // tower — striped
    const tw = piece(group, 1.55, -0.6, 0.05);
    tw.add(cyl(0.3, 0.46, 0.9, '#efe4cb', 6, 0.45));
    tw.add(cyl(0.22, 0.3, 0.55, '#c8102e', 6, 1.15));
    tw.add(cyl(0.14, 0.22, 0.45, '#efe4cb', 6, 1.65));
    const lampDeck = cyl(0.24, 0.24, 0.06, '#3a3a3a', 8, 1.9);
    tw.add(lampDeck);
    const lamp = new THREE.Group(); lamp.position.set(0, 2.02, 0); tw.add(lamp);
    const glass = cyl(0.13, 0.13, 0.22, '#f6ebc2', 8, 0); lamp.add(glass);
    const bulb = new THREE.PointLight(0xffe0a0, 0, 3.2, 2);
    bulb.position.set(0, 0, 0.15); lamp.add(bulb);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 2.2, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.rotation.x = Math.PI / 2; beam.position.set(0, 0, 1.1);
    lamp.add(beam);
    const cap = cone(0.18, 0.2, '#a4402f', 8, 2.24); tw.add(cap);
    // lever
    const lever = new THREE.Group(); lever.position.set(-0.4, 1.15, 0.2); tw.add(lever);
    lever.add(box(0.03, 0.26, 0.03, '#8a6a4a', 0.13));
    lever.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#c8102e'), 0.27));
    lever.rotation.z = -0.5;

    // sailboat
    const boat = new THREE.Group();
    boat.position.set(-1.55, 0.05, 0.35);
    boat.rotation.y = 0.4;
    group.add(boat);
    boat.userData.isBoat = true;
    const hull = box(0.5, 0.14, 0.2, '#8f3a2c', 0.07); boat.add(hull);
    boat.add(box(0.03, 0.5, 0.03, '#6b4a32', 0.3));
    const sail = box(0.008, 0.44, 0.3, '#c8102e', 0.3);
    sail.position.x = -0.14; sail.rotation.z = 0.1; boat.add(sail);
    const sail2 = box(0.008, 0.36, 0.24, '#e8dcc0', 0.26);
    sail2.position.x = 0.12; sail2.rotation.z = -0.12; boat.add(sail2);

    // moon + stars on sticks
    const moon = stick(group, 2.62, -1.42, 1.42, '#5a6a62');
    const moonDisc = disc(0.22, '#f6ebc2', 1.42); moon.add(moonDisc);
    const moonBack = disc(0.22, '#f6ebc2', 1.418); moonBack.rotation.y = Math.PI; moon.add(moonBack);
    [[-2.9, -0.1, 0.34], [-1.7, -0.55, 0.38], [0.2, -1.25, 0.3], [-0.9, -0.95, 0.28]].forEach(function (s) {
      const st = stick(group, s[0], s[1], s[2], '#5a6a62');
      st.add(mesh(new THREE.TetrahedronGeometry(0.09), M('#f6ebc2'), s[2]));
    });
    // gull cards
    [[-1.05, 0.2, 0.62], [0.2, -0.35, 0.7]].forEach(function (s) {
      const g = piece(group, s[0], s[1], 0);
      g.add(cyl(0.008, 0.008, s[2], '#5a6a62', 4, s[2] / 2));
      const body = box(0.22, 0.02, 0.05, '#e8e2d0', s[2]); g.add(body);
      const wl = box(0.16, 0.02, 0.05, '#e8e2d0', s[2] + 0.07); wl.position.x = -0.14; wl.rotation.z = 0.5; g.add(wl);
      const wr = box(0.16, 0.02, 0.05, '#e8e2d0', s[2] + 0.07); wr.position.x = 0.14; wr.rotation.z = -0.5; g.add(wr);
    });
    for (let i = 0; i < 5; i++) pine(group, -2.4 + i * 1.2, -1.55, 0.7, '#2e4a44', '#26403c');

    const joker = P.makePuppet('joker', 0.82);
    joker.position.set(-0.5, 0, 1.42); joker.rotation.y = 0.2; group.add(joker);
    const panther = P.makePuppet('panther', 0.82);
    panther.position.set(0.6, 0, 1.28); panther.rotation.y = -0.3; group.add(panther);
    P.attachPuppet(group, 'panther', panther);
    const mona = P.makePuppet('mona', 0.42);
    mona.position.set(-1.45, 0, 1.62); mona.rotation.y = 0.45; group.add(mona);
    P.attachPuppet(group, 'mona', mona);

    let flashT = -1, boatT = -1;
    const api = {
      group: group, pal: pal, table: '#1d3437',
      hotspots: [{ obj: lever, name: 'lever' }, { obj: lamp, name: 'lever' }],
      action: function (name) {
        if (name !== 'lever') return;
        P.tw(lever.rotation, 'z', 0.6, 0.18, 0, P.easeOutBack);
        P.tw(lever.rotation, 'z', -0.5, 0.5, 0.18);
        P.tw(lever.rotation, 'z', -0.5, 0.01, 1.4);
        flashT = 0; boatT = 0.7;
        return 'light';
      },
      update: function (dt, time) {
        if (flashT >= 0) {
          flashT += dt;
          const seq = [[0, .16], [.34, .5]];
          let v = 0;
          seq.forEach(function (s) {
            if (flashT > s[0] && flashT < s[1]) {
              const k = Math.sin((flashT - s[0]) / (s[1] - s[0]) * Math.PI);
              v = Math.max(v, k);
            }
          });
          bulb.intensity = v * 4.2;
          beam.material.opacity = v * 0.35;
          glass.material = v > 0.2 ? M('#fff6d0') : M('#f6ebc2');
          if (flashT > 1.4) { flashT = -1; bulb.intensity = 0; beam.material.opacity = 0; }
        }
        if (boatT >= 0) {
          boatT += dt;
          const seq = [[0, .16], [.34, .5]];
          let v = 0;
          seq.forEach(function (s) {
            if (boatT > s[0] && boatT < s[1]) {
              const k = Math.sin((boatT - s[0]) / (s[1] - s[0]) * Math.PI);
              v = Math.max(v, k);
            }
          });
          boat.children.forEach(function (c) {
            if (c.material && c.material.emissive) {
              c.material = c.material; // shared mats; skip
            }
          });
          boat.scale.setScalar(1 + v * 0.06);
          if (boatT > 1.1) { boatT = -1; boat.scale.setScalar(1); }
        }
        boat.position.y = 0.05 + Math.sin(time * 0.9) * 0.012;
      }
    };
    return api;
  }

  /* ========================================================= */
  const DEFS = [
    {
      id: 'gate', num: '01', key: '#gate',
      title: '秀尽学园·校门', region: '涩谷 · 秀尽学园',
      hint: '敲响铜铃，校门会打开',
      line: '怪盗团的第一夜，从一扇本不该打开的门开始。',
      story: '雨还没停。校门上的铜铃在风里晃了三天三夜，谁也没敢碰。直到那个戴面具的人抬手——铃声落下的瞬间，门自己开了。',
      note: '铜铃不是装饰。它认得每个心里有鬼的人，也认得每个想把鬼赶出去的人。',
      propLabel: '敲响铜铃', build: chGate
    },
    {
      id: 'bridge', num: '02', key: '#bridge',
      title: '涩谷·人行天桥', region: '涩谷 · 天桥与河',
      hint: '点击桥面，让缺的木板归位',
      line: '桥断了三块板，人还是照走不误。',
      story: '天桥横在涩谷川上，中间缺了三块木板。底下是黑水，上头是彩旗。没人修，因为所有人都学会了绕过去——只有怪盗选择把板子补回来。',
      note: '绕过去的人多了，桥就真的断了。补一块板，比骂一百句有用。',
      propLabel: '补上木板', build: chBridge
    },
    {
      id: 'library', num: '03', key: '#library',
      title: '美术馆·书之屋', region: '上野 · 美术馆',
      hint: '点击屋顶，让书页翻起来',
      line: '这座图书馆的屋顶，是一本摊开的书。',
      story: '上野的美术馆里长出一间图书馆，屋顶是摊开的巨书，书页在风里翻。祐介说这才是最好的画框——因为它装得下所有人的故事。',
      note: '他说艺术要留白。后来我才懂，留白是留给看的人自己填的。',
      propLabel: '让书页翻飞', build: chLibrary
    },
    {
      id: 'mill', num: '04', key: '#mill',
      title: '时钟塔·齿轮', region: '神田 · 钟塔与麦田',
      hint: '拖动风车叶片，它会转起来',
      line: '这台风车不磨面，它磨时间。',
      story: '神田的麦田中央立着一座钟塔，四片齿轮帆转一圈，镇上就少一个说谎的人。真用拳头砸过它一次，从此再没人敢拨快那座钟。',
      note: '时间是最公平的怪盗。它偷走所有人的东西，一个都不还。',
      propLabel: '拨动齿轮', build: chMill
    },
    {
      id: 'lighthouse', num: '05', key: '#lighthouse',
      title: '东京塔·夜', region: '港区 · 东京湾',
      hint: '拉下红色拉杆，灯会闪两下',
      line: '他要送的那盏灯，最后亮在了塔顶。',
      story: '海上起了雾。红白相间的塔立在礁石上，灯闪两下，远处的红帆船就回两下。这是他们约定的暗号：我还活着，别来找我。',
      note: '怪盗不点灯，怪盗只把灯举高一点。剩下的路，得你自己走。',
      propLabel: '拉下拉杆', build: chLighthouse
    }
  ];

  P.chapters = DEFS;
})(window.P5);
