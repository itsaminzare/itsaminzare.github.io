// A rainbow painted as the petals are: one smooth bow with their light, veins and pale rim, from one side of the screen to
// the other. "growth" is how far it has been drawn, left to right; "clock" is the air.
window.makeRainbow = (canvas, TALL) => {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  canvas.style.objectPosition = "center top";
  const BASE = `#version 300 es
precision highp float; uniform float time, clock, aspect;
float ease(float a, float b, float x){ x = clamp((x-a)/(b-a), 0., 1.); return clamp(x*x*x*(x*(x*6.-15.)+10.), 0., 1.); }
vec4 place(vec3 p){ return vec4(p.x/aspect, p.y, -p.z*.4, 1.); }
`, LIGHT = `#version 300 es
precision highp float; uniform float time, clock;
float lamp(vec3 n){ return max(0., dot(n, normalize(vec3(-.45,.72,.60)))); }
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
`;
  const BOW_V = BASE + `
layout(location=0) in vec2 uv; uniform vec4 bow; uniform float tilt, open; out vec2 vUV; out vec2 vE; // bow: middle, radius, breadth
void main(){ float a = mix(3.14159 - tilt, tilt, uv.y*open); vec2 e = vec2(cos(a), sin(a)); vUV = vec2(uv.x, uv.y*open); vE = e; gl_Position = place(vec3(bow.xy + e*(bow.z - bow.w*(.5 - .5*uv.x)), 0.)); }`;
  const BOW_F = LIGHT + `
in vec2 vUV, vE; uniform float open; out vec4 c;
void main(){ float u = vUV.x, s = vUV.y, k = (.5 - .5*u)*7. - .5; vec3 n = normalize(vec3(vE*(u*.85 + .10), 1.05 - .35*u*u)); float lit = lamp(n);
  vec3 col = vec3(.93,.32,.50); float w = .32; // the petals' pink first, then round to violet
  col = mix(col, vec3(.97,.55,.36), smoothstep(.5-w,.5+w,k)); col = mix(col, vec3(.99,.80,.40), smoothstep(1.5-w,1.5+w,k)); col = mix(col, vec3(.42,.72,.46), smoothstep(2.5-w,2.5+w,k));
  col = mix(col, vec3(.32,.70,.74), smoothstep(3.5-w,3.5+w,k)); col = mix(col, vec3(.38,.55,.90), smoothstep(4.5-w,4.5+w,k)); col = mix(col, vec3(.62,.44,.84), smoothstep(5.5-w,5.5+w,k));
  vec3 deep = col*col*.55, pale = mix(col, vec3(1.,.97,.95), .66);
  float grain = n1(s*40. + floor(k + .5)*17.)*.6 + n1(s*110. + k*3.)*.4;
  col = mix(mix(deep, col, .40), col, smoothstep(.22,.66,lit)); col = mix(col, pale, smoothstep(.60,.95,lit)*.70 + grain*.16);
  float veins = pow(.5+.5*cos(k*18.85 + sin(s*9. + k)*.7 + n1(s*22. + k)*1.1), 7.); col = mix(col, deep, veins*.26);
  col = mix(col, vec3(1.,.95,.96), smoothstep(.945,.985,u)*.70); col = mix(col, deep, smoothstep(.965,.86,u)*smoothstep(.76,.90,u)*.22 + smoothstep(-.80,-1.,u)*.30);
  c = vec4(${TALL ? "mix(col, vec3(1.), .28)" : "col"}, smoothstep(0.,.05,s)*smoothstep(open, open - .09, s)); }`;
  const QUAD = `#version 300 es
layout(location=0) in vec2 a; out vec2 q; void main(){ q = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;
  const PRINT = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D tex; uniform vec2 cells; out vec4 c;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 g = q*cells, id = floor(g), f = fract(g)-.5; vec2 e = .5/cells; vec3 s = (texture(tex,(id+.5)/cells+vec2(e.x,e.y)).rgb + texture(tex,(id+.5)/cells+vec2(-e.x,e.y)).rgb + texture(tex,(id+.5)/cells+vec2(e.x,-e.y)).rgb + texture(tex,(id+.5)/cells-e).rgb)*.25;
  float ink = 1.-min(min(s.r,s.g),s.b), r = mix(.0,.66,smoothstep(.0,.55,ink)); // darker cells print bigger dots
  float dotv = ink < .015 ? 0. : 1.-smoothstep(r-.16, r+.10, length(f));
  vec3 col = mix(vec3(1.), s, dotv*.62 + .38*smoothstep(.0,.25,ink));
  col = mix(vec3(1.), col, smoothstep(.0,.0001,q.y));
  c = vec4(col, 1.);
}`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; return { p, u: (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))) };
  };
  let P;
  try { P = { bow: prog(BOW_V, BOW_F), print: prog(QUAD, PRINT) }; }
  catch (e) { console.warn(e); return null; }
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mesh = (data, idx, layout) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const stride = layout.reduce((a, b) => a + b, 0) * 4; let off = 0;
    layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); }
    return { vao, n: idx ? idx.length : data.length / (stride / 4) };
  };
  const grid = (w, h, base = 0) => { const x = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = base + j * (w + 1) + i, b = a + w + 1; x.push(a, a + 1, b, a + 1, b + 1, b); } return x; };

  const sheet = (nu, nv) => { const pv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pv.push((i / nu) * 2 - 1, j / nv); return mesh(pv, grid(nu, nv), [2]); };
  const bowMesh = sheet(4, 160), quad = mesh([-1, -1, 3, -1, -1, 3], null, [2]);
  // the crown of the bow, its breadth, and how high its inner edge leaves the sides of the screen
  const BOW = TALL ? { top: .43, wide: .115, foot: .06 } : { top: .84, wide: .33, foot: -.45 };
  const target = (depth) => { const t = gl.createTexture(), f = gl.createFramebuffer(), d = depth ? gl.createRenderbuffer() : null; return { t, f, d, w: 0, h: 0 }; };
  const shape = (o, w, h) => {
    o.w = w; o.h = h; gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (o.d) { gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.d); }
  };
  // Drawn with smoothed edges first, so thin stalks and leaf rims glide across the dots instead of hopping between them
  const soft = { f: gl.createFramebuffer() }, scene = target(), cells = TALL ? [192, 384] : [512, 288], aspect = TALL ? .5 : 16 / 9;
  canvas.width = TALL ? 576 : 1536; canvas.height = TALL ? 1152 : 864; shape(scene, cells[0] * 2, cells[1] * 2);
  soft.w = scene.w; soft.h = scene.h; gl.bindFramebuffer(gl.FRAMEBUFFER, soft.f);
  for (const [at, kind] of [[gl.COLOR_ATTACHMENT0, gl.RGBA8], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, kind, soft.w, soft.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b); }
  const into = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : canvas.width, o ? o.h : canvas.height); };
  const on = (p, time, clock) => { gl.useProgram(p.p); gl.uniform1f(p.u("time"), time); gl.uniform1f(p.u("clock"), clock); gl.uniform1f(p.u("aspect"), aspect); };
  let edge = aspect; const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) edge = Math.min(aspect, w / h); }; const watch = new ResizeObserver(fit); watch.observe(canvas);
  const paint = (time, clock) => {
    if (time < .03) { into(null); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    into(soft); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    // drawn from the left side over to the right one, always the same size; scrolling down takes it back the same way
    const x = Math.min(1, Math.max(0, (time - .3) / 8)), open = x * x * (3 - 2 * x), rise = BOW.top - BOW.wide - BOW.foot, r = (edge * edge + rise * rise) / (2 * rise), R = r + BOW.wide, tilt = Math.acos(Math.min(1, edge / r)) - .16;
    if (open > .001) { on(P.bow, time, clock); gl.uniform4f(P.bow.u("bow"), 0, BOW.top - R, R, BOW.wide); gl.uniform1f(P.bow.u("tilt"), tilt); gl.uniform1f(P.bow.u("open"), open); gl.bindVertexArray(bowMesh.vao); gl.drawElements(gl.TRIANGLES, bowMesh.n, gl.UNSIGNED_SHORT, 0); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, soft.w, soft.h, 0, 0, soft.w, soft.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    into(null); gl.useProgram(P.print.p); gl.bindTexture(gl.TEXTURE_2D, scene.t); gl.uniform1i(P.print.u("tex"), 0); gl.uniform2f(P.print.u("cells"), ...cells); gl.bindVertexArray(quad.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { paint, end: () => { watch.disconnect(); gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
};
