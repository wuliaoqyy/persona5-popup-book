/* art.js — canvas painting: character card atlas + page map prints */
window.P5 = window.P5 || {};
(function (P) {
  const CREAM = '#fdf7e3';
  const INK = '#15110f';
  const TAU = Math.PI * 2;

  P.PAL = {
    cream: '#f3e6c4', cream2: '#ead8b4', ink: '#231a16',
    terra: '#c0654a', mustard: '#e2b03c', sage: '#94a678', pine: '#2f5347',
    night: '#1d3437', red: '#c8102e', stone: '#d9cdb2', wheat: '#dcb861',
    water: '#6f8f96', sky: '#cfd6c4'
  };

  /* =========================================================
     character cards
     ========================================================= */
  const C = {
    joker: {
      hair: '#191521', hair2: '#0b0910', skin: '#f4d5b8', mask: '#fdf7e3',
      lens: '#c8102e', coat: '#171320', coat2: '#0a080e', accent: '#c8102e',
      trim: '#efe4cb', style: 'spiky', maskType: 'domino'
    },
    crow: {
      hair: '#7a4a3a', hair2: '#523026', skin: '#f6dcc4', mask: '#c8102e',
      lens: '#fdf7e3', coat: '#f2ead2', coat2: '#d9ceb0', accent: '#c8102e',
      trim: '#e2b03c', style: 'slick', maskType: 'crow'
    },
    skull: {
      hair: '#e8c04a', hair2: '#c79d2c', skin: '#eec9a0', mask: '#1b1b21',
      lens: '#fdf7e3', coat: '#22252b', coat2: '#141419', accent: '#c8102e',
      trim: '#8d8b84', style: 'spiky2', maskType: 'skull'
    },
    fox: {
      hair: '#2b3a63', hair2: '#1c2745', skin: '#f6ddc6', mask: '#fdf7e3',
      lens: '#c8102e', coat: '#eef1f7', coat2: '#2b3a63', accent: '#2f8fb0',
      trim: '#c8102e', style: 'slick2', maskType: 'fox'
    },
    queen: {
      hair: '#3d2a1e', hair2: '#2a1c14', skin: '#f3d7c0', mask: '#22262f',
      lens: '#fdf7e3', coat: '#1a1e2e', coat2: '#0e1120', accent: '#c8102e',
      trim: '#b9bcc4', style: 'bob', maskType: 'domino2'
    },
    panther: {
      hair: '#f0d98a', hair2: '#d3b862', skin: '#f7dcc8', mask: '#141014',
      lens: '#c8102e', coat: '#c8102e', coat2: '#8e0a20', accent: '#141014',
      trim: '#fdf7e3', style: 'twin', maskType: 'cat'
    },
    mona: {
      hair: '#1a1a22', hair2: '#0d0d13', skin: '#f4ecd6', mask: '#f4ecd6',
      lens: '#f0c53c', coat: '#1a1a22', coat2: '#0e0e14', accent: '#3aa0c8',
      trim: '#fdf7e3', style: 'cathead', maskType: 'none'
    }
  };
  P.CHARS = C;

  function sticker(g, paths, pad) {
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.lineWidth = pad * 2;
    g.strokeStyle = CREAM;
    paths.forEach(function (p) { p(g); g.stroke(); g.fillStyle = CREAM; g.fill(); });
    g.restore();
  }
  function ink(g, p, w) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.lineWidth = w || 4; g.strokeStyle = INK;
    p(g); g.stroke(); g.restore();
  }

  /* ---- head ---- */
  function drawHead(g, cfg) {
    // canonical 220x220 space, origin top-left
    const faceD = 'M56,106 C56,58 78,30 110,30 C142,30 164,58 164,106 '
      + 'C164,144 140,180 110,180 C80,180 56,144 56,106 Z';
    const face = function (c) { c.beginPath(); c.moveTo(0, 0); new Path2D(faceD); };
    const facePath = function (c) {
      c.beginPath();
      c.moveTo(56, 106);
      c.bezierCurveTo(56, 58, 78, 30, 110, 30);
      c.bezierCurveTo(142, 30, 164, 58, 164, 106);
      c.bezierCurveTo(164, 144, 140, 180, 110, 180);
      c.bezierCurveTo(80, 180, 56, 144, 56, 106);
      c.closePath();
    };
    const neckPath = function (c) {
      c.beginPath();
      c.moveTo(92, 158); c.lineTo(128, 158); c.lineTo(130, 220);
      c.lineTo(90, 220); c.closePath();
    };

    const hairShapes = hairPaths(cfg);

    // neck first (behind)
    g.save();
    g.fillStyle = cfg.skin; neckPath(g); g.fill();
    g.restore();

    // sticker pass on hair + face
    sticker(g, hairShapes.concat([facePath]), 11);

    // face
    g.save();
    g.fillStyle = cfg.skin; facePath(g); g.fill();
    g.restore();

    // hair fill
    g.save();
    g.fillStyle = cfg.hair;
    hairShapes.forEach(function (p) { p(g); g.fill(); });
    g.restore();

    // hair shading strokes
    g.save();
    g.strokeStyle = cfg.hair2; g.lineWidth = 5; g.globalAlpha = .55;
    hairStr()(g); g.stroke(); g.restore();

    // mask / eyes
    if (cfg.maskType !== 'none') {
      g.save();
      maskPath(cfg.maskType)(g);
      g.fillStyle = cfg.mask; g.fill();
      g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke();
      g.restore();

      // eye holes
      g.save();
      lensPath(cfg.maskType)(g);
      g.fillStyle = '#140f16'; g.fill();
      g.restore();

      // glowing eyes
      g.save();
      g.fillStyle = cfg.lens;
      g.beginPath(); g.ellipse(89, 105, 6.5, 5.4, -.1, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(131, 105, 6.5, 5.4, .1, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath(); g.ellipse(86.5, 102, 2.4, 2.1, 0, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(128.5, 102, 2.4, 2.1, 0, 0, TAU); g.fill();
      g.restore();
    } else {
      // cat eyes
      g.save();
      g.fillStyle = cfg.lens;
      ell(g, 84, 104, 15, 15); g.fill();
      ell(g, 136, 104, 15, 15); g.fill();
      g.fillStyle = '#101014';
      ell(g, 84, 104, 6, 13); g.fill();
      ell(g, 136, 104, 6, 13); g.fill();
      g.restore();
    }

    // mouth
    g.save();
    g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath();
    if (cfg.maskType === 'none') { g.moveTo(96, 150); g.quadraticCurveTo(110, 160, 124, 150); }
    else { g.moveTo(94, 148); g.quadraticCurveTo(110, 157, 128, 143); }
    g.stroke();
    g.restore();

    // cheek accent for fox
    if (cfg.maskType === 'fox') {
      g.save(); g.strokeStyle = '#c8102e'; g.lineWidth = 3.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(150, 132); g.lineTo(160, 126); g.stroke();
      g.beginPath(); g.moveTo(150, 140); g.lineTo(158, 136); g.stroke();
      g.restore();
    }

    function hairStr() {
      return function (c) {
        c.beginPath();
        c.moveTo(78, 58);
        c.quadraticCurveTo(96, 40, 110, 62);
        c.moveTo(122, 46);
        c.quadraticCurveTo(142, 46, 150, 70);
      };
    }
  }

  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); }

  function hairPaths(cfg) {
    const st = cfg.style;
    if (st === 'cathead') {
      return [function (g) {
        g.beginPath();
        g.ellipse(110, 112, 74, 68, 0, 0, TAU);
        // ears
        g.moveTo(48, 66); g.lineTo(66, 20); g.lineTo(88, 54); g.closePath();
        g.moveTo(172, 66); g.lineTo(154, 20); g.lineTo(132, 54); g.closePath();
      }];
    }
    if (st === 'twin') {
      return [function (g) {
        g.beginPath();
        g.moveTo(44, 128);
        g.bezierCurveTo(40, 52, 72, 22, 110, 22);
        g.bezierCurveTo(148, 22, 180, 52, 176, 128);
        g.bezierCurveTo(170, 96, 160, 78, 150, 70);
        g.bezierCurveTo(140, 92, 128, 96, 110, 96);
        g.bezierCurveTo(92, 96, 80, 92, 70, 70);
        g.bezierCurveTo(60, 78, 50, 96, 44, 128);
        g.closePath();
        // twin tails
        g.moveTo(46, 104);
        g.bezierCurveTo(18, 116, 12, 168, 26, 208);
        g.bezierCurveTo(44, 196, 52, 150, 56, 118);
        g.closePath();
        g.moveTo(174, 104);
        g.bezierCurveTo(202, 116, 208, 168, 194, 208);
        g.bezierCurveTo(176, 196, 168, 150, 164, 118);
        g.closePath();
      }];
    }
    if (st === 'bob') {
      return [function (g) {
        g.beginPath();
        g.moveTo(46, 150);
        g.bezierCurveTo(40, 54, 74, 22, 110, 22);
        g.bezierCurveTo(146, 22, 180, 54, 174, 150);
        g.bezierCurveTo(176, 166, 168, 172, 158, 164);
        g.bezierCurveTo(150, 104, 148, 78, 146, 62);
        g.bezierCurveTo(132, 96, 120, 104, 110, 104);
        g.bezierCurveTo(100, 104, 88, 96, 74, 62);
        g.bezierCurveTo(72, 78, 70, 104, 62, 164);
        g.bezierCurveTo(52, 172, 44, 166, 46, 150);
        g.closePath();
      }];
    }
    // spiky variants
    const n = (st === 'spiky') ? 7 : (st === 'spiky2' ? 6 : 5);
    const len = (st === 'spiky') ? 1.34 : (st === 'spiky2' ? 1.5 : 1.22);
    const tilt = (st === 'slick' || st === 'slick2') ? -0.16 : 0;
    return [function (g) {
      g.beginPath();
      g.moveTo(52, 150);
      let a0 = Math.PI * 1.06, a1 = Math.PI * 1.94;
      const cx = 110, cy = 106, rx = 68, ry = 86;
      for (let i = 0; i <= n * 2; i++) {
        const t = i / (n * 2);
        const a = a0 + (a1 - a0) * t;
        const spike = (i % 2 === 1) ? len : 1.0;
        const r = 1 + (spike - 1) * (0.45 + 0.55 * Math.sin(t * Math.PI));
        g.lineTo(cx + Math.cos(a) * rx * r + tilt * 40, cy + Math.sin(a) * ry * r);
      }
      g.lineTo(168, 150);
      g.bezierCurveTo(160, 118, 146, 96, 132, 84);
      g.bezierCurveTo(126, 100, 118, 106, 110, 106);
      g.bezierCurveTo(102, 106, 94, 100, 88, 84);
      g.bezierCurveTo(74, 96, 60, 118, 52, 150);
      g.closePath();
    }];
  }

  function maskPath(t) {
    switch (t) {
      case 'domino': return function (g) {
        g.beginPath();
        g.moveTo(62, 92); g.lineTo(158, 92);
        g.lineTo(154, 118); g.lineTo(134, 116); g.lineTo(126, 108);
        g.lineTo(110, 116); g.lineTo(94, 108); g.lineTo(86, 116);
        g.lineTo(66, 118); g.closePath();
      };
      case 'domino2': return function (g) {
        g.beginPath();
        g.moveTo(66, 96); g.lineTo(154, 96); g.lineTo(150, 114);
        g.lineTo(130, 112); g.lineTo(110, 108); g.lineTo(90, 112);
        g.lineTo(70, 114); g.closePath();
      };
      case 'cat': return function (g) {
        g.beginPath();
        g.moveTo(58, 96); g.lineTo(162, 96); g.lineTo(158, 120);
        g.lineTo(134, 116); g.lineTo(110, 112); g.lineTo(86, 116);
        g.lineTo(62, 120); g.closePath();
        g.moveTo(56, 96); g.lineTo(44, 60); g.lineTo(80, 84); g.closePath();
        g.moveTo(164, 96); g.lineTo(176, 60); g.lineTo(140, 84); g.closePath();
      };
      case 'crow': return function (g) {
        g.beginPath();
        g.moveTo(52, 88); g.lineTo(168, 84); g.lineTo(160, 116);
        g.lineTo(132, 112); g.lineTo(110, 126); g.lineTo(88, 112);
        g.lineTo(60, 116); g.closePath();
        g.moveTo(150, 88); g.lineTo(186, 74); g.lineTo(162, 104); g.closePath();
      };
      case 'fox': return function (g) {
        g.beginPath();
        g.moveTo(58, 78); g.lineTo(110, 56); g.lineTo(162, 78);
        g.lineTo(158, 112); g.lineTo(134, 118); g.lineTo(110, 108);
        g.lineTo(86, 118); g.lineTo(62, 112); g.closePath();
        g.moveTo(58, 78); g.lineTo(44, 34); g.lineTo(82, 62); g.closePath();
        g.moveTo(162, 78); g.lineTo(176, 34); g.lineTo(138, 62); g.closePath();
      };
      case 'skull': return function (g) {
        g.beginPath();
        g.moveTo(66, 92); g.lineTo(154, 92); g.lineTo(150, 124);
        g.lineTo(70, 124); g.closePath();
      };
      default: return function (g) { g.beginPath(); };
    }
  }
  function lensPath(t) {
    switch (t) {
      case 'skull': return function (g) {
        g.beginPath();
        ell(g, 88, 107, 15, 11);
        ell(g, 132, 107, 15, 11);
      };
      case 'fox': return function (g) {
        g.beginPath();
        g.moveTo(78, 96); g.lineTo(102, 100); g.lineTo(80, 114); g.closePath();
        g.moveTo(142, 96); g.lineTo(118, 100); g.lineTo(140, 114); g.closePath();
      };
      default: return function (g) {
        g.beginPath();
        g.moveTo(72, 99); g.lineTo(104, 101); g.lineTo(101, 114); g.lineTo(74, 111); g.closePath();
        g.moveTo(148, 99); g.lineTo(116, 101); g.lineTo(119, 114); g.lineTo(146, 111); g.closePath();
      };
    }
  }

  /* ---- body ---- */
  function drawBody(g, cfg) {
    const coatD = function (c) {
      c.beginPath();
      c.moveTo(54, 34);
      c.bezierCurveTo(66, 14, 88, 6, 110, 6);
      c.bezierCurveTo(132, 6, 154, 14, 166, 34);
      c.lineTo(178, 128);
      c.lineTo(166, 236);
      c.lineTo(54, 236);
      c.lineTo(42, 128);
      c.closePath();
    };
    sticker(g, [coatD], 10);
    g.save(); g.fillStyle = cfg.coat; coatD(g); g.fill(); g.restore();

    // sleeves shading
    g.save();
    g.fillStyle = cfg.coat2; g.globalAlpha = .85;
    g.beginPath();
    g.moveTo(42, 120); g.lineTo(54, 236); g.lineTo(74, 236); g.lineTo(58, 120); g.closePath();
    g.moveTo(178, 120); g.lineTo(166, 236); g.lineTo(146, 236); g.lineTo(162, 120); g.closePath();
    g.fill(); g.globalAlpha = 1;
    g.restore();

    // shirt placket
    g.save();
    g.fillStyle = cfg.coat2;
    g.beginPath();
    g.moveTo(94, 6); g.lineTo(126, 6); g.lineTo(130, 96);
    g.lineTo(110, 118); g.lineTo(90, 96); g.closePath();
    g.fill();
    g.restore();

    // lapels
    g.save();
    g.fillStyle = cfg.trim;
    g.beginPath();
    g.moveTo(90, 8); g.lineTo(110, 56); g.lineTo(78, 30); g.closePath();
    g.moveTo(130, 8); g.lineTo(110, 56); g.lineTo(142, 30); g.closePath();
    g.fill();
    g.restore();

    // collar band
    g.save();
    g.fillStyle = cfg.accent; g.globalAlpha = .9;
    g.beginPath(); g.moveTo(92, 4); g.lineTo(128, 4); g.lineTo(126, 14); g.lineTo(94, 14); g.closePath();
    g.fill(); g.globalAlpha = 1;
    g.restore();

    // belt
    g.save(); g.fillStyle = cfg.hair2;
    g.fillRect(58, 158, 104, 13); g.restore();

    // ink seams
    g.save(); g.strokeStyle = INK; g.globalAlpha = .45; g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(94, 116); g.lineTo(94, 236);
    g.moveTo(126, 116); g.lineTo(126, 236);
    g.moveTo(78, 34); g.lineTo(110, 56); g.lineTo(142, 34);
    g.stroke(); g.restore();

    if (cfg.style === 'cathead') {
      g.save(); g.fillStyle = cfg.skin;
      g.beginPath(); g.ellipse(110, 178, 36, 56, 0, 0, TAU); g.fill(); g.restore();
      g.save(); g.fillStyle = cfg.accent;
      g.fillRect(70, 52, 80, 13);
      g.fillStyle = '#e2b03c'; g.beginPath(); g.arc(110, 64, 8, 0, TAU); g.fill();
      g.restore();
    }
  }

  /* ---- feet ---- */
  function drawFeet(g, cfg) {
    const d = function (c) {
      c.beginPath();
      c.moveTo(30, 20); c.lineTo(96, 20); c.lineTo(104, 92); c.lineTo(18, 92); c.closePath();
      c.moveTo(124, 20); c.lineTo(190, 20); c.lineTo(202, 92); c.lineTo(116, 92); c.closePath();
    };
    sticker(g, [d], 9);
    g.save(); g.fillStyle = cfg.coat2; d(g); g.fill(); g.restore();
    g.save(); g.fillStyle = cfg.trim; g.globalAlpha = .8;
    g.fillRect(18, 74, 86, 14); g.fillRect(116, 74, 86, 14);
    g.globalAlpha = 1; g.restore();
  }

  /* ---- props ---- */
  function drawProp(g, id, cfg) {
    g.save();
    g.lineJoin = 'round'; g.lineCap = 'round';
    switch (id) {
      case 'joker': // calling card
        g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 4;
        g.save(); g.translate(110, 82); g.rotate(-.14);
        g.fillRect(-64, -44, 128, 88); g.strokeRect(-64, -44, 128, 88);
        g.fillStyle = '#c8102e'; g.fillRect(-64, -44, 128, 16);
        g.fillStyle = INK; g.font = '900 30px Georgia,serif'; g.textAlign = 'center';
        g.fillText('P5', 0, 26); g.restore();
        break;
      case 'crow': // serrated blade
        g.fillStyle = '#b9bcc4'; g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.moveTo(40, 120); g.lineTo(150, 26); g.lineTo(164, 44);
        g.lineTo(56, 132); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = cfg.accent; g.fillRect(30, 110, 26, 30);
        break;
      case 'skull': // pipe
        g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round';
        g.beginPath(); g.moveTo(40, 130); g.lineTo(150, 40); g.stroke();
        g.strokeStyle = '#9aa0a6'; g.lineWidth = 7; g.stroke();
        g.fillStyle = '#c8102e'; g.beginPath(); g.arc(150, 40, 12, 0, TAU); g.fill();
        break;
      case 'fox': // katana
        g.strokeStyle = INK; g.lineWidth = 9;
        g.beginPath(); g.moveTo(34, 132); g.quadraticCurveTo(100, 96, 172, 30); g.stroke();
        g.strokeStyle = '#eef2f8'; g.lineWidth = 5; g.stroke();
        g.fillStyle = '#2b3a63'; g.fillRect(26, 122, 24, 22);
        break;
      case 'queen': // knuckle fist
        g.fillStyle = cfg.trim; g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.roundRect(64, 50, 92, 84, 14); g.fill(); g.stroke();
        g.fillStyle = '#c8102e';
        for (let i = 0; i < 3; i++) g.fillRect(76 + i * 22, 34, 12, 22);
        break;
      case 'panther': // whip
        g.strokeStyle = INK; g.lineWidth = 8;
        g.beginPath();
        g.moveTo(30, 130);
        g.bezierCurveTo(80, 40, 140, 40, 156, 110);
        g.stroke();
        g.strokeStyle = '#c8102e'; g.lineWidth = 4;
        g.stroke();
        g.fillStyle = '#141014'; g.beginPath();
        g.roundRect(20, 116, 22, 30, 6); g.fill();
        break;
      default: // mona slingshot
        g.strokeStyle = INK; g.lineWidth = 7;
        g.beginPath(); g.moveTo(90, 130); g.lineTo(90, 60);
        g.moveTo(90, 60); g.lineTo(60, 26); g.moveTo(90, 60); g.lineTo(120, 26); g.stroke();
        g.strokeStyle = '#c8102e'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(60, 26); g.lineTo(120, 26); g.stroke();
    }
    g.restore();
  }

  /* =========================================================
     atlas
     ========================================================= */
  const SLOTS = ['joker', 'crow', 'skull', 'fox', 'queen', 'panther', 'mona', 'x', 'y'];
  const CELL = 512;
  const RECT = {
    head: [16, 10, 228, 228],
    prop: [258, 14, 226, 170],
    body: [14, 246, 234, 252],
    feet: [258, 196, 226, 112]
  };

  P.buildAtlas = function () {
    const canvas = document.createElement('canvas');
    canvas.width = 1536; canvas.height = 1536;
    const g = canvas.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 1536, 1536);

    const table = {};
    SLOTS.forEach(function (id, i) {
      if (id === 'x' || id === 'y') return;
      const col = i % 3, row = Math.floor(i / 3);
      const ox = col * CELL, oy = row * CELL;
      const cfg = C[id];
      const parts = {};
      ['head', 'body', 'feet', 'prop'].forEach(function (k) {
        const r = RECT[k];
        parts[k] = { x: ox + r[0], y: oy + r[1], w: r[2], h: r[3] };
      });
      table[id] = parts;

      // head
      g.save();
      g.translate(ox + RECT.head[0], oy + RECT.head[1]);
      g.scale(RECT.head[2] / 220, RECT.head[3] / 220);
      drawHead(g, cfg);
      g.restore();

      // body
      g.save();
      g.translate(ox + RECT.body[0], oy + RECT.body[1]);
      g.scale(RECT.body[2] / 220, RECT.body[3] / 240);
      drawBody(g, cfg);
      g.restore();

      // feet
      g.save();
      g.translate(ox + RECT.feet[0], oy + RECT.feet[1]);
      g.scale(RECT.feet[2] / 220, RECT.feet[3] / 110);
      drawFeet(g, cfg);
      g.restore();

      // prop
      g.save();
      g.translate(ox + RECT.prop[0], oy + RECT.prop[1]);
      g.scale(RECT.prop[2] / 220, RECT.prop[3] / 165);
      drawProp(g, id, cfg);
      g.restore();
    });

    P.atlas = canvas;
    P.parts = table;
    return table;
  };

  P.partTexture = function (id, part) {
    const r = P.parts[id][part];
    const t = new THREE.CanvasTexture(P.atlas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(r.w / 1536, r.h / 1536);
    t.offset.set(r.x / 1536, 1 - (r.y + r.h) / 1536);
    t.anisotropy = 8;
    return t;
  };
  P.partAspect = function (id, part) {
    const r = P.parts[id][part];
    return r.w / r.h;
  };

  /* =========================================================
     page prints (hand-coloured maps)
     ========================================================= */
  const SW = 2048, SH = 1436;

  function halftone(g, x, y, w, h, color, step, r) {
    g.save();
    g.globalAlpha = 0.6;
    g.fillStyle = color;
    for (let yy = y; yy < y + h; yy += step) {
      for (let xx = x; xx < x + w; xx += step) {
        const o = ((yy / step) | 0) % 2 ? step / 2 : 0;
        g.beginPath();
        g.arc(xx + o, yy, r, 0, TAU);
        g.fill();
      }
    }
    g.restore();
  }

  function tornShape(g, cx, cy, w, h, rot, color, alpha) {
    g.save();
    g.translate(cx, cy); g.rotate(rot);
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.fillStyle = color;
    g.beginPath();
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const rr = 0.62 + Math.sin(i * 2.3) * 0.14 + Math.cos(i * 1.7) * 0.1;
      g.lineTo(Math.cos(a) * w * 0.5 * rr, Math.sin(a) * h * 0.5 * rr);
    }
    g.closePath(); g.fill();
    g.restore();
  }

  P.spreadCanvas = function (ch) {
    const canvas = document.createElement('canvas');
    const OW = 1536, OH = 1077;
    canvas.width = OW; canvas.height = OH;
    const g = canvas.getContext('2d');
    g.scale(OW / SW, OH / SH);
    const pal = ch.pal;

    // paper
    g.fillStyle = '#f3e6c4';
    g.fillRect(0, 0, SW, SH);

    // subtle fibre
    g.save();
    for (let i = 0; i < 2600; i++) {
      g.globalAlpha = Math.random() * 0.05;
      g.fillStyle = Math.random() > .5 ? '#8a6a45' : '#ffffff';
      g.fillRect(Math.random() * SW, Math.random() * SH, 2, 2);
    }
    g.restore();

    // soft region blobs
    pal.regions.forEach(function (b) {
      g.save();
      g.fillStyle = b.c;
      g.beginPath();
      g.roundRect(b.x, b.y, b.w, b.h, Math.min(b.w, b.h) * .42);
      g.fill();
      g.strokeStyle = 'rgba(88,62,38,.22)';
      g.lineWidth = 7;
      g.stroke();
      g.restore();
    });

    // halftone patch
    if (pal.dot) {
      halftone(g, pal.dot.x, pal.dot.y, pal.dot.w, pal.dot.h, pal.dot.c, 16, 4.2);
    }

    // contour lines inside regions
    g.save();
    g.strokeStyle = 'rgba(60,44,30,.16)';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(0, 300 + i * 210);
      g.bezierCurveTo(500, 240 + i * 220, 1300, 380 + i * 200, SW, 300 + i * 210);
      g.stroke();
    }
    g.restore();

    // dashed path
    g.save();
    g.strokeStyle = '#6b4a2e'; g.lineWidth = 9; g.setLineDash([16, 15]); g.lineCap = 'round';
    g.globalAlpha = .78;
    g.beginPath();
    g.moveTo(210, 1240);
    g.bezierCurveTo(520, 1100, 700, 800, 1000, 760);
    g.bezierCurveTo(1320, 720, 1500, 520, 1820, 430);
    g.stroke();
    g.restore();

    // path nodes
    g.save(); g.fillStyle = '#6b4a2e';
    [[210, 1240], [1000, 760], [1820, 430]].forEach(function (p) {
      g.beginPath(); g.arc(p[0], p[1], 10, 0, TAU); g.fill();
    });
    g.restore();

    // torn red accents (persona collage)
    tornShape(g, 110, 168, 380, 380, 0.4, '#c8102e', .62);
    tornShape(g, 1950, 1270, 460, 380, -0.3, '#c8102e', .58);
    tornShape(g, 1955, 150, 260, 260, 0.2, '#15110f', .72);

    // big plate number + region name
    g.save();
    g.translate(170, 792);
    g.rotate(-0.055);
    g.fillStyle = 'rgba(21,17,15,.62)';
    g.font = 'italic 900 64px Georgia, "Times New Roman", serif';
    g.fillText(ch.region, 0, 0);
    g.font = '700 18px Georgia, serif';
    g.fillStyle = 'rgba(21,17,15,.4)';
    g.fillText('R E G I O N', 0, -52);
    g.restore();

    // PLATE
    g.save();
    g.translate(1560, 1288);
    g.fillStyle = 'rgba(21,17,15,.8)';
    g.font = '900 26px Georgia, serif';
    const label = 'PLATE ' + ch.num;
    g.fillText(label.split('').join(' '), 0, 0);
    g.restore();

    // frame
    g.save();
    g.strokeStyle = 'rgba(90,64,42,.28)'; g.lineWidth = 3;
    g.strokeRect(52, 52, SW - 104, SH - 104);
    g.lineWidth = 1;
    g.strokeRect(66, 66, SW - 132, SH - 132);
    g.restore();

    // gutter shadow
    const gd = g.createLinearGradient(SW / 2 - 160, 0, SW / 2 + 160, 0);
    gd.addColorStop(0, 'rgba(60,40,20,0)');
    gd.addColorStop(.5, 'rgba(60,40,20,.30)');
    gd.addColorStop(1, 'rgba(60,40,20,0)');
    g.fillStyle = gd; g.fillRect(SW / 2 - 160, 0, 320, SH);

    return canvas;
  };

  P.spreadTexture = function (ch) {
    if (ch._tex) return ch._tex;
    const t = new THREE.CanvasTexture(P.spreadCanvas(ch));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    ch._tex = t;
    return t;
  };
})(window.P5);
