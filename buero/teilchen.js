// Tropfen, die fallen und spritzen, und Dampf, der aufsteigt. Je ein Punktfeld für alles.
import * as T from './vendor/three.module.js';
import { ring } from './wasser.js';

const G = 9.81;
const feld = (n, frag, extra = {}) => { const g = new T.BufferGeometry(), p = new Float32Array(n * 3), w = new Float32Array(n * 3); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('wert', new T.BufferAttribute(w, 3)); const u = { hoehe: { value: 800 }, hell: { value: new T.Color(1, 1, 1) } }, o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, ...extra,
  vertexShader: 'attribute vec3 wert;uniform float hoehe;varying vec2 w;void main(){w=wert.yz;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=wert.y>0.?max(1.5,wert.x*hoehe*.5*projectionMatrix[1][1]/gl_Position.w):0.;}',
  fragmentShader: `uniform vec3 hell;varying vec2 w;void main(){if(w.x<=0.)discard;vec2 u=gl_PointCoord*2.-1.;${frag}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); o.frustumCulled = false; o.renderOrder = 3; return { o, p, w, g, u }; };

export function baueTeilchen(szene, { tropfen = 900, dampf = 520, zufall = Math.random } = {}) {
  const A = feld(tropfen, 'float r=dot(u,u);if(r>1.)discard;float l=smoothstep(.5,.0,length(u-vec2(-.35,-.4)));gl_FragColor=vec4(hell*(vec3(.62,.76,.82)*(.75+.35*r)+l*.8),w.x*(.45+.4*r));');
  const B = feld(dampf, 'float r=length(u),a=w.y;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*u;float s=smoothstep(1.,.05,r)*(.72+.28*sin(q.x*4.+a*2.)*sin(q.y*5.-a));gl_FragColor=vec4(hell,w.x*s);');
  szene.add(A.o, B.o); const t = Array.from({ length: tropfen }, () => ({ an: 0 })), d = Array.from({ length: dampf }, () => ({ an: 0 })); let ti = 0, di = 0, rest = {}, lebt = 0;
  const wirf = () => zufall() - 0.5;
  return {
    /** Ein Tropfen. boden = Höhe des Aufschlags, auf = 'wasser' zieht dort einen Ring, sonst spritzt er weiter. */
    tropfen(x, y, z, vx, vy, vz, boden, { gr = 0.014, auf = '', enkel = 0 } = {}) { Object.assign(t[ti], { an: 1, x, y, z, vx, vy, vz, boden, gr, auf, enkel }); ti = (ti + 1) % tropfen; lebt = 1; },
    /** Eine Schwade. gr = Endgrösse, hoch = Steigtempo, dauer in Sekunden, dicht = Deckkraft. */
    dampf(x, y, z, { gr = 0.09, hoch = 0.12, dauer = 2, dicht = 0.2, weit = 0.02 } = {}) { Object.assign(d[di], { an: 1, x: x + wirf() * weit, y, z: z + wirf() * weit, u: 0, gr, hoch, dauer, dicht, s: zufall() * 6.28, w: zufall() * 2 - 1 }); di = (di + 1) % dampf; lebt = 1; },
    /** Wie viele Teilchen eine Quelle in diesem Bild abgibt. */
    strom(name, jeSekunde, dt) { const v = (rest[name] || 0) + jeSekunde * dt, n = Math.floor(v); rest[name] = v - n; return Math.min(n, 60); },
    licht(farbe, hoehe) { A.u.hell.value.copy(farbe); B.u.hell.value.copy(farbe); A.u.hoehe.value = B.u.hoehe.value = hoehe; }, hoehe(h) { A.u.hoehe.value = B.u.hoehe.value = h; },
    anzahl: () => [t.filter(q => q.an).length, d.filter(q => q.an).length],
    leer() { for (const q of [...t, ...d]) q.an = 0; lebt = 1; },
    bewege(dt, wind = 0) {
      if (!lebt) { A.o.visible = B.o.visible = false; return; } let n = 0, m = 0;
      t.forEach((q, i) => {
        if (q.an) { q.vy -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.boden && q.vy < 0) { q.an = 0; const v = Math.min(3, -q.vy); if (q.auf === 'wasser' && zufall() < 0.12) ring(q.x, q.z, 0.35); if (q.enkel && v > 0.8) for (let j = 0; j < 2; j++) this.tropfen(q.x, q.boden + 0.004, q.z, wirf() * v * 0.5, v * (0.18 + zufall() * 0.22), wirf() * v * 0.5, q.boden, { gr: q.gr * 0.55 }); } }
        A.w[i * 3 + 1] = q.an; if (q.an) { n++; A.p[i * 3] = q.x; A.p[i * 3 + 1] = q.y; A.p[i * 3 + 2] = q.z; A.w[i * 3] = q.gr; }
      });
      d.forEach((q, i) => {
        if (q.an) { q.u += dt / q.dauer; if (q.u >= 1) q.an = 0; else { q.y += q.hoch * dt * (1 - q.u * 0.4); q.x += (Math.sin(q.u * 5 + q.s) * 0.35 * q.hoch + wind) * dt; q.z += Math.cos(q.u * 4 + q.s) * 0.3 * q.hoch * dt; } }
        B.w[i * 3 + 1] = q.an ? q.dicht * Math.min(1, q.u * 5) * (1 - q.u) ** 1.3 + 1e-4 : 0; if (q.an) { m++; B.p[i * 3] = q.x; B.p[i * 3 + 1] = q.y; B.p[i * 3 + 2] = q.z; B.w[i * 3] = q.gr * (0.35 + 0.65 * q.u); B.w[i * 3 + 2] = q.s + q.u * q.w * 2; }
      });
      A.o.visible = n > 0; B.o.visible = m > 0; for (const q of [A, B]) { q.g.attributes.position.needsUpdate = q.g.attributes.wert.needsUpdate = true; } lebt = n + m;
    },
  };
}
