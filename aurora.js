// Northern lights drawn live, painted as the petals are and printed in the same dots. "growth" is how far the curtains have unrolled,
// "clock" is the air: they fold, ripple and shimmer at every stage of it.
window.makeAurora = (canvas, TALL) => {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const CURTAIN_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 uv; // along the curtain, up it
uniform float clock, growth, wide; uniform vec4 a, b; // a: left, right, foot, height; b: folds, phase, start, slope
out float vS, vV, vOn, vTurn, vFold;
float ease(float x){ x = clamp(x, 0., 1.); return clamp(x*x*x*(x*(x*6.-15.)+10.), 0., 1.); }
void main(){
  float s = uv.x, v = uv.y, t = clock, on = ease((growth - b.z)/7.5);
  float slow = s*4.2 + b.y + t*.10, turn = s*b.x + b.y*2. + sin(slow)*1.3 - t*.22;
  float x = mix(a.x, a.y, s) + sin(turn)*.115 + sin(slow*1.7)*.10;                       // it doubles back on itself, like cloth
  float y = a.z + b.w*s + sin(slow)*.17 + cos(turn)*.045 + sin(s*11. - t*.31 + b.y)*.025;
  float h = a.w*(.72 + .28*sin(s*6.3 + b.y*3. + t*.17))*(.80 + .20*cos(turn))*mix(.15, 1., on);
  x += v*h*(x*.16 + .05*sin(t*.13 + b.y));                                                // the rays spread as they rise
  vS = s; vV = v; vTurn = cos(turn); vFold = sin(turn); float reach = on*1.22;
  vOn = smoothstep(reach, reach - .22, s) * smoothstep(0., .05, s) * smoothstep(1., .90, s) * smoothstep(0., .08, on);
  gl_Position = vec4(x*(wide > .5 ? 1. : 1.5), y + v*h, 0., 1.);
}`;
  const CURTAIN_F = `#version 300 es
precision highp float; in float vS, vV, vOn, vTurn, vFold; uniform float clock; uniform vec4 b; out vec4 c;
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
void main(){
  float s = vS + b.y*3.;
  float ray = .55*n1(s*34. + clock*.35) + .30*n1(s*88. - clock*.55) + .15*n1(s*19. - clock*.2);
  float top = mix(.45, 1., n1(s*26. + clock*.28)), v = vV/top;                            // some rays reach higher than others
  float body = smoothstep(0., .07, vV) * pow(max(0., 1.-v), 1.35), hem = smoothstep(0., .03, vV)*exp(-vV*16.);
  float ink = (body*(.30 + 1.0*ray*ray*1.9) + hem*.55) * vOn * (.78 + .22*vTurn);
  vec3 green = vec3(.18,.68,.44), teal = vec3(.16,.62,.70), violet = vec3(.52,.32,.82), rose = vec3(.95,.38,.56);  // the leaves, the butterflies, the petals
  vec3 hue = mix(green, teal, smoothstep(.04,.30,v)); hue = mix(hue, violet, smoothstep(.22,.62,v)); hue = mix(hue, rose, smoothstep(.66,1.,v)*.8);
  hue = mix(hue, vec3(.55,.92,.50), hem*.45);
  float lit = max(0., dot(normalize(vec3(vFold*.85, .30, .55 + .35*vTurn)), normalize(vec3(-.45,.75,.62))));  // the petals' lamp, from the upper left
  vec3 deep = hue*hue*.55, pale = mix(hue, vec3(1.,.97,.95), .60);
  hue = mix(mix(deep, hue, .30), hue, smoothstep(.10,.55,lit)); hue = mix(hue, pale, smoothstep(.62,.98,lit)*.70);
  float veins = smoothstep(.60,.82,n1(s*150. + sin(v*3.)*1.5))*smoothstep(.03,.16,vV)*(1.-smoothstep(.45,.85,v)); hue = mix(hue, deep, veins*.20);
  hue = mix(hue, pale, exp(-vV*48.)*.60); ink = ink*(1.12 + .30*(1.-lit));      // a pale rim, as on a petal
  c = vec4(mix(vec3(1.), hue, clamp(ink, 0., .96)), 1.);                                  // laid over each other like coloured glass
}`;
  const QUAD = `#version 300 es
layout(location=0) in vec2 p; out vec2 q; void main(){ q = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
  const PRINT = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D tex; uniform vec2 cells; out vec4 c;
void main(){
  vec2 g = q*cells, id = floor(g), f = fract(g)-.5, at = (id+.5)/cells, e = .5/cells;
  vec3 s = (texture(tex,at+e).rgb + texture(tex,at+vec2(-e.x,e.y)).rgb + texture(tex,at+vec2(e.x,-e.y)).rgb + texture(tex,at-e).rgb)*.25;
  float ink = 1.-min(min(s.r,s.g),s.b), r = mix(.0,.66,smoothstep(.0,.55,ink));
  float dotv = ink < .015 ? 0. : 1.-smoothstep(r-.16, r+.10, length(f));
  c = vec4(mix(vec3(1.), s, dotv*.62 + .38*smoothstep(.0,.25,ink)), 1.);
}`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; return { p, u: (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))) };
  };
  let curtain, print;
  try { curtain = prog(CURTAIN_V, CURTAIN_F); print = prog(QUAD, PRINT); } catch (e) { console.warn(e); return null; }

  const NS = 220, NV = 10, pts = [], idx = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NS; i++) pts.push(i / NS, j / NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NS; i++) { const k = j * (NS + 1) + i, m = k + NS + 1; idx.push(k, k + 1, m, k + 1, m + 1, m); }
  const buffer = (data, elements) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (elements) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(elements), gl.STATIC_DRAW); } return vao; };
  const cloth = buffer(pts, idx), quad = buffer([-1, -1, 3, -1, -1, 3]);
  // left, right, foot, height; folds, phase, start, slope
  const CURTAINS = TALL ? [
    [[-1.0, 1.0, .02, .95], [15, .4, .1, .34]], [[1.0, -1.0, -.50, .80], [13, 2.3, 1.1, .22]], [[-1.0, 1.0, -.92, .62], [16, 4.4, 2.1, .16]],
  ] : [
    [[-1.25, 1.25, -.06, 1.25], [20, .4, .1, .26]], [[1.25, -1.25, -.62, .95], [17, 2.3, 1.1, .26]], [[-1.25, 1.25, -.98, .70], [22, 4.4, 2.1, .14]],
  ];

  const cells = TALL ? [192, 384] : [512, 288], W = cells[0] * 2, H = cells[1] * 2;
  canvas.width = TALL ? 576 : 1536; canvas.height = TALL ? 1152 : 864;
  const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(1, 1, 1, 1);

  const paint = (growth, clock) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.useProgram(curtain.p); gl.bindVertexArray(cloth);
    gl.uniform1f(curtain.u("clock"), clock); gl.uniform1f(curtain.u("growth"), growth); gl.uniform1f(curtain.u("wide"), TALL ? 0 : 1);
    for (const [a, b] of CURTAINS) { if (growth <= b[2]) continue; gl.uniform4f(curtain.u("a"), ...a); gl.uniform4f(curtain.u("b"), ...b); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(print.p); gl.uniform1i(print.u("tex"), 0); gl.uniform2f(print.u("cells"), ...cells); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { paint, end: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
};
