// Figuren nach den Charakter-Sheets: selbst gebaute 3D-Form (Kopf, Haar, Kleider, Schuhe), Farben aus den Sheets.
// Die Dateien in figuren/ baut figuren/bauen/aus.py. Hier werden sie geladen und an das Gerüst aus koerper.js gebunden.
import * as T from './vendor/three.module.js';

/** Datei lesen: Kopf als JSON, danach Punkte, Richtungen, Bildlage, Knochen, Gewichte und Dreiecke. */
export function lies(puffer) {
  const d = new DataView(puffer); if (d.getUint32(0) !== 0x4e4c4631) throw new Error('Keine Figurendatei');
  const l = d.getUint32(4, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(puffer, 8, l))); let o = 8 + l; const nimm = (A, n) => { const a = new A(puffer.slice(o, o + n * A.BYTES_PER_ELEMENT)); o += n * A.BYTES_PER_ELEMENT; return a; };
  const p = nimm(Int16Array, k.v * 3), n = nimm(Int8Array, k.v * 3), u = nimm(Uint16Array, k.v * 2), b = nimm(Uint8Array, k.v * 4), w = nimm(Uint8Array, k.v * 4); o += o % 2; const ix = nimm(Uint16Array, k.i), f = k.farbe ? nimm(Uint8Array, k.v * 3) : null, ort = new Float32Array(k.v * 3); for (let i = 0; i < ort.length; i++) ort[i] = p[i] / 25000 + (i % 3 === 1 ? 1 : 0);
  return { ...k, ort, n, u, b, w, ix, f };
}

// Gesicht: Das Porträt liegt flach auf dem Kopf. Lider, Blick und Mund entstehen, indem das Bild örtlich verschoben wird.
const KOPF = `uniform vec4 uGes;uniform vec2 uGes2;uniform vec3 uBild;uniform vec2 uMund;float nlDunkel=0.;float nlZahn=0.;
vec2 nlGesicht(vec2 uv){vec2 p=vec2(uv.x*uBild.x/uBild.z-.15,.23-(uv.y*uBild.y-uBild.x-4.)/uBild.z);if(uv.y*uBild.y<uBild.x+3.||p.x>.15)return uv;
float s=p.x<0.?-1.:1.;vec2 e=vec2(p.x-s*.0315,p.y);float k=1.-(e.x*e.x)/(.0172*.0172);
if(k>0.&&abs(e.y)<.016){float o=.0064*k,u=-.0056*k,z=clamp(uGes.x,0.,1.),l=mix(o,u-.0006,z);
if(e.y>l&&z>.01){float t=(e.y-l)/(o+.006-l);if(t<1.){nlDunkel=.55*(1.-smoothstep(.0004,.0016,e.y-l))*min(1.,z*3.)+.10*z*(1.-t);p.y=o+t*.006;}}
else{float m=smoothstep(0.,.75,1.-e.x*e.x/(.0145*.0145)-e.y*e.y/(.0066*.0066));p-=vec2(uGes.y*.0085,uGes.z*.006)*m;}}
p.y-=uGes2.y*.0032*exp(-pow((p.y-.021)/.0085,2.))*(1.-smoothstep(.045,.06,abs(p.x)));
vec2 m=vec2(p.x-uMund.x,p.y-uMund.y);p.y-=uGes2.x*.0030*exp(-pow((abs(m.x)-.026)/.012,2.)-pow(m.y/.014,2.));m.y=p.y-uMund.y;
float a=uGes.w*.0125,w=1.-m.x*m.x/(.0225*.0225);if(a>.0002&&m.y<0.&&m.y>-.06){float o=a*max(w,0.);if(m.y>-o){nlDunkel=.93;nlZahn=smoothstep(-.42*a-.0006,-.42*a+.0006,m.y)*smoothstep(.12,.4,w)*(1.-smoothstep(-.0014,-.0002,m.y)*.55);p.y=uMund.y+.0004;}else p.y+=o*smoothstep(-.052,-.014,m.y);}
return vec2((p.x+.15)*uBild.z/uBild.x,(uBild.x+4.+(.23-p.y)*uBild.z)/uBild.y);}`;
function stoff(bild, k, ges, relief) {
  const m = new T.MeshStandardMaterial({ map: bild, roughness: relief ? 1 : 0.82, normalMap: relief || null, roughnessMap: relief || null }), u = { uGes: { value: ges.a }, uGes2: { value: ges.b }, uBild: { value: new T.Vector3(k.bild.TW, k.bild.TH, k.bild.gs) }, uMund: { value: new T.Vector2(...k.mund) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF).replace('#include <map_fragment>', 'vec4 nlF=texture2D(map,nlGesicht(vMapUv));nlF.rgb*=1.-nlDunkel;'+(relief?'bool nlK=vMapUv.y*uBild.y>uBild.x+3.;if(!nlK)nlF.rgb+=.024*max(nlF.r,max(nlF.g,nlF.b));float nlL=dot(nlF.rgb,vec3(.33));nlF.rgb=max(mix(vec3(nlL),nlF.rgb,1.+.2*exp(-22.*nlL)),0.);nlF.rgb*=.64+.5*nlF.rgb*nlF.rgb*nlF.rgb+.16*exp(-14.*nlL);if(nlK)nlF.rgb*=vec3(.91,.89,.87);':'')+'nlF.rgb=mix(nlF.rgb,vec3(.62,.55,.46),nlZahn);diffuseColor*=nlF;').replace('#include <roughnessmap_fragment>', relief ? 'float roughnessFactor=texture2D(roughnessMap,vRoughnessMapUv).b;' : '#include <roughnessmap_fragment>').replace('#include <normal_fragment_maps>', relief ? 'vec3 mapN=vec3(texture2D(normalMap,vNormalMapUv).xy*2.-1.,0.);mapN.xy*=normalScale;mapN.z=sqrt(max(1.-dot(mapN.xy,mapN.xy),.05));normal=normalize(tbn*mapN);normal=normalize(normal+normalize(vViewPosition)*(vMapUv.y*uBild.y>uBild.x+3.?1.1:.35));' : '#include <normal_fragment_maps>').replace('#include <lights_physical_fragment>', relief ? '#include <lights_physical_fragment>\nfloat nlS=roughnessFactor>.7?.16:.35;material.specularColorBlended*=nlS;material.specularF90=nlS;' : '#include <lights_physical_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.13;'); };  // etwas Eigenlicht: die Bilder tragen ihre Schatten schon in sich, abends blieben sie sonst zu dunkel
  m.customProgramCacheKey = () => relief ? 'nl-blatt-r' : 'nl-blatt'; return m;
}

let straehnen = null;
/** Haare aus einzelnen Strähnen: Farbe je Punkt (als Wurzel gespeichert), feine Haare aus einem gemeinsamen Bild. */
function haarstoff() {
  if (straehnen) return straehnen; const b = bilder.load(ort('haar.webp')); b.flipY = false; b.colorSpace = T.SRGBColorSpace; b.anisotropy = 4;
  const m = straehnen = new T.MeshStandardMaterial({ map: b, roughness: 0.62, vertexColors: true, alphaTest: 0.5, side: T.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(color*color,1.);'); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColorBlended*=.3;material.specularF90=.3;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.13;'); };
  m.customProgramCacheKey = () => 'nl-haar'; return m;
}
const ort = f => new URL(`figuren/${f}`, import.meta.url).href, lager = new Map(), bilder = new T.TextureLoader();
/** Beide Dateien einer Stufe, einmal je Person. */
const hole = (id, stufe) => { const s = `${id}_${stufe}`; if (!lager.has(s)) lager.set(s, Promise.all([fetch(ort(`${s}.bin`)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${s}: ${r.status}`))).then(lies), bilder.loadAsync(ort(`${s}.webp`)), stufe === 'nah' ? bilder.loadAsync(ort(`${s}_r.webp`)) : null, stufe === 'nah' ? fetch(ort(`${id}_haar.bin`)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${id} Haar: ${r.status}`))).then(lies) : null]).catch(e => { lager.delete(s); throw e; })); return lager.get(s); };

/** Haut aus Dateidaten auf dem Gerüst n. Die Bindung rechnet vom Stand auf dem Sheet in die Ruhelage des Gerüsts. */
export function binde(d, material, n, umkehr) {
  const g = new T.BufferGeometry(), A = (name, a, z, norm) => g.setAttribute(name, new T.BufferAttribute(a, z, norm)); A('position', d.ort, 3); A('normal', d.n, 3, true); A('uv', d.u, 2, true); A('skinIndex', d.b, 4); A('skinWeight', d.w, 4, true); if (d.f) A('color', d.f, 3, true); g.setIndex(new T.BufferAttribute(d.ix, 1));
  const m = new T.SkinnedMesh(g, material), kn = d.knochen.map(k => n[k]), inv = d.knochen.map(k => { const i = umkehr[n[k].userData.nr].clone(); return d.lage[k] ? i.multiply(new T.Matrix4().fromArray(d.lage[k])) : i; });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.bind(new T.Skeleton(kn, inv), new T.Matrix4()); return m;
}

/** Hautton der gebauten Hände, damit sie im Licht der Villa zum Gesicht passen: dunkle Haut braucht mehr Abzug. */
const handton = (haut, fein) => {
  const c = new T.Color(haut), f = v => Math.max(0.004, v * (0.47 + 0.5 * v * v * v) - 0.018); if (fein) return new T.Color(f(c.r) * 0.96, Math.min(1, f(c.g) * 1.13), Math.min(1, f(c.b) * 1.16)).getHex();
  const hell = ((haut >> 16) + (haut >> 8 & 255) + (haut & 255)) / 765; return c.multiplyScalar(0.48 + 0.3 * Math.min(1, Math.max(0, (hell - 0.4) / 0.35))).getHex();
};

/** Lädt eine Stufe und hängt sie unsichtbar an die Gruppe. */
export async function ladeStufe(id, stufe, n, umkehr, gruppe, ges) {
  const [d, bild, relief, haar] = await hole(id, stufe); if (relief) { relief.flipY = false; relief.anisotropy = 4; relief.needsUpdate = true; } bild.flipY = false; bild.colorSpace = T.SRGBColorSpace; bild.anisotropy = 4; bild.needsUpdate = true;
  const m = binde(d, stoff(bild, d, ges, relief), n, umkehr); m.userData.haut = handton(d.haut, !!relief); if (haar) m.add(binde(haar, haarstoff(), n, umkehr)); m.visible = false; gruppe.add(m); return m;
}
