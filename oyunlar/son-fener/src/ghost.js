// A figure in an oilskin coat that exists only while lightning is in the sky.
import * as THREE from 'three';
export class Figure {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.scale(256, 256);
    const parts = [], P = (a, s = 1) => { const body = new Path2D(); parts.push(body); body.moveTo(.5 + s * a[0][0], a[0][1]); for (const q of a.slice(1)) q.length === 2 ? body.lineTo(.5 + s * q[0], q[1]) : body.quadraticCurveTo(.5 + s * q[0], q[1], .5 + s * q[2], q[3]); body.closePath(); };
    // peaked cap, head, collar
    P([[-.115, .155], [-.13, .10, -.06, .075], [.0, .055, .075, .08], [.125, .105, .108, .155], [.15, .172, .142, .185], [.02, .165, -.115, .175]]); { const h = new Path2D(); h.ellipse(.497, .222, .083, .115, 0, 0, 7); parts.push(h); }
    P([[-.10, .27], [-.06, .335, .0, .34], [.07, .335, .10, .265], [.13, .33, .15, .37], [-.15, .37]]);
    // coat: sloped shoulders, one arm slightly away from the body, wind-blown hem
    P([[-.14, .335], [-.255, .375, -.275, .47], [-.30, .72, -.325, .985], [-.318, 1.05, -.275, 1.045], [-.235, 1.02, -.222, .93], [-.205, .76, -.19, .66], [-.21, 1.0, -.235, 1.42], [-.10, 1.455, .02, 1.435], [.16, 1.465, .285, 1.40], [.235, 1.08, .20, .67], [.222, .80, .232, .955], [.24, 1.035, .285, 1.03], [.325, 1.01, .305, .90], [.29, .62, .268, .46], [.25, .37, .14, .33]]);
    // legs and boots
    P([[-.165, 1.40], [-.155, 1.70, -.165, 1.90], [-.21, 1.94, -.20, 1.965], [-.045, 1.965], [-.045, 1.70, -.02, 1.40]]); P([[.02, 1.40], [.05, 1.72, .045, 1.965], [.205, 1.965], [.215, 1.93, .165, 1.90], [.165, 1.68, .175, 1.40]]);
    // hands
    P([[-.312, 1.03], [-.33, 1.08, -.322, 1.13], [-.318, 1.165, -.302, 1.16], [-.285, 1.13, -.272, 1.04]]); P([[.235, 1.02], [.246, 1.09, .258, 1.135], [.275, 1.165, .288, 1.13], [.296, 1.08, .286, 1.02]]);
    g.fillStyle = '#05070a'; for (const p of parts) g.fill(p); g.fillRect(.4, .3, .2, .2);
    // wet rim light along the outer silhouette only: the shape minus a blurred, shifted copy of itself
    const r = document.createElement('canvas'); r.width = 256; r.height = 512; const q = r.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#33404f'; q.fillRect(0, 0, 256, 512); q.globalCompositeOperation = 'destination-out'; q.filter = 'blur(3px)'; for (let k = 0; k < 2; k++) q.drawImage(c, 3, 4);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(r, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.filter = 'blur(1.5px)'; g.strokeStyle = '#121821'; g.lineWidth = 3; g.scale(256, 256); g.lineWidth = .012; g.beginPath(); for (const [x, y, X, Y] of [[.49, .36, .5, 1.42], [.38, .7, .34, 1.4], [.62, .72, .68, 1.38]]) { g.moveTo(x, y); g.lineTo(X, Y); } g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(.92, 1.84).translate(0, .92, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: .45, fog: false })); this.m.visible = false; scene.add(this.m); this.on = false; this.t = 0;
  }
  // lit: stands in failing lamplight until off() is called
  lit(x, y, z, k = .06) { this.m.position.set(x, y, z); this.m.visible = true; this.hold = k; this.on = true; }
  off() { this.on = false; this.hold = 0; this.m.visible = false; }
  show(x, y, z) { this.hold = 0; this.m.position.set(x, y, z); this.on = true; this.t = 0; }
  update(dt, cam, flash) { if (!this.on) return; this.t += dt; if (!this.hold) this.m.visible = flash > .05; this.m.material.color.setScalar(.25 + flash * .75); if (this.hold) this.m.material.color.setRGB(.2, .13, .08); this.m.rotation.y = Math.atan2(cam.position.x - this.m.position.x, cam.position.z - this.m.position.z); if (!this.hold && this.t > 1.7) { this.on = false; this.m.visible = false; } }
}
