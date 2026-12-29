// Wasser: Wellen, Ringe, Regentropfen und die Spiegelung. Alle Wasserflächen teilen sich dieselben Werte.
import * as T from './vendor/three.module.js';

const RINGE = 10;
export const WASSER = { zeit: { value: 0 }, bild: { value: null }, M: { value: new T.Matrix4() }, da: { value: 0 }, oben: { value: new T.Color(0x8db9d6) }, unten: { value: new T.Color(0xf0efe4) }, ringe: { value: Array.from({ length: RINGE }, () => new T.Vector4(0, 0, -99, 0)) }, regen: { value: 0 } };
let naechster = 0;
/** Ein Ring läuft von hier aus über das Wasser. */
export function ring(x, z, kraft = 1) { WASSER.ringe.value[naechster].set(x, z, WASSER.zeit.value, kraft); naechster = (naechster + 1) % RINGE; }

export const WELLE = `uniform float zeit,regen,da;uniform sampler2D bild;uniform mat4 M;uniform vec3 oben,unten;uniform vec4 ringe[${RINGE}];varying vec3 wP;
float w1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 kipp(vec2 p){float t=zeit,fw=length(fwidth(p));vec2 s=vec2(0.);s+=vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*2.3+t*1.1)*smoothstep(.7,.2,fw);s+=vec2(-.5,.86)*cos(dot(p,vec2(-.5,.86))*3.7-t*1.4)*.8*smoothstep(.45,.12,fw);s+=vec2(.95,-.3)*cos(dot(p,vec2(.95,-.3))*6.1+t*1.9)*.6*smoothstep(.27,.07,fw);s+=vec2(.2,.98)*cos(dot(p,vec2(.2,.98))*11.+t*2.6)*.4*smoothstep(.15,.04,fw);return s;}
vec2 stoss(vec2 p){vec2 s=vec2(0.);float fern=smoothstep(.06,.015,length(fwidth(p)));if(fern>0.)
for(int i=0;i<${RINGE};i++){vec4 r=ringe[i];float a=zeit-r.z;if(r.w>0.&&a<4.){vec2 d=p-r.xy;float l=length(d)+.001,f=l-a*.62;s+=d/l*sin(f*30.)*exp(-f*f*34.)*r.w*exp(-a*.9)*4.*fern;}}
float fein=clamp(1.5-(abs(dFdx(p.x))+abs(dFdy(p.x))+abs(dFdx(p.y))+abs(dFdy(p.y)))*22.,0.,1.);if(regen>0.)for(int j=0;j<2;j++){vec2 q=p*(j==0?2.6:4.1)+float(j)*7.3,c=floor(q);float z=zeit*.95+w1(c)*9.,a=fract(z);vec2 d=q-c-.5-(vec2(w1(c+floor(z)),w1(c-floor(z)))-.5)*.5;float l=length(d)+.001,f=l-a*.42;s+=d/l*sin(f*46.)*exp(-f*f*260.)*(1.-a)*4.5*fein*min(regen,1.);}
return s;}
float netz(vec2 p){p=mod(p,6.2832)-250.;vec2 i=p;float c=1.;for(int n=0;n<3;n++){float t=zeit*.55*(1.-(3./float(n+1)));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}c/=3.;return pow(abs(1.17-pow(c,1.4)),8.);}
vec3 spiegelt(vec2 k,vec3 r,float eigen){vec3 h=mix(unten,oben,smoothstep(.02,.55,r.y));if(da<.5||eigen<.5)return h;vec4 q=M*vec4(wP,1.);vec4 b=texture2D(bild,clamp(q.xy/q.w+k*.026,.002,.998));return b.rgb+h*(1.-b.a);}`;
/** Baustoff mit Weltlage im Shader. farbe und normal sind Zusätze zum üblichen Material. */
export const mitWelt = (m, farbe, normal = '') => {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, WASSER); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WELLE).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal).replace('#include <opaque_fragment>', farbe + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'nl-wasser' + farbe + normal; return m;
};
/** Bewegte Fläche: steil gesehen durchsichtig, flach gesehen ein Spiegel. unruhe = Höhe der Wellen, eigen = 1 spiegelt die Umgebung, sonst nur den Himmel. */
export const wasserflaeche = ({ farbe = 0x2f9fae, unruhe = 1, klar = 0.34, eigen = 1, rand = 0 } = {}) => mitWelt(new T.MeshStandardMaterial({ color: farbe, roughness: 0.07, transparent: true, envMapIntensity: 0.25, depthWrite: false }),
  `float fr=.03+.97*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);float ha=mix(${klar.toFixed(2)},.94,fr);
vec3 wN=normalize(vec3(-kW.x*.045,1.,-kW.y*.045));vec3 sp=spiegelt(kW*${unruhe < 0.5 ? '1.6' : '1.'},reflect(normalize(wP-cameraPosition),wN),${eigen.toFixed(1)});
float an=clamp((fr${rand ? '*.7+.34' : '+.04'})/ha,0.,1.);outgoingLight=mix(outgoingLight,sp,an);diffuseColor.a=ha${rand ? '*smoothstep(1.,.72,length(vUv*2.-1.))' : ''};`,
  `vec2 kW=kipp(wP.xz)*${unruhe.toFixed(2)}+stoss(wP.xz);normal=normalize((viewMatrix*vec4(normalize(vec3(-kW.x*.045,1.,-kW.y*.045)),0.)).xyz);`);

/** Scheiben: bei Regen laufen Tropfen herunter. */
export const nassesGlas = m => mitWelt(m, `if(regen>0.){diffuseColor.a=min(.8,diffuseColor.a+tr*.5);outgoingLight+=vec3(.5,.56,.6)*tr*(.25+.75*max(0.,normal.y+.3))*max(oben.g,.12);}`,
  `float tr=0.;if(regen>0.){float q=wP.x+wP.z;for(int j=0;j<2;j++){float s=j==0?9.:15.,c=floor(q*s),x=fract(q*s)-.5,v=.25+.55*w1(vec2(c,3.)),y=wP.y*1.3+zeit*v+w1(vec2(c,7.))*9.,z=fract(y),b=.10*sin(y*7.+c);float kopf=smoothstep(.16,.04,length(vec2(x-b,(z-.12)*2.4))),spur=smoothstep(.07,.0,abs(x-b))*smoothstep(.1,.25,z)*smoothstep(.85,.3,z)*.45;tr=max(tr,max(kopf,spur)*step(.35,w1(vec2(c,floor(y)))));}normal=normalize(normal+vec3(dFdx(tr),dFdy(tr),0.)*1.5);}`);
