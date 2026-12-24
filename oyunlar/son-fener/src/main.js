import * as THREE from 'three';
import { World, G } from './world.js';
import { Post } from './post.js';
import { Player } from './player.js';
import { UI } from './ui.js';
import { Game } from './game.js';
const $ = s => document.querySelector(s), base = 'assets/', V = (x, y, z) => new THREE.Vector3(x, y, z);
const coarse = matchMedia('(pointer:coarse)').matches; if (coarse) document.body.classList.add('touch');
const Q = { low: { name: 'low', texSize: 512, lmSize: 1024, aniso: 2, shadow: 512, env: 64, msaa: 0, ao: false, volSteps: 8, volScale: 5, pr: 1.0, ext: 'low', px: 1.0 }, mid: { name: 'mid', texSize: 1024, lmSize: 2048, aniso: 4, shadow: 1024, env: 128, msaa: 2, ao: true, volSteps: 14, volScale: 4, pr: 1.25, ext: 'mid', px: 2.1 }, high: { name: 'high', texSize: 1024, lmSize: 2048, aniso: 8, shadow: 2048, env: 256, msaa: 4, ao: true, volSteps: 22, volScale: 3, pr: 1.6, ext: 'high', px: 3.4 } };
const names = { low: 'Düşük', mid: 'Orta', high: 'Yüksek' }; const guess = () => { if (coarse) return 'low'; try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /RTX|GTX 1[06]|RX [5-9]\d|Radeon Pro|Apple M[2-9]|Apple M1 (Pro|Max)|Arc/i.test(n) ? 'high' : /SwiftShader|llvmpipe|Basic Render/i.test(n) ? 'low' : 'mid'; } catch { return 'mid'; } }; // discrete GPUs start on the top preset
let qn; try { qn = localStorage.getItem('sonfener_q') || guess(); } catch { qn = guess(); } const hashQ = /^#q-(low|mid|high)$/.exec(location.hash); if (hashQ) qn = hashQ[1]; const q = Q[qn] || Q.mid;
const canvas = $('#c'), ui = new UI(); let r;
const fail = m => { $('#load').textContent = m; };
try { r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch { fail('Bu tarayıcıda WebGL2 açılamadı. Güncel Chrome, Edge veya Safari ile dene.'); throw 0; }
r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = q.shadow > 0; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = true; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, .03, 3000); cam.rotation.order = 'YXZ'; const post = new Post(r, q); let scale = 1;
const size = () => { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, q.pr, Math.sqrt(q.px * 1e6 / (w * h))) * scale; r.setPixelRatio(1); r.setSize(Math.round(w * pr), Math.round(h * pr), false); post.size(Math.round(w * pr), Math.round(h * pr)); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
const world = new World(r, scene, cam, q, base), player = new Player(cam, canvas); let game, ext, audio;
const nullAudio = { unlock: async () => {}, preload: async () => {}, play: () => null, loop: () => null, voice: () => ({ duration: 4 }), music() {}, setSpace() {}, setListener() {}, step() {}, setMaster() {} };
(async () => {
  let pw = 0, pe = 0; const prog = () => { $('#bar i').style.width = Math.round((pw * .7 + pe * .3) * 100) + '%'; };
  try {
    const am = await import('./audio.js').catch(e => (console.warn('audio', e), null)); audio = am ? new am.AudioSys(base + 'audio/') : nullAudio;
    await world.load(p => { pw = p; prog(); }); $('#load').textContent = 'Fırtına yaklaşıyor…';
    const em = await import('./exterior.js'); const REEFS = em.REEFS || [{ x: 150, z: -190 }, { x: 10, z: -240 }, { x: -150, z: -190 }];
    const had = new Set(scene.children); ext = await em.createExterior({ THREE, scene, renderer: r, camera: cam, quality: q.ext, assets: base, mats: null, shared: G }); const xg = new THREE.Group(); for (const o of [...scene.children]) if (!had.has(o) && o.isGroup) { scene.remove(o); xg.add(o); } scene.add(xg); pe = .7; prog(); player.ground = (x, z) => ext.heightAt(x, z);
    game = new Game({ w: world, p: player, ui, a: audio, ext, post, cam, scene }); game.extGroup = xg; game.reefs = [...REEFS].sort((a, b) => b.x - a.x).slice(0, 3); game.waveH = em.waveHeight ? (x, z, t) => em.waveHeight(x, z, t) : null; game.fov = 66;
    await loadShip(em); pe = .85; prog(); window.__g = { game, world, player, post, ext, cam, r, scene, audio, ui, G, q, step: frame, perf, tune, setPaused: v => paused = v, go: () => { started = true; document.body.classList.add('play'); game.started = true; world.L.main = 0; world.T.main = 0; } };
    game.prep();
    world.L.moon = 1; world.update(0.016, 1, true); world.probe('ext', -4.6, 2.5, 9); world.probe('house', -6.9, 1.5, .9); world.probe('tower', 1.3, 2.4, .8); world.probe('cellar', -12.2, -2.2, -9); await game.load4(base); world.setK('ext'); await warm(); game.hide4(); pe = 1; prog(); ready();
  } catch (e) { console.error(e); fail('Yüklenirken bir sorun oldu: ' + (e?.message || e) + '. Sayfayı yenile.'); }
})();
async function loadShip(em) {
  try { const { GLTFLoader } = await import('../vendor/jsm/loaders/GLTFLoader.js'); const { MeshoptDecoder } = await import('../vendor/jsm/libs/meshopt_decoder.module.js'); const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const g = await L.loadAsync(base + 'models/ship.glb'); const jobs = []; g.scene.traverse(o => { if (o.isMesh) jobs.push(world.lib.get(o.material.name, world.z.ext, false).then(m => { o.material = m; if (m.isMeshBasicMaterial) { o.material = m.clone(); o.material.color.multiplyScalar(/nav|mast/.test(o.userData.name || o.parent?.userData.name || '') ? 3 : .55); } else if (m.isMeshStandardMaterial) { const d = world.lib.json.mats?.[m.name] || {}; const sm = new THREE.MeshStandardMaterial({ map: m.name.startsWith('img:') ? m.map : null, color: m.name.startsWith('img:') ? '#ffffff' : (d.a || d.color || '#555'), roughness: .62, metalness: 0 }); em.extPatch(sm, { key: 'ship' }); o.material = sm; } o.castShadow = o.receiveShadow = false; o.frustumCulled = false; })); }); await Promise.all(jobs); g.scene.visible = false; scene.add(g.scene); game.ship = g.scene; } catch (e) { console.warn('ship', e); }
}
// everything is drawn once behind the loading screen, so no shader or texture is prepared in the middle of play
async function warm() {
  const vis = [], cul = []; scene.traverse(o => { if (!o.visible) { vis.push(o); o.visible = true; } if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } });
  const p = cam.position.clone(), q0 = cam.quaternion.clone(), t = world.torch, f = post.fin.uniforms; cam.position.set(-6.5, 1.6, 1); cam.lookAt(-9, 1.5, 0); cam.updateMatrixWorld(); t.position.copy(cam.position); t.target.position.set(-9, 1.5, 0); t.target.updateMatrixWorld(); t.intensity = 40; world.bounce.intensity = .3; post.size(320, 180); f.dofK.value = .3; f.wetL.value = 1;
  try { r.setRenderTarget(post.scene); await Promise.race([r.compileAsync(scene, cam), new Promise(res => setTimeout(res, 25000))]); r.setRenderTarget(null); for (const k of [0, 1]) { r.shadowMap.needsUpdate = true; post.render(scene, cam, k); await new Promise(res => setTimeout(res, 0)); } } catch (e) { console.warn('warm', e); }
  r.setRenderTarget(null); f.dofK.value = f.wetL.value = 0; t.intensity = world.bounce.intensity = 0; vis.forEach(o => { o.visible = false; }); cul.forEach(o => { o.frustumCulled = true; }); cam.position.copy(p); cam.quaternion.copy(q0); size();
}
let started = false, menuT = 0;
function ready() {
  $('#loading').style.display = 'none'; const go = $('#go'); go.hidden = false; go.style.display = ''; $('#qual').textContent = 'Grafik: ' + names[q.name]; let sv = null; try { sv = JSON.parse(localStorage.getItem('sonfener1')); } catch {} if (sv?.S) $('#cont').hidden = false; ui.fade(0, 2.5);
  $('#start').onclick = () => begin(null); $('#cont').onclick = () => begin(sv); $('#qual').onclick = () => { const o = ['low', 'mid', 'high'], n = o[(o.indexOf(q.name) + 1) % 3]; try { localStorage.setItem('sonfener_q', n); } catch {} location.reload(); };
  try { if (sessionStorage.getItem('sonfener_go') === 'choice' && sv) { sessionStorage.removeItem('sonfener_go'); $('#cont').textContent = 'Seçime dön'; } } catch {}
  canvas.addEventListener('contextmenu', e => e.preventDefault()); r.setAnimationLoop(loop);
}
const SFX = ['rain_out', 'rain_roof', 'wind_out', 'wind_in', 'sea', 'stove', 'radio_static', 'tower_wind', 'thunder1', 'thunder2', 'thunder3', 'step_wood1', 'step_wood2', 'step_wood3', 'step_wood4', 'step_stone1', 'step_stone2', 'step_stone3', 'step_stone4', 'step_grass1', 'step_grass2', 'step_grass3', 'step_grass4', 'step_iron1', 'step_iron2', 'step_iron3', 'step_iron4', 'door_locked', 'door_heavy', 'key_pick', 'key_turn', 'match_strike', 'lamp_light', 'tape_click', 'paper', 'mus_explore', 'y1', 'knock3', 'step_wet1', 'step_wet2', 'step_wet3', 'step_wet4'];
async function begin(sv) {
  if (started) return; started = true; audio.unlock?.(); if (!coarse) player.lock(); await ui.fade(1, 1.2); $('#menu').classList.add('off'); $('#menu').inert = true; await Promise.race([audio.preload?.(SFX) ?? 0, new Promise(r => setTimeout(r, 9000))]); audio.preload?.(['generator_loop', 'gen_start', 'gen_fail', 'pour_fuel', 'breaker_on', 'breaker_wrong', 'dial_tick', 'c1', 'c2', 'c3', 'mus_tension', 'wheel_tick', 'lock_open', 'bulb_fit', 'crank', 'knife_switch', 'lamp_ignite', 'lens_turn', 'c4', 'k1', 'ship_horn_far', 'ship_horn_near', 'hull_scrape', 'y2', 'mus_reveal', 'heartbeat', 'c5', 'c6', 'mus_end_a', 'mus_end_b', 'fade_whoosh', 'ui_soft', 'clock_tick', 'sting', 'scream', 'growl', 'swell', 'breath', 'mus_dread', 'c7', 'cellar', 'hatch_open', 'step_water1', 'step_water2', 'step_water3', 'step_water4', 'drip1', 'drip2', 'drip3', 'y3', 'k2', 'k3', 'k4', 'k5', 'valve', 'water_rise', 'c8']);
  audio.setSpace?.('out', 1.5); game.started = true; document.body.classList.add('play'); ui.fadeColor('#000');
  if (sv) { game.restore(sv); await ui.fade(0, 2); player.enabled = true; return; }
  player.pos.set(-4.6, 0, 32); player.pos.y = player.smY = player.groundY = ext.heightAt(-4.6, 32); player.yaw = 0; player.pitch = .03; world.nextL = 6; await ui.titleCard('Kırlangıç Burnu, Karadeniz', '14 Aralık 2026\nDedemin cenazesinden dokuz gün sonra', 5); ui.fade(0, 3.5); await new Promise(r => setTimeout(r, 1200)); player.enabled = true; ui.objective('Fener evine git'); setTimeout(() => { if (!world.torchOn) ui.toast(coarse ? 'Karanlıksa el fenerini aç' : 'El feneri: F'); }, 6000);
}
world.onThunder = near => { const d = near > .75 ? .35 : near > .4 ? 1.4 : 3; if (started) audio.play(near > .75 ? 'thunder1' : near > .4 ? 'thunder2' : 'thunder3', { delay: d, vol: .55 + near * .45 }); };
let bright = 1.1; { const b = $('#bri'); try { bright = +(localStorage.getItem('sonfener_bri') || 1.1); } catch {} b.value = bright; b.oninput = () => { bright = +b.value; if (paused) frame(0); try { localStorage.setItem('sonfener_bri', b.value); } catch {} }; }
// Esc releases the mouse: pause, unless a scene is playing or a close-up is open
{ const P = $('#pause'), sn = $('#sens'); let had = false; try { sn.value = localStorage.getItem('sonfener_sens') || 1; } catch {} player.sens = +sn.value; sn.oninput = () => { player.sens = +sn.value; try { localStorage.setItem('sonfener_sens', sn.value); } catch {} };
  player.onLock = l => { if (l) { had = true; return; } if (had && started && !document.hidden && !coarse && (ui.docClose || game?.station && !game.station.lock) && !ui.choosing && !game.busy) { player.onBack(); ui.toast('Devam etmek için oyuna tıkla', 3); return; } if (!had || !started || !game?.started || !player.enabled || game.busy || game.station || game.ending || ui.docClose || ui.choosing || document.hidden) return; paused = true; audio?.suspend?.(); P.classList.add('on'); $('#resume').focus(); };
  $('#resume').onclick = () => { P.classList.remove('on'); paused = false; last = performance.now(); audio?.resume?.(); player.lock(); }; }
player.wantLock = () => { if (started && !coarse && !ui.docClose && !ui.choosing) player.lock(); };
$('#doc').addEventListener('click', () => ui.docClose?.()); $('#back').onclick = () => game?.leave(); $('#lamp').onclick = () => game?.torch(); { const u = $('#use'); const d = e => { e.preventDefault(); if (game?.ui.docClose) return; if (game?.station) game.station.use?.(); else game?.useDown(true); }; u.addEventListener('pointerdown', d); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => u.addEventListener(n, () => game?.useDown(false))); }
{ const s = $('#stick'), k = s.querySelector('i'); let id = null; const mv = e => { if (e.pointerId !== id) return; const b = s.getBoundingClientRect(); let x = (e.clientX - b.left - 64) / 46, y = (e.clientY - b.top - 64) / 46; const l = Math.hypot(x, y); player.runT = l > 1.5; if (l > 1) { x /= l; y /= l; } player.move.x = x; player.move.y = -y; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; const up = e => { if (e.pointerId !== id) return; id = null; player.move.x = player.move.y = 0; player.runT = false; k.style.transform = ''; }; s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', mv); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); }
document.addEventListener('visibilitychange', () => { document.hidden ? audio?.suspend?.() : started && audio?.resume?.(); });
let last = 0, T = 0, paused = false, raw = 16; const beam = { on: false, pos: V(0, 14.75, 0), dir: V(1, 0, 0), intensity: 0 };
// the picture gets lighter in small steps when frames are late; it never climbs back in play, so it cannot swing to and fro
const perf = { n: 0, buf: [], slow: 0, flat: 0, m: 0, steps: [] };
{ const sc = k => () => { scale = k; size(); }, st = perf.steps; if (q.msaa > 2) st.push(() => { q.msaa = 2; size(); }); st.push(sc(.86), () => { world.shEvery = 2; post.offAO = q.name !== 'high'; }, () => { game.thin?.(.55); q.msaa = 0; size(); }, sc(.72), () => { post.offAO = true; game.thin?.(.3); }, sc(.6), sc(.5)); }
function tune(ms) {
  if (document.hidden) return; perf.buf.push(ms); if (perf.buf.length < 45) return; const b = perf.buf.sort((x, y) => x - y), m = b[22]; perf.buf = []; if (m > 21.5) perf.slow++; else perf.slow = Math.max(0, perf.slow - 1);
  if (perf.slow > (m > 34 ? 0 : 1) && perf.n < perf.steps.length) { if (perf.n && m > perf.m * .96) { if (++perf.flat > 2) { perf.n = 99; return; } } else perf.flat = 0; perf.m = m; perf.steps[perf.n++](); perf.slow = 0; }
}
function loop(now) { if (paused) return; raw = Math.max(0, now - last); const dt = Math.min(.05, raw / 1000 || .016); last = now; if (raw < 1000) tune(raw); frame(dt); }
function frame(dt, render = true) {
  T += dt; const inMenu = !started || !game.started;
  if (inMenu) { menuT += dt; const a = -.12 + Math.sin(menuT * .05) * .1; cam.fov = 46; cam.updateProjectionMatrix(); cam.position.set(-13.5 + Math.sin(menuT * .07) * .8, ext.heightAt(-13, 22) + 1.9, 23); cam.lookAt(-1.5 + a * 3, 7.8, -2); world.T.main = world.L.main = .9; game.beamYaw += dt * .3; player.where = Player.prototype.where; }
  else { if (!game._m) { game._m = 1; cam.fov = 66; cam.updateProjectionMatrix(); world.T.main = game.S.lamp ? 1 : 0; world.L.main = 0; } player.update(dt, raw / 1000); }
  if (game.started) game.update(dt, T); else game.parts(dt, T); cam.updateMatrixWorld();
  const where = inMenu || game.guiding ? 'out' : player.where(cam.position); const outside = where === 'out'; world.update(dt, T, outside); if (inMenu) game.ex = 1.5;
  beam.on = world.L.main > .05; beam.intensity = world.L.main; beam.dir.set(Math.cos(game.beamYaw), -.026, Math.sin(game.beamYaw)).normalize(); game.storm = (game.storm ?? 1) + ((game.stormT ?? 1) - (game.storm ?? 1)) * Math.min(1, game.dawnT ? 1 : dt);
  if (ext.EXT) { const gd = game.guiding ? 1 : 0; ext.EXT.uBeamHaze.value += ((gd ? .0009 : .0030) - ext.EXT.uBeamHaze.value) * Math.min(1, dt * 3); ext.EXT.uBeamSurf.value += ((gd ? 13 : 4.5) - ext.EXT.uBeamSurf.value) * Math.min(1, dt * 3); }
  ext.update(dt, T, { storm: game.storm, inside: !outside, beam, flash: world.flash, wet: 1, camPos: cam.position, dawn: game.dawnT || 0, torch: world.torch });
  const f = post.fin.uniforms, u = post.vol.uniforms, ti = world.torch.intensity; u.sp.value.copy(world.torch.position); u.sd.value.copy(world.torch.target.position).sub(world.torch.position).normalize(); u.sc.value.setRGB(1, .9, .76).multiplyScalar(ti * .55); u.sca.value = .985; u.scb.value = .872; u.dens.value = outside ? .00022 : .00016;
  const gp = u.gp.value, gc = u.gc.value, L = world.L; gp[0].set(-7.45, 1.0, -.12, L.oil * 11); gc[0].setRGB(1, .5, .16); gp[1].set(-7.1, 2.12, .1, L.elec * 13); gc[1].setRGB(1, .66, .34); gp[2].set(-12.4, 2.12, .1, L.elec * 13); gc[2].setRGB(1, .66, .34); gp[3].set(0, 14.75, 0, L.main * (outside ? 260 : 55)); gc[3].setRGB(1, .86, .62);
  if (outside) { gp[0].w = gp[1].w = gp[2].w = 0; } else if (where === 'machine') { gp[0].w = 0; gp[1].w *= .3; } else if (where !== 'house') { gp[0].w = gp[1].w = gp[2].w = 0; if (where === 'tower') gp[3].w *= .15; } else { gp[3].w = 0; gp[2].w *= .3; } if (where === 'cellar') { gp[0].set(-9.55, -2.62, -12.6, L.candle * 5); gp[1].set(-10.9, -1.98, .55, L.cel * 9); gp[2].w = gp[3].w = 0; }
  f.ex.value = game.ex * bright; f.wetL.value = outside && !(game.dawnT) && !inMenu ? 1 : 0; const near = game.station && !game.station.free; const dofT = near ? .5 : 0; f.dofK.value += (dofT - f.dofK.value) * Math.min(1, dt * 4); if (f.dofK.value < .01) f.dofK.value = 0; if (near) f.dofF.value = game.station.pos.distanceTo(game.station.target); f.warm.value = Math.min(1, L.elec + L.oil * .7 + L.main + L.dawn); f.grain.value = L.dawn ? .018 : .03 + (game.fig.dread || 0) * .05; post.noAO = where === 'out';
  audio.setListener?.(cam.position, V(0, 0, -1).applyQuaternion(cam.quaternion), V(0, 1, 0).applyQuaternion(cam.quaternion));
  if (render) post.render(scene, cam, T);
}
