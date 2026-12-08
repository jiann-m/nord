// The 3D map page that runs INSIDE the WebView (phone) or the iframe (web, Chrome).
// Mapbox GL JS v3 draws the real map: the Standard style with 3D buildings and landmarks,
// real terrain and the light of the real time of day. three.js draws the game layer on top:
// the walking avatar, the coins and the finish flag.
//
// The app and the page talk with messages (JSON text):
//   app -> page  { type: 'state', ... }            what to draw (see MapState in types.ts)
//   page -> app  { type: 'ready' }                 the map has loaded
//                { type: 'pick', latitude, longitude }   the user tapped the map (pick mode)
//                { type: 'error', message }
import type { MapMode } from './types';

const MAPBOX_VERSION = '3.9.0';
const THREE_VERSION = '0.160.0';

type PageOptions = {
  token: string;
  mode: MapMode;
  center: { latitude: number; longitude: number };
};

export function buildMapPage({ token, mode, center }: PageOptions) {
  // JSON.stringify keeps the values safe inside the script; "<" is escaped so no "</script>" can end it
  const config = JSON.stringify({ token, mode, center }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link href="https://api.mapbox.com/mapbox-gl-js/v${MAPBOX_VERSION}/mapbox-gl.css" rel="stylesheet" />
<script src="https://api.mapbox.com/mapbox-gl-js/v${MAPBOX_VERSION}/mapbox-gl.js"></script>
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #0b0b0b; }
  body { font-family: -apple-system, system-ui, sans-serif; -webkit-user-select: none; user-select: none; }
  #msg { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; padding: 24px;
         color: #F2EEE3; text-align: center; font-size: 14px; background: #0b0b0b; }
  .me { width: 18px; height: 18px; border-radius: 50%; background: #38bdf8; border: 3px solid #fff;
        box-shadow: 0 0 0 0 rgba(56,189,248,.6); animation: ping 1.8s infinite; }
  .dot { width: 14px; height: 14px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.4); }
  .pin { width: 34px; height: 34px; transform: translateY(-16px); animation: drop .45s cubic-bezier(.2,1.6,.4,1); }
  .pin svg { filter: drop-shadow(0 4px 6px rgba(0,0,0,.45)); }
  @keyframes ping { 0% { box-shadow: 0 0 0 0 rgba(56,189,248,.6); } 100% { box-shadow: 0 0 0 22px rgba(56,189,248,0); } }
  @keyframes drop { from { transform: translateY(-60px); opacity: 0; } to { transform: translateY(-16px); opacity: 1; } }
  .mapboxgl-ctrl-bottom-left, .mapboxgl-ctrl-bottom-right { opacity: .7; transform: scale(.85); }
</style>
</head>
<body>
<div id="map"></div>
<div id="msg"></div>
<script type="module">
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js';

const CFG = ${config};
const WALK = CFG.mode === 'walk';
const PICK = CFG.mode === 'pick';
const PREVIEW = CFG.mode === 'preview';

// ---------- talking to the app ----------
function send(message) {
  const text = JSON.stringify(Object.assign({ nord: true }, message));
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
  else if (window.parent !== window) window.parent.postMessage(text, '*');
}
function showMessage(text) {
  const box = document.getElementById('msg');
  box.textContent = text;
  box.style.display = 'flex';
}
if (!window.mapboxgl) {
  showMessage('Could not load the map. Check the internet connection.');
  send({ type: 'error', message: 'Mapbox GL JS did not load' });
}

// ---------- the real time of day -> the map light ----------
function lightPreset() {
  const hour = new Date().getHours();
  if (hour >= 20 || hour < 5) return 'night';
  if (hour < 7) return 'dawn';
  if (hour < 17) return 'day';
  return 'dusk';
}

// ---------- the map ----------
mapboxgl.accessToken = CFG.token;
const map = new mapboxgl.Map({
  container: 'map',
  style: 'mapbox://styles/mapbox/standard',
  center: [CFG.center.longitude, CFG.center.latitude],
  zoom: WALK ? 18.4 : PICK ? 16 : 15.5,
  pitch: WALK ? 68 : 58,
  bearing: WALK ? 0 : -24,
  antialias: true,
  maxPitch: 80,
  cooperativeGestures: PREVIEW,
  attributionControl: true,
});
map.on('error', (event) => {
  const message = (event && event.error && event.error.message) || 'Map error';
  if (/access token|401|403/i.test(message)) showMessage('The Mapbox token is missing or wrong.');
  send({ type: 'error', message });
});

let state = { points: [], guide: [], routes: [], me: null, heading: null, pin: null, coins: [], focus: null };
let loaded = false;

map.on('style.load', () => {
  try {
    map.setConfigProperty('basemap', 'lightPreset', lightPreset());
    map.setConfigProperty('basemap', 'showPointOfInterestLabels', !WALK);
    map.setConfigProperty('basemap', 'showTransitLabels', false);
  } catch (e) { /* older styles have no config */ }

  // Real hills and valleys
  map.addSource('dem', { type: 'raster-dem', url: 'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize: 512, maxzoom: 14 });
  map.setTerrain({ source: 'dem', exaggeration: 1.15 });

  const empty = { type: 'FeatureCollection', features: [] };
  map.addSource('guide', { type: 'geojson', data: empty });
  map.addSource('routes', { type: 'geojson', data: empty });
  map.addSource('trail', { type: 'geojson', data: empty, lineMetrics: true });

  // The route to follow: a glowing dashed line
  map.addLayer({ id: 'guide-glow', type: 'line', source: 'guide',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#facc15', 'line-width': 14, 'line-opacity': 0.18, 'line-blur': 6, 'line-emissive-strength': 1 } });
  map.addLayer({ id: 'guide', type: 'line', source: 'guide',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#facc15', 'line-width': 5, 'line-dasharray': [0.6, 1.6], 'line-emissive-strength': 1 } });

  // Many past routes (Stats)
  map.addLayer({ id: 'routes', type: 'line', source: 'routes',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#22d3ee', 'line-width': 4, 'line-opacity': 0.85, 'line-emissive-strength': 1 } });

  // Where you went: a neon trail, blue at the start, green at you
  map.addLayer({ id: 'trail-glow', type: 'line', source: 'trail',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#22d3ee', 'line-width': 18, 'line-opacity': 0.25, 'line-blur': 8, 'line-emissive-strength': 1 } });
  map.addLayer({ id: 'trail', type: 'line', source: 'trail',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-width': 7, 'line-emissive-strength': 1,
      'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#38bdf8', 0.6, '#22d3ee', 1, '#a3e635'] } });

  map.addLayer(gameLayer);
  loaded = true;
  draw();
  send({ type: 'ready' });
});

// Pick mode: tap anywhere to choose that exact spot
map.on('click', (event) => {
  if (!PICK) return;
  send({ type: 'pick', latitude: event.lngLat.lat, longitude: event.lngLat.lng });
});

// In walk mode the camera follows you; after you move the map yourself it waits a few seconds
let lastTouch = 0;
['dragstart', 'rotatestart', 'pitchstart', 'zoomstart'].forEach((name) => {
  map.on(name, (event) => { if (event.originalEvent) lastTouch = Date.now(); });
});

// ---------- three.js: the game layer ----------
let origin = null; // the place the 3D scene is measured from
let unit = 1;      // one metre in Mercator units
function setOrigin(point) {
  origin = mapboxgl.MercatorCoordinate.fromLngLat([point.longitude, point.latitude], 0);
  unit = origin.meterInMercatorCoordinateUnits();
}
// GPS point -> metres east (x), north (y) and up (z) from the origin, standing on the terrain
function local(lng, lat) {
  const m = mapboxgl.MercatorCoordinate.fromLngLat([lng, lat], 0);
  const ground = map.queryTerrainElevation([lng, lat]) || 0;
  return new THREE.Vector3((m.x - origin.x) / unit, (origin.y - m.y) / unit, ground);
}

const scene = new THREE.Scene();
const camera = new THREE.Camera();
scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(40, -60, 120);
scene.add(sun);

// The avatar: a runner made of simple shapes. Standing up = +z (the map's "up").
function part(geometry, color, x, y, z) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1 }));
  mesh.position.set(x, y, z);
  return mesh;
}
function limb(length, radius, color) {
  const pivot = new THREE.Group();
  const bone = part(new THREE.CapsuleGeometry(radius, length, 6, 12), color, 0, 0, -length / 2);
  bone.rotation.x = Math.PI / 2;
  pivot.add(bone);
  return pivot;
}
const avatar = new THREE.Group();
const body = new THREE.Group();
avatar.add(body);
const torso = part(new THREE.CapsuleGeometry(0.32, 0.7, 6, 16), 0x22d3ee, 0, 0, 1.25);
torso.rotation.x = Math.PI / 2;
body.add(torso);
body.add(part(new THREE.SphereGeometry(0.27, 24, 16), 0xfde68a, 0, 0, 2.0));
body.add(part(new THREE.SphereGeometry(0.29, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), 0x0f172a, 0, 0, 2.05)); // cap
const legL = limb(0.75, 0.13, 0x1e293b); legL.position.set(-0.16, 0, 0.85); body.add(legL);
const legR = limb(0.75, 0.13, 0x1e293b); legR.position.set(0.16, 0, 0.85); body.add(legR);
const armL = limb(0.6, 0.1, 0x22d3ee); armL.position.set(-0.42, 0, 1.55); body.add(armL);
const armR = limb(0.6, 0.1, 0x22d3ee); armR.position.set(0.42, 0, 1.55); body.add(armR);
// The glowing ring under the avatar and the arrow that shows where you face
const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 48),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
ring.position.z = 0.05;
avatar.add(ring);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 3),
  new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 }));
arrow.position.set(0, 2.0, 0.08);
avatar.add(arrow);
avatar.scale.setScalar(WALK ? 5.5 : 4);
avatar.visible = false;
scene.add(avatar);

// The finish flag with a beam of light you can see from far away
const flag = new THREE.Group();
flag.add(part(new THREE.CylinderGeometry(0.12, 0.12, 6, 12), 0xe2e8f0, 0, 0, 3).rotateX(Math.PI / 2));
const cloth = part(new THREE.PlaneGeometry(2.4, 1.5, 12, 4), 0xef4444, 1.2, 0, 5.2);
cloth.rotation.x = Math.PI / 2;
cloth.material.side = THREE.DoubleSide;
flag.add(cloth);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 120, 24, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
beam.rotation.x = Math.PI / 2;
beam.position.z = 60;
flag.add(beam);
flag.scale.setScalar(2.2);
flag.visible = false;
scene.add(flag);

// The coins: spinning gold discs. Collected ones fly up and fade.
const coinGeometry = new THREE.CylinderGeometry(2.2, 2.2, 0.45, 40);
const coinMaterial = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25, emissive: 0x7c5800, emissiveIntensity: 0.6 });
const coins = new Map(); // id -> mesh
const bursts = [];
function syncCoins(list) {
  const keep = new Set(list.map((coin) => coin.id));
  coins.forEach((mesh, id) => {
    if (keep.has(id)) return;
    coins.delete(id);
    mesh.material = coinMaterial.clone();
    mesh.material.transparent = true;
    bursts.push({ mesh, born: performance.now() });
  });
  list.forEach((coin) => {
    if (coins.has(coin.id)) return;
    const mesh = new THREE.Mesh(coinGeometry, coinMaterial);
    mesh.userData = { lng: coin.longitude, lat: coin.latitude, phase: Math.random() * 6 };
    coins.set(coin.id, mesh);
    scene.add(mesh);
  });
}

const gameLayer = {
  id: 'nord-game',
  type: 'custom',
  renderingMode: '3d',
  onAdd(mapInstance, gl) {
    this.renderer = new THREE.WebGLRenderer({ canvas: mapInstance.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false;
  },
  render(gl, matrix) {
    if (!origin) return;
    const scale = new THREE.Matrix4()
      .makeTranslation(origin.x, origin.y, origin.z)
      .scale(new THREE.Vector3(unit, -unit, unit));
    camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix).multiply(scale);
    this.renderer.resetState();
    this.renderer.render(scene, camera);
  },
};

// ---------- animation: smooth movement between GPS points ----------
let shown = null;   // where the avatar is drawn now (lng/lat), slides towards state.me
let facing = 0;     // where the avatar faces now (degrees), turns towards state.heading
let camBearing = 0;
let lastFrame = performance.now();
function turn(from, to, amount) {
  const diff = ((to - from + 540) % 360) - 180;
  return from + diff * amount;
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = now / 1000;

  if (loaded && origin) {
    // Avatar
    if (state.me) {
      if (!shown) shown = { lng: state.me.longitude, lat: state.me.latitude };
      const before = { lng: shown.lng, lat: shown.lat };
      const k = Math.min(1, dt * 2.5);
      shown.lng += (state.me.longitude - shown.lng) * k;
      shown.lat += (state.me.latitude - shown.lat) * k;
      const moving = Math.abs(shown.lng - before.lng) + Math.abs(shown.lat - before.lat) > 1e-8;
      if (state.heading !== null) facing = turn(facing, state.heading, Math.min(1, dt * 4));

      avatar.visible = WALK;
      avatar.position.copy(local(shown.lng, shown.lat));
      avatar.rotation.z = -facing * Math.PI / 180;
      const swing = moving || WALK ? Math.sin(t * 9) * 0.7 : 0;
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
      body.position.z = Math.abs(Math.sin(t * 9)) * 0.12;
      ring.scale.setScalar(1 + (t % 1.6) * 0.5);
      ring.material.opacity = 0.7 * (1 - (t % 1.6) / 1.6);

      // The follow camera: behind you, looking where you go
      if (WALK && Date.now() - lastTouch > 6000) {
        camBearing = turn(camBearing, facing, Math.min(1, dt * 1.5));
        map.jumpTo({ center: [shown.lng, shown.lat], bearing: camBearing });
      }
      if (meMarker) meMarker.setLngLat([shown.lng, shown.lat]);
    }

    // Coins spin and float
    coins.forEach((mesh) => {
      const p = local(mesh.userData.lng, mesh.userData.lat);
      mesh.position.set(p.x, p.y, p.z + 3 + Math.sin(t * 2 + mesh.userData.phase) * 0.6);
      mesh.rotation.set(Math.PI / 2, t * 2.4 + mesh.userData.phase, 0);
    });
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      const age = (now - b.born) / 700;
      if (age >= 1) { scene.remove(b.mesh); bursts.splice(i, 1); continue; }
      b.mesh.position.z += dt * 30;
      b.mesh.scale.setScalar(1 + age * 1.5);
      b.mesh.rotation.y += dt * 20;
      b.mesh.material.opacity = 1 - age;
    }

    // Flag waves, beam pulses
    if (flag.visible) {
      cloth.rotation.y = Math.sin(t * 3) * 0.25;
      beam.material.opacity = 0.12 + Math.sin(t * 2) * 0.06;
    }

    // Preview: a slow fly-around until the user touches the map
    if (PREVIEW && Date.now() - lastTouch > 4000 && !map.isMoving()) {
      map.setBearing(map.getBearing() + dt * 3);
    }
    map.triggerRepaint();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- drawing the state from the app ----------
let meMarker = null;
let pinMarker = null;
let startMarker = null;
let endMarker = null;
let fittedKey = '';
let focusKey = '';

function line(points) {
  return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points.map((p) => [p.longitude, p.latitude]) } };
}
function collection(lines) {
  return { type: 'FeatureCollection', features: lines.filter((l) => l.length > 1).map(line) };
}
function dotMarker(color) {
  const el = document.createElement('div');
  el.className = 'dot';
  el.style.background = color;
  return el;
}
function pinElement() {
  const el = document.createElement('div');
  el.className = 'pin';
  el.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path fill="#ef4444" stroke="#fff" stroke-width="1.5" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>';
  return el;
}

function fitTo(points) {
  if (points.length === 0) return;
  const bounds = new mapboxgl.LngLatBounds();
  points.forEach((p) => bounds.extend([p.longitude, p.latitude]));
  map.fitBounds(bounds, { padding: 50, pitch: 58, bearing: map.getBearing(), maxZoom: 17, duration: 1600 });
}

function draw() {
  if (!loaded) return;
  const first = state.me || state.points[0] || state.guide[0] || (state.routes[0] && state.routes[0][0]) || state.pin;
  if (!origin && first) setOrigin(first);

  map.getSource('guide').setData(collection([state.guide]));
  map.getSource('routes').setData(collection(state.routes));
  map.getSource('trail').setData(collection([state.points]));
  syncCoins(state.coins);

  // You (pick and preview modes use a dot; walk mode uses the 3D avatar)
  if (state.me && !WALK) {
    if (!meMarker) { const el = document.createElement('div'); el.className = 'me'; meMarker = new mapboxgl.Marker({ element: el }).setLngLat([state.me.longitude, state.me.latitude]).addTo(map); }
  }

  // The chosen place
  if (state.pin) {
    const at = [state.pin.longitude, state.pin.latitude];
    if (WALK) { flag.visible = !!origin; if (origin) flag.position.copy(local(at[0], at[1])); }
    else if (!pinMarker) pinMarker = new mapboxgl.Marker({ element: pinElement(), anchor: 'bottom' }).setLngLat(at).addTo(map);
    else pinMarker.setLngLat(at);
  } else {
    flag.visible = false;
    if (pinMarker) { pinMarker.remove(); pinMarker = null; }
  }

  // Start and finish of a finished route
  if (!WALK && state.points.length > 1) {
    const s = state.points[0];
    const e = state.points[state.points.length - 1];
    if (!startMarker) startMarker = new mapboxgl.Marker({ element: dotMarker('#22c55e') }).setLngLat([s.longitude, s.latitude]).addTo(map);
    if (!endMarker) endMarker = new mapboxgl.Marker({ element: dotMarker('#ef4444') }).setLngLat([e.longitude, e.latitude]).addTo(map);
  }

  // Fly to a place the user searched for
  if (state.focus) {
    const key = state.focus.latitude + ',' + state.focus.longitude;
    if (key !== focusKey) {
      focusKey = key;
      map.flyTo({ center: [state.focus.longitude, state.focus.latitude], zoom: 17.2, pitch: 62, duration: 2200, essential: true });
      return;
    }
  }

  // Fit the camera around what there is to see (once per new set of lines)
  if (!WALK) {
    const all = state.points.concat(state.guide).concat([].concat.apply([], state.routes));
    if (state.me) all.push(state.me);
    if (state.pin) all.push(state.pin);
    const key = all.length + ':' + (all[0] ? all[0].latitude : '');
    if (all.length > 0 && key !== fittedKey) { fittedKey = key; fitTo(all); }
  } else if (state.me && !shown) {
    map.jumpTo({ center: [state.me.longitude, state.me.latitude] });
  }
}

function receive(message) {
  if (!message || message.type !== 'state') return;
  state = Object.assign(state, message.state);
  draw();
}
window.nordReceive = receive; // the phone calls this
window.addEventListener('message', (event) => {   // the web page sends this
  if (typeof event.data !== 'string') return;
  try { const data = JSON.parse(event.data); if (data.nord) receive(data); } catch (e) { /* not ours */ }
});
</script>
</body>
</html>`;
}