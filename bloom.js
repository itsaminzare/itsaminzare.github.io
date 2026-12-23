// Roses drawn in code: stems grow, buds swell, petals open from the outside in, then threads of light trail off them.
// Every petal is a small mesh bent in the vertex shader. The scene is drawn small, softened into a glow, and
// printed as a grid of dots. Plays when it scrolls into view; click to replay. Runs at 30 frames a second, only on screen.
(() => {
  const canvas = document.getElementById("bloom");
  if (!canvas) return;
  const plate = canvas.closest(".bloom");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!gl) { plate.classList.add("flat"); return; }

  // Shared by every mesh: the opening of a bloom and the camera
  const COMMON = `#version 300 es
precision highp float;
uniform float time, clock, aspect;
uniform vec4 head;   // x, y, z, size
uniform vec4 pose;   // tilt towards us, lean, turn, start time
mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rz(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
float ease(float a, float b, float x){ x = clamp((x-a)/(b-a), 0., 1.); return x*x*x*(x*(x*6.-15.)+10.); }
vec3 sway(vec3 p){ float h = max(0., p.y + 1.5); p.x += sin(clock*.7 + p.y*.6)*.018*h*h*.5; p.z += cos(clock*.53)*.012*h*h*.5; return p; }
mat3 facing(){ return rz(pose.y) * rx(pose.x) * ry(pose.z + sin(clock*.32 + pose.w)*.10); }
vec4 project(vec3 p){ p = sway(p); float w = 1. - p.z*.13; return vec4(p.x/aspect*.66, p.y*.66, -p.z*.2*w, w); }
`;
  const PETAL_V = COMMON + `
layout(location=0) in vec2 uv;
uniform float count;
out vec3 vN; out vec2 vUV; out float vLayer, vOpen, vSeed;
float seed(float i){ return fract(sin(i*91.7 + pose.w*13.1)*43758.5); }
vec3 petal(vec2 q, float layer, float o, float s){
  float u = q.x, len = q.y * (1. - .20*pow(abs(u), 2.6) - .05*(1.-smoothstep(0.,.35,abs(u))) * layer);
  float L = mix(.50, 1.02, pow(layer,.8)) * mix(.92, 1.08, s), r = .015 + .085*layer, h = -.10*layer, ds = len/10.;
  for (int k=0; k<10; k++) {
    float v = (float(k)+.5)*ds;
    float shut = .78 - 1.55*v;
    float wide = mix(.40, 1.40, pow(layer,1.25)) - mix(.75, 1.05, layer)*v*(1.-.25*layer) + layer*1.35*smoothstep(.72,1.05,v) + (s-.5)*.22;
    float a = mix(shut, wide, o);
    r += sin(a)*ds*L; h += cos(a)*ds*L;
  }
  r = max(r, .012);
  float span = mix(1.45, .74, layer) * mix(1.12, 1., o);
  float th = u*span + (1.-layer)*.55*len*u;
  float ruffle = (sin(u*6.+s*40.)*.6 + sin(u*13.+s*17.)*.25) * len*len*len * .055 * (.35+layer) * o;
  h += ruffle; r += ruffle*.6 + .05*o*layer*pow(abs(u),4.)*len;
  return vec3(sin(th)*r, h, cos(th)*r);
}
void main(){
  float i = float(gl_InstanceID), layer = pow((i+.5)/count, .72), s = seed(i);
  float t = time - pose.w;
  float o = ease(0., 4.4, t - (1.-layer)*3.0 - s*.7) * mix(.80, 1., s);
  o = clamp(o + sin(clock*.6 + i)*.012*o, 0., 1.);
  float grow = mix(.05, 1., ease(-1.2, 3.2, t));
  vec2 q = vec2(uv.x, uv.y); float e = .012;
  vec3 p = petal(q, layer, o, s), a = petal(q+vec2(e,0.), layer, o, s) - petal(q-vec2(e,0.), layer, o, s), b = petal(q+vec2(0.,e), layer, o, s) - petal(q-vec2(0.,e), layer, o, s);
  mat3 m = facing() * ry(i*2.39996 + s*.35 + (1.-o)*.8);
  vN = m * normalize(cross(b, a) + 1e-6); vUV = uv; vLayer = layer; vOpen = o; vSeed = s;
  gl_Position = project(m*p*head.w*grow + head.xyz);
  if (t < -1.2) gl_Position = vec4(2.,2.,2.,1.);
}`;
  const PETAL_F = `#version 300 es
precision highp float;
in vec3 vN; in vec2 vUV; in float vLayer, vOpen, vSeed; out vec4 c;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; if (n.z < 0.) n = -n;
  float v = vUV.y, u = vUV.x, edge = max(smoothstep(.90,1.,v), smoothstep(.93,1.,abs(u))*smoothstep(.35,.9,v));
  float lit = max(0., dot(n, normalize(vec3(-.45,.75,.62)))), rim = pow(1.-abs(n.z), 2.5);
  vec3 deep = vec3(.30,.02,.10), rose = vec3(.88,.20,.38), blush = vec3(1.,.52,.60), peach = vec3(1.18,.74,.36);
  vec3 col = mix(rose, blush, smoothstep(.35,1.,v)*(.35+.4*vSeed));
  col = mix(peach, col, smoothstep(.12,.66,vLayer + (1.-vOpen)*.6));
  float hollow = mix(.13, 1., smoothstep(.22,.95,v)); // light barely reaches down between the petals
  col = mix(deep, col, hollow*(.17 + .72*lit));
  float veins = pow(.5+.5*sin(u*34. + sin(v*9.)*1.2), 10.) * smoothstep(.15,.6,v)*(1.-smoothstep(.85,1.,v));
  col += vec3(1.,.55,.55)*veins*.13*lit + vec3(1.,.45,.62)*rim*.08 + vec3(1.,.74,.78)*edge*(.20+.36*lit)*mix(1.,.62,vLayer);
  c = vec4(col, 1.);
}`;
  // Stems, leaves and sepals: positions are built in JS; "g" says when each point has grown
  const GREEN_V = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 nrm; layout(location=2) in vec3 mid; layout(location=3) in vec3 g; // start, side, kind
out vec3 vN; out float vSide, vKind;
void main(){ float k = ease(g.x, g.x+.9, time); vN = nrm; vSide = g.y; vKind = g.z; gl_Position = project(mix(mid, p, k)); if (k <= 0.) gl_Position = vec4(2.,2.,2.,1.); }`;
  const GREEN_F = `#version 300 es
precision highp float; in vec3 vN; in float vSide, vKind; out vec4 c;
void main(){ vec3 n = normalize(vN); if (n.z<0.) n=-n; float lit = max(0., dot(n, normalize(vec3(-.5,.6,.65))));
  vec3 stem = mix(vec3(.16,.05,.07), vec3(.62,.30,.30), lit), leaf = mix(vec3(.02,.08,.06), vec3(.16,.42,.30), lit);
  leaf += vec3(.25,.5,.38)*(smoothstep(.10,.0,abs(vSide))*.30 + smoothstep(.86,1.,abs(vSide))*.45);
  c = vec4(mix(stem, leaf, vKind), 1.); }`;
  // Threads of light
  const THREAD_V = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec4 g; // along, brightness, delay, phase
out float vA, vCool;
void main(){ float t = time - pose.w - 3.0 - g.z, tip = t*.36, s = g.x;
  vec3 q = p; q += vec3(sin(clock*.8+g.w+s*5.), cos(clock*.66+g.w+s*4.), sin(clock*.5+g.w))*.035*s;
  float seen = smoothstep(tip, tip-.10, s) * smoothstep(0.,.06,s) * (1.-smoothstep(.72,1.,s));
  float pulse = .55 + .9*pow(.5+.5*sin(s*7. - clock*1.5 + g.w*3.), 6.);
  vA = seen*pulse*g.y; vCool = fract(g.w*7.3);
  gl_Position = project(facing()*q*head.w + head.xyz); }`;
  const THREAD_F = `#version 300 es
precision highp float; in float vA, vCool; out vec4 c;
void main(){ c = vec4(mix(vec3(1.,.42,.62), vec3(.92,.86,1.), step(.62, vCool))*vA, 1.); }`;
  const QUAD = `#version 300 es
layout(location=0) in vec2 a; out vec2 q; void main(){ q = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;
  const BLUR = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D tex; uniform vec2 d; out vec4 c;
void main(){ vec3 s = texture(tex,q).rgb*.20; float w[4] = float[4](.17,.12,.075,.035);
  for (int i=0;i<4;i++){ vec2 o = d*(float(i)*1.7+1.2); s += (texture(tex,q+o).rgb + texture(tex,q-o).rgb)*w[i]; } c = vec4(s,1.); }`;
  const PRINT = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D tex, glow; uniform vec2 cells; uniform float clock, amount; out vec4 c;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 g = q*cells, id = floor(g), f = fract(g)-.5; vec3 s = texture(tex,(id+.5)/cells).rgb;
  float l = dot(s, vec3(.35,.45,.2)), r = mix(.20,.60,smoothstep(.02,.75,l)); // brighter cells print bigger dots
  float dotv = 1.-smoothstep(r-.16, r+.10, length(f));
  vec3 gl = texture(glow,q).rgb;
  vec3 col = s*(.22 + 1.02*dotv) + gl*vec3(.80,.46,.62)*.62;
  float star = step(.9988, h(id+3.)) * pow(.5+.5*sin(clock*1.3 + h(id)*40.), 8.) * smoothstep(.015,.10,dot(gl,vec3(.4))) * amount;
  col += star*dotv*vec3(1.,.92,.96);
  c = vec4(col*(1.-.25*dot(q-.5,q-.5)), 1.);
}`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; return { p, u: (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))) };
  };
  let P;
  try { P = { petal: prog(PETAL_V, PETAL_F), green: prog(GREEN_V, GREEN_F), thread: prog(THREAD_V, THREAD_F), blur: prog(QUAD, BLUR), print: prog(QUAD, PRINT) }; }
  catch (e) { console.warn(e); plate.classList.add("flat"); return; }

  // ---- the arrangement: one full rose, one turned away, one still half in bud ----
  const HEADS = [
    { at: [0.14, 0.62, 0.25], size: 0.67, pose: [0.92, -0.10, 0.2, 2.2], petals: 46, from: [0.02, -1.75, 0] },
    { at: [-0.50, -0.06, 0.40], size: 0.51, pose: [0.70, 0.50, 1.7, 3.1], petals: 38, from: [-0.05, -1.75, 0] },
    { at: [0.62, -0.30, 0.10], size: 0.40, pose: [0.42, -0.42, 2.9, 3.9], petals: 26, from: [0.06, -1.75, 0] },
  ];
  let sd = 7; const rnd = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * (sd / 2147483647); };
  const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, k) => a.map((x) => x * k);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  const bez = (a, b, c, d, t) => { const s = 1 - t; return a.map((_, i) => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i]); };
  const mat = (P0) => { // the same turn the shader gives each bloom, for placing sepals and stems
    const [tx, lz] = P0, axis = [0, Math.cos(tx), Math.sin(tx)];
    return norm([axis[0] * Math.cos(lz) - axis[1] * Math.sin(lz), axis[0] * Math.sin(lz) + axis[1] * Math.cos(lz), axis[2]]);
  };
  const mesh = (data, idx, layout) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const stride = layout.reduce((a, b) => a + b, 0) * 4; let off = 0;
    layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); }
    return { vao, n: idx ? idx.length : data.length / (stride / 4) };
  };
  const grid = (w, h, base = 0) => { const x = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = base + j * (w + 1) + i, b = a + w + 1; x.push(a, a + 1, b, a + 1, b + 1, b); } return x; };

  const NU = 18, NV = 22, pv = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) pv.push((i / NU) * 2 - 1, j / NV);
  const petalMesh = mesh(pv, grid(NU, NV), [2]);

  const gv = [], gi = [];
  const patch = (w, h, fn) => { const base = gv.length / 12; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) gv.push(...fn(i / w, j / h)); gi.push(...grid(w, h, base)); };
  const leaf = (root, dir, up, len, wid, start, droop) => patch(8, 14, (a, v) => {
    const side = a * 2 - 1, out = norm(cross(dir, up)), w = wid * Math.sin(Math.PI * Math.pow(v, 0.8)) * (1 + 0.05 * Math.sin(v * 38) * Math.abs(side));
    const spine = add(add(root, dir, len * v), up, -droop * v * v * len), p = add(add(spine, out, side * w), up, Math.abs(side) * w * 0.45);
    return [...p, ...norm(add(up, out, -side * 0.55)), ...root, start + v * 0.7, side, 1];
  });
  HEADS.forEach((f) => {
    const axis = mat(f.pose), neck = add(f.at, axis, -0.12 * f.size), begin = f.pose[3] - 2.2;
    const c1 = [f.from[0] + (f.at[0] - f.from[0]) * 0.12, f.from[1] + 0.75, 0], c2 = add(neck, axis, -0.55);
    patch(8, 40, (a, v) => {
      const p = bez(f.from, c1, c2, neck, v), q = bez(f.from, c1, c2, neck, v + 0.01), T = norm(sub(q, p)), X = norm(cross(T, [0, 0, 1])), Y = cross(X, T), an = a * Math.PI * 2;
      const n = add(mul(X, Math.cos(an)), Y, Math.sin(an)), r = 0.026 + 0.012 * v * v + 0.05 * f.size * Math.pow(v, 26);
      return [...add(p, n, r), ...n, ...p, begin - 0.6 + v * 1.6, 0, 0];
    });
    for (let k = 0; k < 5; k++) { // sepals
      const X = norm(cross(axis, [0.3, 0.2, 1])), Y = cross(X, axis), an = (k / 5) * Math.PI * 2, d = add(mul(X, Math.cos(an)), Y, Math.sin(an));
      leaf(neck, norm(add(d, axis, 0.25)), axis, 0.42 * f.size, 0.075 * f.size, begin + 1.5, 0.5);
    }
  });
  leaf([-0.03, -1.12, 0.05], norm([-0.95, 0.42, 0.2]), norm([0.35, 0.8, 0.5]), 0.74, 0.17, 1.2, 0.35);
  leaf([0.05, -1.28, 0.05], norm([0.95, 0.38, 0.25]), norm([-0.3, 0.8, 0.5]), 0.80, 0.18, 1.6, 0.4);
  leaf([0.02, -0.72, 0.05], norm([0.75, 0.62, -0.2]), norm([-0.5, 0.6, 0.6]), 0.50, 0.12, 2.0, 0.3);
  const greenMesh = mesh(gv, gi, [3, 3, 3, 3]);

  // Threads leave the outer petals and wind into loose loops, a few fine strands to each path
  const threads = HEADS.map((f) => {
    const data = [], first = [], count = [], N = 72;
    for (let k = 0; k < 20; k++) {
      const an = rnd(0, 6.28), dir = rnd() < 0.5 ? -1 : 1, y0 = rnd(0.05, 0.5), loop = rnd(0.14, 0.34), turns = rnd(0.8, 1.7), wind = rnd(0.5, 1.5) * dir, reach = rnd(0.10, 0.42), rise = rnd(-0.25, 0.45), ph = rnd(0, 9), delay = rnd(0, 2.2);
      const strands = 3 + ((k * 7) % 4);
      for (let m = 0; m < strands; m++) {
        first.push(data.length / 7); count.push(N);
        for (let i = 0; i < N; i++) {
          const s = i / (N - 1), th = an + wind * s, L = loop * Math.sin(Math.PI * s) * (1 + m * 0.07), w = turns * 6.28 * s + ph, R = 0.86 + reach * s + L * Math.cos(w) + m * 0.012 * (1 + 2 * s);
          data.push(Math.sin(th) * R, y0 + rise * s + L * Math.sin(w) + m * 0.010, Math.cos(th) * R, s, m === 0 ? 1.25 : rnd(0.28, 0.7), delay, ph);
        }
      }
    }
    return { ...mesh(data, null, [3, 4]), first, count };
  });
  const quad = mesh([-1, -1, 3, -1, -1, 3], null, [2]);

  // ---- drawing ----
  const target = (depth) => { const t = gl.createTexture(), f = gl.createFramebuffer(), d = depth ? gl.createRenderbuffer() : null; return { t, f, d, w: 0, h: 0 }; };
  const shape = (o, w, h) => {
    o.w = w; o.h = h; gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (o.d) { gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.d); }
  };
  const scene = target(true), g1 = target(), g2 = target();
  let cells = [1, 1], aspect = 0.72, resized = true;
  function size() {
    resized = false;
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), cell = w < 420 ? 2 : 2.5;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); aspect = w / h;
    cells = [Math.round(w / cell), Math.round(h / cell)];
    shape(scene, cells[0] * 2, cells[1] * 2); shape(g1, cells[0] >> 1, cells[1] >> 1); shape(g2, cells[0] >> 1, cells[1] >> 1);
  }
  const into = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : canvas.width, o ? o.h : canvas.height); };
  const common = (pr, time, clock, f) => {
    gl.uniform1f(pr.u("time"), time); gl.uniform1f(pr.u("clock"), clock); gl.uniform1f(pr.u("aspect"), aspect);
    if (f) { gl.uniform4f(pr.u("head"), ...f.at, f.size); gl.uniform4f(pr.u("pose"), ...f.pose); }
  };
  const full = () => { gl.bindVertexArray(quad.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const bind = (unit, o) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, o.t); };
  function paint(time, clock) {
    if (resized) size();
    into(scene); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(P.green.p); common(P.green, time, clock); gl.bindVertexArray(greenMesh.vao); gl.drawElements(gl.TRIANGLES, greenMesh.n, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(P.petal.p); gl.bindVertexArray(petalMesh.vao);
    for (const f of HEADS) { common(P.petal, time, clock, f); gl.uniform1f(P.petal.u("count"), f.petals); gl.drawElementsInstanced(gl.TRIANGLES, petalMesh.n, gl.UNSIGNED_SHORT, 0, f.petals); }
    gl.useProgram(P.thread.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    HEADS.forEach((f, i) => { common(P.thread, time, clock, f); gl.bindVertexArray(threads[i].vao); threads[i].first.forEach((s, k) => gl.drawArrays(gl.LINE_STRIP, s, threads[i].count[k])); });
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u("tex"), 0);
    let src = scene;
    for (const k of [1, 1, 2.4, 2.4]) { const o = src === g1 ? g2 : g1, across = o === g1; into(o); bind(0, src); gl.uniform2f(P.blur.u("d"), across ? k / g1.w : 0, across ? 0 : k / g1.h); full(); src = o; }
    into(null); gl.useProgram(P.print.p); bind(0, scene); bind(1, src);
    gl.uniform1i(P.print.u("tex"), 0); gl.uniform1i(P.print.u("glow"), 1); gl.uniform2f(P.print.u("cells"), ...cells); gl.uniform1f(P.print.u("clock"), clock); gl.uniform1f(P.print.u("amount"), Math.min(1, Math.max(0, time - 4)));
    full();
  }

  // ---- the clock: starts when a third of the plate is on screen, rests when it is not ----
  const END = 16; let time = 0, clock = 0, last = 0, raf = 0, on = false, started = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = now - last; if (dt < 31) return;
    last = now; const step = Math.min(dt, 60) / 1000; if (started) time += step; clock += step; paint(time, clock);
  }
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (still) { requestAnimationFrame(() => paint(END, 0)); return; } if (on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { if (e.intersectionRatio > 0.33) started = true; if (e.isIntersecting !== on) { on = e.isIntersecting; run(); } }, { threshold: [0, 0.34] }).observe(canvas);
  document.addEventListener("visibilitychange", run);
  new ResizeObserver(() => { resized = true; if (still) run(); }).observe(canvas);
  plate.querySelector("button")?.addEventListener("click", () => { if (!still) { time = 0; started = true; } });
  canvas.addEventListener("webglcontextlost", () => { cancelAnimationFrame(raf); plate.classList.add("flat"); });
  if (location.hash === "#bloom-test") window.bloomAt = (t) => { cancelAnimationFrame(raf); paint(t, t); };
})();
