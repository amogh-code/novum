// The polariscope. One full-screen shader adds up every source of optical delay
// (brain tissue, study evidence, forces on the rim, bodies in the glass) and turns
// the total into Newton's colours. Nothing here is a gradient picked by hand.
import { makeColours, MAX_DELAY } from '../core/light.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 o;
uniform vec2 uRes, uC; uniform float uR, uTime, uFade, uGrain, uEdge, uGlass, uBias;
uniform sampler2D uLut, uTis, uEv, uRing;
uniform vec4 uSpot;       // where a hand warms the tissue: x, y, reach, how dark the rest stays
uniform vec3 uBand;       // how much of the rim light shows, how deep it reaches, how much stress shows
uniform vec4 uPlate;      // centre x, centre y, half size, opacity
uniform vec4 uLook;       // tissue delay, relief delay, evidence delay, white (IQ) delay
uniform vec2 uSun;        // direction the light rakes across the tissue
uniform float uW[9]; uniform int uAtlas;
uniform int uNL; uniform vec4 uL[24];     // rim forces: x, y, force, softness
uniform int uNB; uniform vec4 uB[20];     // bodies: x, y, pressure, radius
uniform int uNC; uniform vec4 uCa[24]; uniform vec2 uCb[24]; // chains: ax, ay, bx, by / force, width
const float MAXD = ${MAX_DELAY.toFixed(1)};

vec3 newton(float d){ return texture(uLut, vec2(clamp(d/MAXD,0.,1.)*(1023./1024.)+.5/1024.,.5)).rgb; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }

float evidence(vec2 uv){
  if(uAtlas==0) return texture(uEv,uv).r*uW[0];
  float s=0.;
  for(int i=0;i<8;i++){ if(uW[i]<=.001) continue; vec2 c=vec2(i%3,i/3); s=max(s, texture(uEv,(c+clamp(uv,.004,.996))/3.).r*uW[i]); }
  return s;
}
void main(){
  vec2 px = gl_FragCoord.xy; px.y = uRes.y-px.y;
  vec2 p = (px-uC)/uR;                     // disc coordinates, y down
  float r = length(p), aa = 1.5/uR;
  float inside = 1.-smoothstep(1.-aa,1.+aa,r);
  float delay = 0., amp = 1.;
  float tissue = 0.;
  if(uPlate.w>.001){
    vec2 uv = (p-uPlate.xy)/uPlate.z*.5+.5;
    if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
      vec2 e = vec2(1.6)/vec2(textureSize(uTis,0));
      float t = texture(uTis,uv).r;
      float gx = texture(uTis,uv+vec2(e.x,0.)).r-texture(uTis,uv-vec2(e.x,0.)).r;
      float gy = texture(uTis,uv+vec2(0.,e.y)).r-texture(uTis,uv-vec2(0.,e.y)).r;
      float cover = smoothstep(.02,.22,t);
      float ev = evidence(uv);
      float iq = uAtlas==1 ? texture(uEv,(vec2(2.)+clamp(uv,.004,.996))/3.).r*uW[8] : 0.;
      ev *= mix(1., uSpot.w+(1.-uSpot.w)*(1.-smoothstep(uSpot.z*.35,uSpot.z,length(p-uSpot.xy))), step(.001,uSpot.z));
      float th = pow(t,1.1);
      ev = ev*ev*(3.-2.*ev);
      tissue = th*(uLook.x + ev*uLook.z + iq*uLook.w) + (gx*uSun.x+gy*uSun.y)*uLook.y*cover*(1.+ev*1.4);
      tissue = max(0.,tissue)*uPlate.w;
    }
  }
  // stress carried by the glass: forces on the rim, pressurised bodies, chains
  vec3 T = vec3(0.);
  for(int i=0;i<uNL;i++){
    vec2 c=uL[i].xy, n=-normalize(c), d=p-c; float d2=dot(d,d), s=uL[i].w;
    float q = uL[i].z*max(dot(d,n),0.)/(d2+s*s);
    T += q*vec3(d.x*d.x,d.y*d.y,d.x*d.y)/(d2+s*s*.35);
  }
  for(int i=0;i<uNB;i++){
    vec2 d=p-uB[i].xy; float a=uB[i].w, d2=dot(d,d), k=d2/(a*a);
    float q=uB[i].z*4.*k/((1.+k)*(1.+k))/(d2+1e-6);
    T += q*vec3(-d.x*d.x+d.y*d.y,d.x*d.x-d.y*d.y,-2.*d.x*d.y)*.5;
  }
  for(int i=0;i<uNC;i++){
    vec2 a=uCa[i].xy,b=uCa[i].zw,ab=b-a; float L=length(ab)+1e-5; vec2 u=ab/L; float h=clamp(dot(p-a,u),0.,L); vec2 d=p-a-u*h;
    float w=uCb[i].y, q=uCb[i].x*exp(-dot(d,d)/(w*w));
    T += q*vec3(u.x*u.x,u.y*u.y,u.x*u.y);
  }
  float stress = sqrt((T.x-T.y)*(T.x-T.y)+4.*T.z*T.z);
  stress = stress*stress*stress/(stress*stress+78400.)*uBand.z;        // weak stress stays dark, as it does behind a dark-field polariser
  delay = tissue + stress;
  // light gathered on the rim: the same amount always, spread thin or drawn together
  float turn = atan(p.y,p.x)/6.28318531; float rim = texture(uRing,vec2(fract(turn),.5)).r;
  float deep = uBand.y*(1.+rim/900.), in1 = (1.-r)/deep;
  delay = max(delay, rim*uBand.x*exp(-in1*in1));
  delay += uEdge*exp(-(1.-r)*(1.-r)/.0009) + uGlass*(.35+.65*smoothstep(.2,1.,r));
  delay += uBias;
  vec3 c = newton(delay*inside)*inside;
  // fringes finer than a pixel average out to white light, as they do for the eye
  float w = fwidth(delay); float hi = smoothstep(180.,520.,w);
  c = mix(c, vec3(.62,.63,.66)*inside, hi*.85);
  c *= uFade;
  c = pow(c, vec3(1./2.2));
  c += (hash(px+fract(uTime)*61.)-.5)*uGrain*(.35+c);
  o = vec4(max(c,0.),1.);
}`;

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i); const k = a.name.replace(/\[0\]$/, ''); U[k] = gl.getUniformLocation(pr, a.name); }

  const tex = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return t; };
  // colour table, half-float, linear light
  const t0 = tex(0); { const c = makeColours(1024), d = new Float32Array(1024 * 4); for (let i = 0; i < 1024; i++) { d[i * 4] = c[i * 3]; d[i * 4 + 1] = c[i * 3 + 1]; d[i * 4 + 2] = c[i * 3 + 2]; d[i * 4 + 3] = 1; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1024, 1, 0, gl.RGBA, gl.FLOAT, d); }
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const blank = new Uint8Array([0]);
  const imageTex = (unit, img) => {
    const t = tex(unit); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, blank);
    if (img) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, img ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const none = imageTex(1, null); const cache = new Map();
  const ringTex = tex(3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 256, 1, 0, gl.RED, gl.FLOAT, new Float32Array(256));
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(U.uRing, 3); gl.uniform1i(U.uLut, 0); gl.uniform1i(U.uTis, 1); gl.uniform1i(U.uEv, 2);
  let bound = null;
  const bind = (name) => {
    if (bound === name) return; bound = name; const c = cache.get(name);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c ? c.t : none); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c ? c.e : none);
  };
  const L = new Float32Array(96), B = new Float32Array(80), Ca = new Float32Array(96), Cb = new Float32Array(48), W = new Float32Array(9);
  return {
    gl,
    addPlate(name, tissue, ev) { cache.set(name, { t: imageTex(1, tissue), e: imageTex(2, ev), atlas: name === 'hero' || name === 'lateral' ? 1 : 0, img: tissue }); bound = null; },
    hasPlate: n => cache.has(n), plateImage: n => cache.get(n)?.img,
    draw(s) {                                             // s is the scene, all lengths in disc radii
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform2f(U.uC, s.cx, s.cy); gl.uniform1f(U.uR, s.R);
      gl.uniform1f(U.uTime, s.time % 100); gl.uniform1f(U.uFade, s.fade); gl.uniform1f(U.uGrain, s.grain); gl.uniform1f(U.uEdge, s.edge); gl.uniform1f(U.uGlass, s.glass); gl.uniform1f(U.uBias, s.bias || 0);
      const pl = s.plate; bind(pl && pl.a > 0.001 ? pl.name : null);
      const c = pl && cache.get(pl.name);
      gl.uniform4f(U.uPlate, pl ? pl.x : 0, pl ? pl.y : 0, pl ? pl.s : 1, c ? pl.a : 0);
      gl.uniform4f(U.uLook, s.look[0], s.look[1], s.look[2], s.look[3]); gl.uniform2f(U.uSun, s.sun[0], s.sun[1]); const h = s.spot || [0, 0, 0, 1]; gl.uniform4f(U.uSpot, h[0], h[1], h[2], h[3]);
      gl.uniform1i(U.uAtlas, c ? c.atlas : 0); W.fill(0); if (pl) for (let i = 0; i < 9; i++) W[i] = pl.w[i] || 0; gl.uniform1fv(U.uW, W);
      const nl = Math.min(24, s.loads.length); for (let i = 0; i < nl; i++) L.set(s.loads[i], i * 4); gl.uniform1i(U.uNL, nl); gl.uniform4fv(U.uL, L);
      const nb = Math.min(20, s.bodies.length); for (let i = 0; i < nb; i++) B.set(s.bodies[i], i * 4); gl.uniform1i(U.uNB, nb); gl.uniform4fv(U.uB, B);
      const nc = Math.min(24, s.chains.length); for (let i = 0; i < nc; i++) { const q = s.chains[i]; Ca.set(q.slice(0, 4), i * 4); Cb[i * 2] = q[4]; Cb[i * 2 + 1] = q[5]; } gl.uniform1i(U.uNC, nc); gl.uniform4fv(U.uCa, Ca); gl.uniform2fv(U.uCb, Cb);
      gl.uniform3f(U.uBand, s.band[0], s.band[1], s.band[2]); if (s.ring) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ringTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RED, gl.FLOAT, s.ring); }
      // only the square around the disc has anything in it
      const pad = 3; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(s.cx - s.R - pad), Math.floor(canvas.height - s.cy - s.R - pad), Math.ceil(2 * s.R + 2 * pad), Math.ceil(2 * s.R + 2 * pad));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
