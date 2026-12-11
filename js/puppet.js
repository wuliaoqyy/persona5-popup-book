/* puppet.js — rig cut-card characters from the atlas */
window.P5 = window.P5 || {};
(function (P) {
  const CARD_MAT = {};
  function cardMat(tex) {
    return new THREE.MeshStandardMaterial({
      map: tex, transparent: true, alphaTest: 0.35,
      roughness: 0.96, metalness: 0, side: THREE.DoubleSide
    });
  }
  function card(id, part, h) {
    const aspect = P.partAspect(id, part);
    const w = h * aspect;
    const geo = new THREE.PlaneGeometry(w, h);
    const m = new THREE.Mesh(geo, cardMat(P.partTexture(id, part)));
    m.userData.w = w; m.userData.h = h;
    return m;
  }

  /**
   * Build a paper puppet.
   * @param {string} id character key
   * @param {number} h  total height in world units
   */
  P.makePuppet = function (id, h) {
    const root = new THREE.Group();
    const bob = new THREE.Group();
    root.add(bob);

    const headH = h * 0.34;
    const bodyH = h * 0.50;
    const feetH = h * 0.135;
    const propH = h * 0.30;

    // feet
    const feet = card(id, 'feet', feetH);
    feet.position.set(0, feetH / 2, 0.001);
    bob.add(feet);

    // body
    const body = card(id, 'body', bodyH);
    body.position.set(0, feetH * 0.55 + bodyH / 2, 0.003);
    bob.add(body);

    // head pivot at neck
    const headPivot = new THREE.Group();
    headPivot.position.set(0, feetH * 0.55 + bodyH * 0.96, 0.006);
    bob.add(headPivot);
    const head = card(id, 'head', headH);
    head.position.set(0, headH * 0.46, 0);
    headPivot.add(head);

    // prop near the right hand
    const prop = card(id, 'prop', h * 0.235);
    prop.position.set(h * 0.185, feetH * 0.55 + bodyH * 0.34, 0.008);
    prop.rotation.z = -0.1;
    bob.add(prop);

    // contact shadow
    const shGeo = new THREE.CircleGeometry(1, 18);
    const shMat = new THREE.MeshBasicMaterial({
      color: 0x241810, transparent: true, opacity: 0.16, depthWrite: false
    });
    const shadow = new THREE.Mesh(shGeo, shMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.004, 0.1);
    shadow.scale.set(h * 0.30, h * 0.17, 1);
    root.add(shadow);

    // rig state
    const st = {
      seed: Math.random() * 10,
      amp: 1,
      t: 0,
      baseY: 0,
      idle: Math.random() * TAU()
    };
    function TAU() { return Math.PI * 2; }

    root.userData = {
      id: id,
      parts: { head: head, body: body, feet: feet, prop: prop, headPivot: headPivot, shadow: shadow },
      st: st,
      setAmp: function (a) { st.amp = a; },
      update: function (dt, time) {
        st.t += dt;
        const s = st.seed;
        const a = st.amp;
        const br = Math.sin(time * 1.6 + s) * 0.014 * a;
        bob.position.y = br;
        bob.rotation.z = Math.sin(time * 0.9 + s) * 0.016 * a;
        if (headPivot) {
          headPivot.rotation.z = Math.sin(time * 1.2 + s * 2) * 0.055 * a;
          headPivot.rotation.y = Math.sin(time * 0.7 + s) * 0.16 * a;
        }
        feet.rotation.z = Math.sin(time * 2.1 + s * 3) * 0.05 * a;
        feet.position.x = Math.sin(time * 2.1 + s * 3) * 0.012 * a;
        prop.rotation.z = -0.12 + Math.sin(time * 1.4 + s * 1.7) * 0.06 * a;
        // shadow follows the bob
        const k = 1 - Math.abs(br) * 8;
        shadow.material.opacity = 0.24 * k;
      }
    };
    return root;
  };
})(window.P5);
