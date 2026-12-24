// Where to go next: a yellow frame with an exclamation mark, drawn over everything, so it shows through walls.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), C = V(0, 0, 0), E = V(0, 0, 0);
// half sizes of the frame around a thing, in metres
const SIZE = { door: [.52, 1.05, .08], doorin: [.52, 1.05, .08], doorC: [.52, 1.05, .08], tdoor: [.1, 1.0, .48], key: [.12, .1, .12], matches: [.09, .06, .09], oil: [.12, .24, .12], tape: [.2, .1, .16], log: [.24, .07, .18], can: [.24, .3, .2], bulbc: [.26, .24, .26], fuel: [.15, .12, .15],
  crankg: [.2, .24, .2], panel: [.08, .42, .42], radio: [.34, .26, .2], lock: [.08, .12, .1], bulbfit: [.28, .34, .28], crank: [.2, .2, .2], switch: [.14, .2, .14], aim: [.13, .13, .13], cass: [.12, .08, .12], hatch: [.42, .06, .42], lid: [.42, .3, .42], up: [.34, .9, .2], tape3: [.2, .12, .16], wheel: [.18, .12, .18], ring: [.1, .08, .1], valve: [.16, .32, .32] };
const NAME = { door: 'Fener evi', doorin: 'Eve gir', doorC: 'Kapı', tdoor: 'Kule kapısı', key: 'Anahtar', matches: 'Kibrit', oil: 'Gaz lambası', tape: 'Teyp', log: 'Seyir defteri', can: 'Mazot bidonu', bulbc: 'Yedek ampul', fuel: 'Yakıt deposu', crankg: 'Jeneratör kolu', panel: 'Şalter panosu', radio: 'Telsiz', lock: 'Şifreli kilit',
  bulbfit: 'Fener ampulü', crank: 'Saat mekanizması', switch: 'Fener şalteri', aim: 'Mercek', cass: 'Kaset', hatch: 'Mahzen kapağı', lid: 'Kapağı kapat', up: 'Merdiven', tape3: 'Teyp', wheel: 'Vana kolu', ring: 'Yüzük', valve: 'Yakıt vanası' };
const HOUSE = ['house', 'machine'], HIGH = new Set(['bulbfit', 'crank', 'switch', 'aim', 'cass']), LOW = new Set(['tape3', 'wheel', 'ring', 'valve', 'up']);
export const Goals = {
  // the next thing (or things) to touch, read from the state of the story
  goalIds() {
    const S = this.S, under = this.under(); if (this.ending) return [];
    if (this.choice) return under ? [S.ring ? 'up' : 'ring'] : ['aim', 'switch', S.ring || !S.asked ? 'doorC' : 'hatch'];
    const engine = () => !S.fuel ? [S.can ? 'fuel' : 'can'] : S.gen || S.br.some(x => x) ? ['panel'] : ['crankg'];
    if (S.step < 2) return [S.key || !S.tried ? 'door' : 'key'];
    if (S.step < 4) return !S.oil ? [S.matches ? 'oil' : 'matches'] : !S.tape1 ? ['tape'] : engine();
    if (S.step === 4) return S.gen && S.br[1] ? ['radio'] : engine();
    if (!S.tower && S.step < 12) return S.log ? ['lock'] : ['log', 'lock'];
    if (S.step < 8) return !S.fit ? [S.bulb ? 'bulbfit' : 'bulbc'] : !S.crank ? ['crank'] : S.lamp ? [] : S.gen && S.br[2] ? ['switch'] : engine();
    if (S.step === 8) return ['aim']; if (S.step === 9) return ['cass'];
    if (S.step === 12) return under ? [S.valve ? 'up' : !S.tape3 ? 'tape3' : !S.wheel ? 'wheel' : 'valve'] : S.dry ? ['hatch'] : ['crankg'];
    if (S.step === 13) return !S.hatch ? ['lid'] : engine();
    if (S.step === 14) return S.gen && S.br[2] ? ['switch'] : engine();
    return [];
  },
  // another floor: first the way there
  goalVia(id) {
    const at = this.p.where(), high = HIGH.has(id), low = LOW.has(id);
    if (at === 'cellar') return low ? id : 'up'; if (low) return at === 'out' ? 'doorin' : at === 'tower' || at === 'lantern' ? 'tdoor' : 'hatch';
    if (at === 'tower' || at === 'lantern') return high ? id : 'tdoor';
    if (at === 'out') return this.S.step < 2 ? id : 'doorin';
    return high ? 'tdoor' : id;
  },
  goalPos(id) { if (id === 'tdoor') return this._td ||= V(-3.42, 1.02, 0); const i = (this._its ||= Object.fromEntries(this.its.map(o => [o.id, o])))[id]; return i && (typeof i.pos === 'function' ? (i._p = i._p || i.pos()) : i.pos); },
  marks(dt) {
    const ui = this.ui, cam = this.cam; if (!this.started || !this.p.enabled || this.busy || this.station || ui.docClose || ui.choosing || this.dead || this.guiding) return ui.marks(null);
    this.mkT = (this.mkT || 0) - dt; if (this.mkT <= 0 || !this.mk) { this.mkT = .2; this.mk = [...new Set(this.goalIds().map(id => this.goalVia(id)))]; }
    cam.updateMatrixWorld(); const W = innerWidth, H = innerHeight, out = [];
    for (const id of this.mk) {
      const p = this.goalPos(id); if (!p) continue; const s = SIZE[id] || [.2, .2, .2], d = p.distanceTo(cam.position); C.copy(p).applyMatrix4(cam.matrixWorldInverse); const m = { id, name: NAME[id] || '', d, hot: this.cur && this.cur.id === id };
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ok = C.z < -.15; if (ok) for (let i = 0; i < 8; i++) { E.set(p.x + (i & 1 ? s[0] : -s[0]), p.y + (i & 2 ? s[1] : -s[1]), p.z + (i & 4 ? s[2] : -s[2])).applyMatrix4(cam.matrixWorldInverse); E.z = Math.min(E.z, -.12); E.applyMatrix4(cam.projectionMatrix); const x = (E.x * .5 + .5) * W, y = (-E.y * .5 + .5) * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (ok && cx > 14 && cx < W - 14 && cy > 14 && cy < H - 14) { const w = clamp(x1 - x0 + 12, 30, W * .8), h = clamp(y1 - y0 + 12, 30, H * .8); out.push({ ...m, x: cx - w / 2, y: cy - h / 2, w, h }); continue; }
      // outside the view: an arrow near the edge, on the side to turn to
      let ax = C.x, ay = -C.y; if (C.z > 0 && Math.abs(ax) < .01) ax = .01; if (C.z > -.15) ay *= .3; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l; const k = Math.min((W / 2 - 46) / Math.max(.001, Math.abs(ax)), (H / 2 - 62) / Math.max(.001, Math.abs(ay))); out.push({ ...m, off: 1, x: W / 2 + ax * k, y: H / 2 + ay * k, a: Math.atan2(ay, ax) });
    }
    ui.marks(out);
  },
};
