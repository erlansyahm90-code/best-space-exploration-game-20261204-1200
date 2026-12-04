// LASTLIGHT SURVEY — scene.js
// The Three.js world: Veyra dying at the centre, the star map of nine named
// sites on their orbit rings, Stasiun Akar, and the SV Kestrel herself.
// Nothing here knows the rules; it only draws what state.js decides.

import * as THREE from 'three';
import { SITES, STATION_AU } from './data.js';

const AU_TO_UNITS = 7;

// Deterministic starfield so screenshots are reproducible.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeLabelSprite(text, subtext, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  // Label adalah anotasi peta: selalu tergambar di atas bintang/planet di
  // belakangnya (ronde perbaikan 1 — label Stasiun Akar sempat tertutup
  // sprite Veyra). Panel DOM tetap di atas canvas, jadi ini tidak menabrak UI.
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  sprite.renderOrder = 999;
  sprite.scale.set(12, 3.7, 1);
  // Redrawable: the fuel figure in a site label follows the live fuel
  // rate (the Ion Engine lowers it), so the label never contradicts the
  // WHY panel.
  sprite.userData.redraw = (newSubtext) => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = 'rgba(4, 10, 18, 0.72)';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 506, 154);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 66);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 40px monospace';
    ctx.fillText(newSubtext, 256, 126);
    tex.needsUpdate = true;
  };
  sprite.userData.redraw(subtext);
  return sprite;
}

// Fuel for a station-to-site leg at a given rate: the leg is au − 0.6,
// because Stasiun Akar itself orbits at 0.6 AU.
function stationLegFuel(site, rate) {
  return Math.ceil((site.au - STATION_AU) * rate);
}

function buildShip() {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, metalness: 0.7, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xff8c2e, metalness: 0.5, roughness: 0.4 });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 12), accentMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 1.6;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 2.4, 12), hullMat);
  body.rotation.x = Math.PI / 2;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.1), hullMat);
  wingL.position.set(0, -0.1, -0.6);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 1.0), accentMat);
  fin.position.set(0, 0.55, -0.7);
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64; glowCanvas.height = 64;
  const g = glowCanvas.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(120, 200, 255, 1)');
  grad.addColorStop(1, 'rgba(120, 200, 255, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
  glow.scale.set(3.6, 3.6, 1);
  glow.position.z = -1.8;
  glow.name = 'engineGlow';
  ship.add(nose, body, wingL, fin, glow);
  ship.traverse((o) => { o.userData.isShipPart = true; });
  return ship;
}

export function siteWorldPosition(site) {
  const r = site.au * AU_TO_UNITS;
  return new THREE.Vector3(Math.cos(site.angle) * r, 0, Math.sin(site.angle) * r);
}

export function stationWorldPosition() {
  const r = STATION_AU * AU_TO_UNITS;
  return new THREE.Vector3(Math.cos(2.6) * r, 0, Math.sin(2.6) * r);
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060d);
  scene.fog = new THREE.FogExp2(0x04060d, 0.0016);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);

  scene.add(new THREE.AmbientLight(0x8899bb, 0.7));
  const starLight = new THREE.PointLight(0xffb36b, 900, 400, 1.6);
  scene.add(starLight);

  // Veyra: a dying star, pulsing, flaring harder as the sols run out.
  const veyra = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0xff5a1e }),
  );
  const veyraHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const x = c.getContext('2d');
      const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(255, 140, 50, 0.9)');
      gr.addColorStop(0.5, 'rgba(255, 80, 20, 0.35)');
      gr.addColorStop(1, 'rgba(255, 60, 10, 0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })(),
    transparent: true, depthWrite: false,
  }));
  veyraHalo.scale.set(34, 34, 1);
  veyra.add(veyraHalo);
  scene.add(veyra);

  // Starfield: 2,400 fixed stars, seeded.
  const rand = mulberry32(20261204);
  const starCount = 2400;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 220 + rand() * 500;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
    positions[i * 3 + 1] = r * Math.cos(ph) * 0.6;
    positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    const b = 0.35 + rand() * 0.65;
    const warm = rand() > 0.75;
    colors[i * 3] = b;
    colors[i * 3 + 1] = b * (warm ? 0.75 : 0.95);
    colors[i * 3 + 2] = b * (warm ? 0.55 : 1);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false })));

  // Orbit rings + sites.
  const siteObjects = new Map();
  const raycastTargets = [];
  for (const site of SITES) {
    const r = site.au * AU_TO_UNITS;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.12, r + 0.12, 128),
      new THREE.MeshBasicMaterial({ color: 0x2a4a6b, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    const pos = siteWorldPosition(site);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(site.size * 1.6, 32, 24),
      new THREE.MeshStandardMaterial({ color: site.color, roughness: 0.75, metalness: 0.15, emissive: site.color, emissiveIntensity: 0.18 }),
    );
    mesh.position.copy(pos);
    mesh.userData.siteId = site.id;
    const label = makeLabelSprite(site.name.toUpperCase(), `${site.au.toFixed(1)} AU · ${stationLegFuel(site, 5)} FUEL`, '#7fd4ff');
    label.position.copy(pos).add(new THREE.Vector3(0, site.size * 1.6 + 3.4, 0));
    label.userData.siteId = site.id;
    scene.add(mesh, label);
    siteObjects.set(site.id, { mesh, label, site });
    raycastTargets.push(mesh, label);
  }

  // Stasiun Akar: a ring station with a warm beacon.
  const stationPos = stationWorldPosition();
  const station = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0x9fb4cc, metalness: 0.8, roughness: 0.3 }));
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.28, 12, 48), new THREE.MeshStandardMaterial({ color: 0xffc861, metalness: 0.6, roughness: 0.35, emissive: 0xffc861, emissiveIntensity: 0.25 }));
  ringMesh.rotation.x = Math.PI / 2.4;
  const beacon = new THREE.PointLight(0xffc861, 60, 40, 1.8);
  station.add(hub, ringMesh, beacon);
  station.position.copy(stationPos);
  scene.add(station);
  const stationLabel = makeLabelSprite('STASIUN AKAR', 'RUMAH · ISI BAHAN BAKAR', '#ffc861');
  stationLabel.position.copy(stationPos).add(new THREE.Vector3(0, 5.2, 0));
  scene.add(stationLabel);

  // The SV Kestrel. (Skala 3.6 + label nama sejak v2 — veto penyerang:
  // protagonis harus TERBACA di keempat frame. Label adalah anak grup
  // kapal, skalanya dikompensasi supaya ukuran dunianya sama dengan
  // label situs, dan ia mengikuti kapal ke mana pun ia terbang.)
  const ship = buildShip();
  ship.scale.setScalar(3.6);
  const shipLabel = makeLabelSprite('SV KESTREL', 'KAPTEN MARA ILVES', '#7fd4ff');
  shipLabel.scale.set(12 / 3.6, 3.7 / 3.6, 1);
  shipLabel.position.set(0, 2.6, 0);
  ship.add(shipLabel);
  ship.position.copy(stationPos).add(new THREE.Vector3(0, 1.5, 4));
  scene.add(ship);

  // Dashed route lines: outbound (bright) and return leg (dim).
  const routeMaterial = new THREE.LineDashedMaterial({ color: 0x7fd4ff, dashSize: 1.6, gapSize: 1.1, transparent: true, opacity: 0.95 });
  const returnMaterial = new THREE.LineDashedMaterial({ color: 0xffc861, dashSize: 1.1, gapSize: 1.4, transparent: true, opacity: 0.6 });
  const routeLine = new THREE.Line(new THREE.BufferGeometry(), routeMaterial);
  const returnLine = new THREE.Line(new THREE.BufferGeometry(), returnMaterial);
  routeLine.frustumCulled = false;
  returnLine.frustumCulled = false;
  scene.add(routeLine, returnLine);

  // Expanding scan ring shown while a scan runs.
  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1, 64),
    new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.visible = false;
  scene.add(scanRing);

  // Simple orbit camera: drag to orbit, wheel to zoom.
  const cam = { theta: 0.6, phi: 1.05, radius: 95, target: new THREE.Vector3(0, 0, 6), autoDrift: true };
  // Tampilan finale: Veyra yang sekarat — lebih merah, lebih gelap, halo
  // membengkak, denyut lebih kasar (ronde perbaikan 1: di shot finale lama
  // bintang tampak sama seperti shot lain).
  let finaleLook = false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; cam.autoDrift = false; });
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    cam.theta -= (e.clientX - lastX) * 0.005;
    cam.phi = Math.max(0.35, Math.min(1.45, cam.phi - (e.clientY - lastY) * 0.004));
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.radius = Math.max(28, Math.min(190, cam.radius + e.deltaY * 0.06));
  }, { passive: false });

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function applyCamera() {
    if (cam.autoDrift) cam.theta += 0.00012;
    camera.position.set(
      cam.target.x + cam.radius * Math.sin(cam.phi) * Math.sin(cam.theta),
      cam.target.y + cam.radius * Math.cos(cam.phi),
      cam.target.z + cam.radius * Math.sin(cam.phi) * Math.cos(cam.theta),
    );
    camera.lookAt(cam.target);
  }

  function resize(width, height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  return {
    scene, camera, renderer, ship, stationPos, siteObjects,
    setRoute(fromPos, toPos, returnPos) {
      const lift = (p) => new THREE.Vector3(p.x, 1.2, p.z);
      const a = lift(fromPos);
      const b = lift(toPos);
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 6 + a.distanceTo(b) * 0.12, 0));
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      routeLine.geometry.setFromPoints(curve.getPoints(48));
      routeLine.computeLineDistances();
      routeLine.visible = true;
      if (returnPos) {
        const c = lift(returnPos);
        const mid2 = b.clone().lerp(c, 0.5).add(new THREE.Vector3(0, 5, 0));
        const curve2 = new THREE.QuadraticBezierCurve3(b, mid2, c);
        returnLine.geometry.setFromPoints(curve2.getPoints(48));
        returnLine.computeLineDistances();
        returnLine.visible = true;
      } else {
        returnLine.visible = false;
      }
    },
    clearRoute() { routeLine.visible = false; returnLine.visible = false; },
    focusOn(pos, radius = 42, dy = 0) {
      cam.target.copy(pos);
      cam.target.y += dy;
      cam.radius = radius;
      cam.autoDrift = false;
    },
    focusSystem() {
      cam.target.set(0, 0, 6);
      cam.radius = 95;
      cam.autoDrift = true;
    },
    // Komposisi shot: putar/zoom kamera ke sudut tetap (dipakai preset
    // screenshot supaya label situs tidak bertabrakan dengan panel UI).
    setView(theta, phi, radius, target) {
      cam.theta = theta;
      cam.phi = phi;
      cam.radius = radius;
      cam.target.copy(target);
      cam.autoDrift = false;
    },
    // Veyra di ambang padam (finale): lebih merah/gelap, halo membengkak.
    setFinaleLook() {
      finaleLook = true;
      veyraHalo.scale.set(48, 48, 1);
    },
    setScanRing(siteId, progress) {
      if (!siteId) { scanRing.visible = false; return; }
      const pos = siteWorldPosition(SITES.find((s) => s.id === siteId));
      const entry = siteObjects.get(siteId);
      const r = entry.site.size * 1.6 + 2 + progress * 6;
      scanRing.scale.set(r, r, 1);
      scanRing.position.set(pos.x, 0.4, pos.z);
      scanRing.material.opacity = 0.9 - progress * 0.4;
      scanRing.visible = true;
    },
    // Frame-proof helper (screenshot harness): screen-space boxes of
    // every map label plus the ship's centre, for clipping checks.
    labelBoxes() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const box = (obj, sx, sy) => {
        const p = new THREE.Vector3();
        obj.getWorldPosition(p);
        const dist = camera.position.distanceTo(p);
        p.project(camera);
        const cx = (p.x * 0.5 + 0.5) * w;
        const cy = (-p.y * 0.5 + 0.5) * h;
        const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const hw = (sx / 2) / visH * h;
        const hh = (sy / 2) / visH * h;
        return {
          cx: Math.round(cx), cy: Math.round(cy),
          x: Math.round(cx - hw), y: Math.round(cy - hh),
          right: Math.round(cx + hw), bottom: Math.round(cy + hh),
        };
      };
      const out = [];
      for (const [id, e] of siteObjects) out.push({ id, ...box(e.label, 12, 3.7) });
      out.push({ id: 'stasiun-akar', ...box(stationLabel, 12, 3.7) });
      out.push({ id: 'SV-KESTREL', ...box(shipLabel, 12, 3.7) });
      const sp = new THREE.Vector3();
      ship.getWorldPosition(sp);
      sp.project(camera);
      out.push({ id: 'ship-pos', cx: Math.round((sp.x * 0.5 + 0.5) * w), cy: Math.round((-sp.y * 0.5 + 0.5) * h) });
      return out;
    },
    pickSite(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      return hits.length > 0 ? hits[0].object.userData.siteId : null;
    },
    markSurveyed(siteId) {
      const entry = siteObjects.get(siteId);
      if (!entry) return;
      entry.mesh.material.emissiveIntensity = 0.55;
      entry.mesh.material.color.set(0x9dffb0);
    },
    updateLabels(rate) {
      for (const { label, site } of siteObjects.values()) {
        label.userData.redraw(`${site.au.toFixed(1)} AU · ${stationLegFuel(site, rate)} FUEL`);
      }
    },
    update(dt, elapsed, sol) {
      // Veyra burns hotter and faster as Sol 40 approaches.
      const urgency = Math.min(1, sol / 40);
      const dying = finaleLook ? 1 : 0;
      const pulse = 1 + Math.sin(elapsed * (1.2 + urgency * 2.4 + dying * 1.6)) * (0.04 + urgency * 0.05 + dying * 0.06);
      veyra.scale.setScalar(pulse);
      veyra.material.color.setHSL(0.045 - urgency * 0.02 - dying * 0.02, 0.95, 0.5 + Math.sin(elapsed * 2) * 0.03 - dying * 0.15);
      starLight.intensity = 900 + Math.sin(elapsed * 3) * 90 + urgency * 250 - dying * 350;
      ringMesh.rotation.z += dt * 0.4;
      station.rotation.y += dt * 0.15;
      for (const { mesh } of siteObjects.values()) mesh.rotation.y += dt * 0.1;
      const glow = ship.getObjectByName('engineGlow');
      if (glow) glow.material.opacity = 0.55 + Math.sin(elapsed * 9) * 0.25;
      applyCamera();
      renderer.render(scene, camera);
    },
    resize,
  };
}
