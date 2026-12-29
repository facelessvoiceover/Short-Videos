// Gesichtsformen als Abstandsfelder schreiben
// Gesichtsform je Person als Gitter (3 mm), Augen gefüllt
import fs from 'fs'; import { pathToFileURL } from 'url';
const src=fs.readFileSync(new URL('../../koerper.js',import.meta.url),'utf8').replace('function kopfform(','export function kopfform(').replace(/kapsel\(\[s \* AUGX, 0\.0022, AUGZ\], \[s \* AUGX \* 1\.1, 0\.0022, AUGZ \+ 0\.04\], 0\.0125, 0\.0125\)/,'ei([s*AUGX,0.4,AUGZ],[0.001,0.001,0.001])');
fs.writeFileSync(new URL('../../.kopf_tmp.mjs',import.meta.url),src); const m=await import(new URL('../../.kopf_tmp.mjs',import.meta.url)); fs.unlinkSync(new URL('../../.kopf_tmp.mjs',import.meta.url));
const h=0.003,NX=70,NY=130,NZ=94; // x -0.105.., y -0.23.., z -0.14..
for(const id of Object.keys(m.LOOK)){ const l=m.LOOK[id],k=m.kopfform(l,l.form==='w'),a=new Float32Array(NX*NY*NZ); let q=0; for(let i=0;i<NX;i++)for(let j=0;j<NY;j++)for(let c=0;c<NZ;c++){ const x=-0.1035+i*h,y=-0.23+j*h,z=-0.14+c*h; let d=k.f(x,y,z); for(const s of[-1,1]){const e=Math.hypot(x-s*m.AUGX,y,z-m.AUGZ)-m.AUGR-0.0012,t=Math.max(0.004-Math.abs(d-e),0)/0.004; d=Math.min(d,e)-t*t*0.001;} a[q++]=d; } fs.writeFileSync(`kopf/${id}.f32`,Buffer.from(a.buffer)); }
