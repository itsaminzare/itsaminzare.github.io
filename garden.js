// Flowers drawn live, each page its own: pink oleander on the front page, yellow mimosa for Gower Street, purple lilac for
// EthnoCode. All open from the bottom left to the top right, and are lit, veined and printed the same way. Two things move them, and they are independent: "growth" is how far they have opened, "clock" is
// the air: the stems sway and the butterflies fly at every stage of opening.
window.makeGarden = (canvas, TALL, kind = "garden") => {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  const LILAC = kind === "lilac", MIMOSA = kind === "mimosa", TINY = LILAC || MIMOSA; // TINY: hundreds of small flowers to a branch, one instance each

  // Shared by every mesh: the opening of a bloom and the camera
  const COMMON = `#version 300 es
precision highp float;
uniform float time, clock, aspect;
const float O = .314159;
uniform vec4 head;   // x, y, z, size
uniform vec4 pose;   // tilt towards us, lean, turn, start time
mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rz(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
float ease(float a, float b, float x){ x = clamp((x-a)/(b-a), 0., 1.); return clamp(x*x*x*(x*(x*6.-15.)+10.), 0., 1.); } // never a hair over 1: a leaf would vanish for a frame
vec3 sway(vec3 p){ float h = max(0., p.y + 1.5); p.x += (sin(clock*2.*O + p.y*.6 + p.x*.35)*.030 + sin(clock*5.*O + p.x*1.3)*.007)*h*h*.5; p.y += sin(clock*3.*O + p.x*.7)*.012*h*h*.5; p.z += cos(clock*2.*O + p.x*.5)*.018*h*h*.5; return p; }
mat3 facing(){ return rz(pose.y) * rx(pose.x + sin(clock*2.*O + pose.w*3.)*.045) * ry(pose.z + sin(clock*O + pose.w)*.13 + sin(clock*3.*O + pose.w*2.)*.03); }
vec4 project(vec3 p){ p = sway(p); float w = 1. - p.z*.13; return vec4(p.x/aspect*.62, p.y*.62 - .03, -p.z*.2*w, w); }
`;
  // An oleander flower: a narrow tube that flares into five broad petals, each turned like a pinwheel blade and
  // lying over the next, with a small fringed crown at the throat. Buds are the same flower still furled.
  const PETAL_V = COMMON + `
layout(location=0) in vec2 uv;
uniform float count, clump; // how far this one opens: 1 for a flower, near 0 for a bud; when its cluster first shows
out vec3 vN; out vec2 vUV; out float vCrown, vOpen, vSeed;
float seed(float i){ return fract(sin(i*91.7 + pose.w*13.1)*43758.5); }
vec3 petal(vec2 q, float crown, float o, float s){
  float u = q.x, v = q.y;
  if (crown > .5) { // the fringe
    float len = .20*(.62 + .38*abs(sin(u*7.9 + s*3.))), a = u*.64, rr = .15 + .10*v*len*5.;
    return vec3(sin(a)*rr, .33 + v*len, cos(a)*rr) * vec3(o, mix(.4,1.,o), o);
  }
  float len = v*(1. - .17*pow(abs(u),3.) + .10*u*v), L = 1.24*mix(.95,1.05,s), rr = .035, h = 0., ds = len/${TALL ? "5." : "8."};
  for (int k=0; k<${TALL ? 5 : 8}; k++) { // a phone gets fewer steps, points and samples: its dots are too coarse to show the difference
    float t = (float(k)+.5)*ds;
    float wide = mix(.30, 1.34 + (s-.5)*.22, smoothstep(.20,.40,t)) + .34*smoothstep(.70,1.05,t);
    float shut = .27 - .62*smoothstep(.25,1.,t);
    float a = mix(shut, wide, o);
    rr += sin(a)*ds*L; h += cos(a)*ds*L;
  }
  rr = max(rr, .012);
  float w = mix(.10, .435, smoothstep(.16,.76,len)) * sqrt(max(0., 1.-pow(max(0.,(len-.72)/.44),2.4))) * mix(.40,1.,o);
  float tw = mix(2.3, .62, o)*len, x = u*w;
  h += o*(u*.055*smoothstep(.25,.6,len) + .05*sin(u*2.6+s*9.)*len*len - .07*u*u*len);  // one edge rides over the next petal
  return vec3(sin(tw)*rr + cos(tw)*x, h, cos(tw)*rr - sin(tw)*x);
}
void main(){
  float i = float(gl_InstanceID), crown = step(4.5, i), s = seed(i), t = time - pose.w;
  float o = ease(0., 3.4, t - s*.45) * mix(.93, 1., s);
  o = clamp(o + sin(clock*3.*O + i*1.3)*.020*o, 0., 1.) * count;
  float grow = .64*ease(clump, clump+1.5, time) + .36*ease(-.8, 2.6, t);
  vec2 q = uv; float e = .012;
  vec3 p = petal(q, crown, o, s), ${TALL ? "a = petal(q+vec2(e,0.), crown, o, s) - p, b = petal(q+vec2(0.,e), crown, o, s) - p" : "a = petal(q+vec2(e,0.), crown, o, s) - petal(q-vec2(e,0.), crown, o, s), b = petal(q+vec2(0.,e), crown, o, s) - petal(q-vec2(0.,e), crown, o, s)"};
  mat3 m = facing() * ry(i*1.256637);
  vN = m * normalize(cross(b, a) + 1e-6); vUV = uv; vCrown = crown; vOpen = o; vSeed = s;
  gl_Position = project(m*p*head.w*grow + head.xyz);
  if (time < clump || (crown > .5 && count < .5)) gl_Position = vec4(2.,2.,2.,1.);
}`;
  const PETAL_F = `#version 300 es
precision highp float;
in vec3 vN; in vec2 vUV; in float vCrown, vOpen, vSeed; out vec4 c;
float lamp(vec3 n, vec3 l){ return mix(max(0., dot(-n,l)), max(0., dot(n,l)), smoothstep(-.35,.35,n.z)); }
void main(){
  vec3 n = vN/max(length(vN),.05);
  float v = vUV.y, u = vUV.x, edge = max(smoothstep(.93,1.,v), smoothstep(.93,1.,abs(u))*smoothstep(.30,.6,v));
  float lit = lamp(n, normalize(vec3(-.45,.75,.62)));
  vec3 deep = vec3(.42,.03,.17), pink = vec3(.95,.40,.57), pale = vec3(1.,.72,.80), throat = vec3(1.,.86,.62);
  vec3 col = mix(pink, pale, smoothstep(.45,1.,v)*(.45+.3*vSeed));
  col = mix(deep*1.5, col, mix(.62, 1., smoothstep(.22,.55,v)));                      // deeper towards the throat
  float veins = pow(.5+.5*cos(u*15.), 7.) * smoothstep(.16,.3,v)*(1.-smoothstep(.55,.92,v));
  col = mix(col, deep*1.25, veins*.42);
  col = mix(throat, col, smoothstep(.12,.27,v));
  float under = mix(.52, 1., smoothstep(-1.,-.45,u));                                   // the shadow of the petal lying over it
  col *= mix(1., under, vOpen*smoothstep(.2,.5,v)) * (.70 + .40*lit);
  col = mix(col, col*vec3(.80,.52,.62), (1.-vOpen)*.55);                                // buds are darker
  col += vec3(1.,.72,.78)*edge*(.10+.26*lit)*smoothstep(.15,.7,vOpen);
  if (vCrown > .5) col = mix(vec3(.86,.30,.44), vec3(1.,.86,.84), smoothstep(.15,.8,v)) * (.62+.45*lit);
  c = vec4(col, 1.);
}`;
  // Stems, leaves and sepals: positions are built in JS; "g" says when each point has grown
  const GREEN_V = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 nrm; layout(location=2) in vec3 mid; layout(location=3) in vec3 g; // start, side, kind
uniform vec4 pull; out vec3 vN; out float vSide, vKind;
void main(){ float k = ease(g.x, g.x+(g.z < .1 ? .20 : .9), time); vN = nrm; vSide = g.y; vKind = g.z; vec3 at = mix(mid, p, k); gl_Position = project(mix(pull.xyz, at, pull.w)); }`;
  // A leaf starts folded and slightly curled, already pointing where it will end up, lengthens, broadens last, then stirs in the air
  const LEAF_V = COMMON + `
layout(location=0) in vec2 uv;
uniform vec3 root, dir, up; uniform vec4 shape; uniform float seedL; // length, half width, start, droop
out vec3 vN; out vec2 vUV; out float vGrow;
vec3 leaf(vec2 q, float k){
  float u = q.x, v = q.y, ds = v/${TALL ? "8." : "14."}, roll = pow(max(0., 1.-k), 1.35);
  vec3 S = normalize(cross(dir, up)), U = normalize(cross(S, dir)), p = vec3(0.);
  float air = sin(clock*3.*O + seedL)*.10 + sin(clock*5.*O + seedL*2.3)*.045, side = sin(clock*2.*O + seedL*1.7)*.07 + (fract(seedL*.37)-.5)*.5;
  float ph = .30 + roll*.5;
  for (int i=0; i<${TALL ? 8 : 14}; i++) { float t = (float(i)+.5)*ds;
    ph = .30 - shape.w*2.1*t*mix(.6,1.,t) + air*t + roll*(.10 + .75*t);
    p += (dir*cos(ph) + U*sin(ph) + S*side*t)*ds; }
  p *= shape.x*mix(.22*smoothstep(0., .06, k), 1., k);
  vec3 N = -dir*sin(ph) + U*cos(ph);
  float w = shape.y * smoothstep(0., .06, k) * pow(max(0., sin(3.14159*pow(v,${LILAC ? ".62" : ".80"}))), .56) * mix(1.,.82,smoothstep(.55,1.,v)) * smoothstep(-.1, 1., k) * mix(.35,1.,smoothstep(.0,.16,v));
  float cup = (.20 + .75*roll)*u*u - .056*(1.-smoothstep(0.,.22,abs(u)));      // a soft gutter down the middle
  float wave = sin(v*9. + seedL + sign(u)*.9)*.10*u*u;
  return root + p + S*u*w*(1.-.35*roll) + N*w*(cup + wave);
}
void main(){
  float k = ease(shape.z, shape.z+2.4, time), e = .014; vec2 q = uv;
  vec2 i = vec2(q.x, clamp(q.y, .06, .92)); ${TALL ? "vec3 c = leaf(i,k), a = leaf(i+vec2(e,0.),k)-c, b = leaf(i+vec2(0.,e),k)-c;" : "vec3 a = leaf(i+vec2(e,0.),k)-leaf(i-vec2(e,0.),k), b = leaf(i+vec2(0.,e),k)-leaf(i-vec2(0.,e),k);"}
  vN = normalize(cross(normalize(a+1e-7), normalize(b+1e-7))+1e-5); vUV = uv; vGrow = k; gl_Position = project(leaf(q,k)); if (time < shape.z) gl_Position = vec4(2.,2.,2.,1.);
}`;
  const LEAF_F = `#version 300 es
precision highp float; in vec3 vN; in vec2 vUV; in float vGrow; uniform float seedL; out vec4 c;
float lamp(vec3 n, vec3 l){ return mix(max(0., dot(-n,l)), max(0., dot(n,l)), smoothstep(-.35,.35,n.z)); }
void main(){
  vec3 n = vN/max(length(vN),.05); float u = vUV.x, v = vUV.y, au = abs(u), fu = fwidth(u), fv = fwidth(v - au*.16), hue = fract(seedL*.613);
${MIMOSA ? "  if (au > .09 && fract((v - au*.20)*15.) > .64) discard; // mimosa leaves are feathers\n" : ""}  float lit = lamp(n, normalize(vec3(-.45,.72,.60))), shine = pow(lamp(n, normalize(vec3(-.25,.45,.86))), 14.);
  vec3 dark = mix(vec3(.03,.17,.13), vec3(.06,.20,.10), hue), mid = mix(vec3(.13,.46,.33), vec3(.24,.50,.26), hue), young = vec3(.52,.68,.36);
  vec3 col = mix(dark, mid, smoothstep(.05,.95,lit));
  col = mix(col, young, .20*smoothstep(.45,1.,v) + .35*(1.-vGrow));                          // lighter at the tip and while it is new
  float ribs = pow(.5+.5*cos((v - au*.16)*62.), 5.)*smoothstep(.06,.25,au)*(1.-smoothstep(.75,1.,au))*(1.-smoothstep(.012,.028,fv));
  col += vec3(.16,.24,.15)*ribs*.38;                                                        // fine side veins
  col *= mix(.80, 1., smoothstep(.0,.34,au));
  col = mix(col, vec3(.72,.82,.58), (1.-smoothstep(.02,max(.085,fu*2.5),au))*(1.-.6*v)*.85*min(1.,.11/max(fu,.001)));             // the pale midrib
  col += vec3(.55,.66,.55)*shine*.22 + vec3(.30,.40,.26)*smoothstep(.86,1.,au)*.22*(1.-smoothstep(.10,.30,fu));
  c = vec4(col, 1.);
}`;
  const GREEN_F = `#version 300 es
precision highp float; in vec3 vN; in float vSide, vKind; out vec4 c;
float lamp(vec3 n, vec3 l){ return mix(max(0., dot(-n,l)), max(0., dot(n,l)), smoothstep(-.35,.35,n.z)); }
void main(){ vec3 n = vN/max(length(vN),.05); float lit = lamp(n, normalize(vec3(-.5,.6,.65)));
  vec3 stem = mix(${MIMOSA ? "vec3(.10,.12,.06), vec3(.50,.50,.28)" : "vec3(.16,.05,.07), vec3(.62,.30,.30)"}, lit), leaf = mix(vec3(.02,.08,.06), vec3(.16,.42,.30), lit);
  leaf += vec3(.34,.52,.36)*(smoothstep(.16,.0,abs(vSide))*.55 + smoothstep(.88,1.,abs(vSide))*.22);
  c = vec4(mix(stem, leaf, vKind), 1.); }`;
  // Butterflies: the same soft mesh, dots and light as the petals, with wings that hinge on the body and bend
  const FLY = COMMON + `
uniform vec4 c, amp, ph, k; uniform vec4 born; uniform vec4 perch; // amp.w: how much of the way in from born.xyz is left, perch.w: how fast that shrinks; born.w: 1 out in the air, 0 settled on its flower
vec3 path(float t){ float w = t*O;
  vec3 q = c.xyz + vec3(sin(w*k.x+ph.x)*amp.x + sin(w*(k.y+1.)+ph.z)*amp.x*.30, sin(w*k.y+ph.y)*amp.y + sin(w*(k.x+2.)+ph.w)*amp.y*.28, sin(w*k.z+ph.z)*amp.z);
  return mix(perch.xyz, q, born.w) + (born.xyz - c.xyz)*(amp.w + perch.w*(t - time)); } // the way in is laid over the flight itself, so one runs into the other
float beat(float t){ float w = t*O; return w*k.w + sin(w*2.+ph.x)*1.6 + sin(w*3.+ph.y)*1.1; }
mat3 stance(float t){ vec3 v = path(t+.12)-path(t-.12); float lean = clamp(-v.x*4.2, -1.05, 1.05); return rz(lean + sin(t*O*2.+ph.w)*.12) * rx(-.72 + clamp(v.y*1.6,-.35,.35)) * ry(sin(t*O*3.+ph.z)*.35); }
vec4 place(vec3 p){ float w = 1. - p.z*.13; return vec4(p.x/aspect*.62, p.y*.62 - .03, -p.z*.2*w, w); }
`;
  const WING_V = FLY + `
layout(location=0) in vec2 uv; out vec3 vN; out vec2 vUV; out float vHind;
vec3 wing(vec2 q, float side, float hind, float b){
  float s = q.y, a = q.x*.5+.5, f, R;
  if (hind < .5) { f = mix(1.12, -.34, a); R = 1.02*(.80 + .24*cos((a-.20)*2.7))*(1.-.42*smoothstep(.62,1.,a)*.6) * (1. - .16*smoothstep(.10,.0,a)); }
  else { f = mix(.10, -1.42, a); R = .74*(.86 + .16*sin(a*3.14159))*(1. + .035*cos(a*22.)); }
  float lag = b - s*.75 - hind*.45, up = .42 + .82*sin(lag);          // the tips follow the shoulders, so the wing bends
  float x = cos(f)*s*R + .012, y = sin(f)*s*R + (hind<.5 ? .05 : .0);
  y += .10*cos(lag)*s*(1.-hind);
  float z = sin(up)*x + .05*sin(s*3.1)*s, X = cos(up)*x; 
  return vec3(X*side, y, z - hind*.015);
}
void main(){
  float id = float(gl_InstanceID), side = mod(id,2.) < .5 ? 1. : -1., hind = floor(id/2.), b = beat(time), e = .015;
  vec3 p = wing(uv, side, hind, b), a = wing(uv+vec2(e,0.), side, hind, b)-wing(uv-vec2(e,0.), side, hind, b), d = wing(uv+vec2(0.,e), side, hind, b)-wing(uv-vec2(0.,e), side, hind, b);
  mat3 m = stance(time); vN = m*normalize(cross(a,d)+1e-6); vUV = uv; vHind = hind;
  vec3 at = path(time) + vec3(0., -sin(b)*.10*c.w, 0.); // each downstroke lifts the body
  gl_Position = place(at + m*p*c.w);
}`;
  const WING_F = `#version 300 es
precision highp float; in vec3 vN; in vec2 vUV; in float vHind; uniform vec3 hue, heart; out vec4 o;
void main(){
  vec3 n = normalize(vN); if (n.z < 0.) n = -n; float s = vUV.y, u = vUV.x;
  float lit = .35 + .65*max(0., dot(n, normalize(vec3(-.45,.75,.62)))), edge = max(smoothstep(.93,1.,s), smoothstep(.95,1.,abs(u))*smoothstep(.3,.8,s));
  vec3 deep = hue*hue*.34, pale = mix(hue, vec3(1.,.86,.86), .55);
  vec3 col = mix(heart, hue, smoothstep(.12,.62,s)); col = mix(deep, col, smoothstep(.0,.30,s)*(.24+.86*lit));
  col = mix(col, deep*1.15, smoothstep(.60,.86,s)*.72);                         // the darker band inside the rim
  float veins = pow(.5+.5*cos(u*17. + sin(s*5.)*.5), 14.)*smoothstep(.08,.3,s)*(1.-smoothstep(.72,.9,s));
  col = mix(col, deep, veins*.55);
  float cells = pow(.5+.5*cos(u*19.), 5.)*smoothstep(.70,.77,s)*(1.-smoothstep(.82,.90,s)); col = mix(col, pale, cells*.85);
  col += pale*edge*(.22+.40*lit);
  o = vec4(col,1.);
}`;
  const BODY_V = FLY + `
layout(location=0) in vec2 uv; out vec3 vN; out vec2 vUV; out float vHind;
void main(){ float a = uv.x*3.14159, v = uv.y, r = .055*(sin(v*3.14159)*.55 + .75*exp(-pow((v-.66)/.13,2.)) + .55*exp(-pow((v-.90)/.055,2.)))*smoothstep(1.,.965,v)*smoothstep(0.,.05,v);
  mat3 m = stance(time); vec3 n = vec3(sin(a),0.,cos(a)), p = vec3(sin(a)*r, mix(-.55,.36,v), cos(a)*r + .02 - .10*(1.-v)*(1.-v)); vN = m*n; vUV = uv; vHind = 0.;
  gl_Position = place(path(time) + vec3(0.,-sin(beat(time))*.10*c.w,0.) + m*p*c.w); }`;
  const BODY_F = `#version 300 es
precision highp float; in vec3 vN; in vec2 vUV; in float vHind; uniform vec3 hue, heart; out vec4 o;
void main(){ vec3 n = normalize(vN); float l = max(0., dot(n, normalize(vec3(-.45,.75,.62)))); o = vec4(mix(vec3(.13,.04,.07), mix(hue,vec3(.75,.42,.40),.6), l*.75), 1.); }`;
  // the same fine threads the roses have, streaming off each butterfly along the way it came
  const WAKE_V = FLY + `
layout(location=0) in vec2 g; out float vA, vCool;
void main(){ float s = g.x, m = g.y, t = time - s*1.5, sd = mod(m,2.)<.5 ? 1. : -1.; mat3 q = stance(t);
  float curl = s*9. + m*1.7 - time*O*8.; vec3 p = path(t) + q*vec3(sd*(.10+.09*m)*(1.-s*.4), -.30, 0.)*c.w + vec3(cos(curl), sin(curl), 0.)*.16*s*c.w*(1.+m*.25);
  vA = smoothstep(0.,.08,s)*(1.-smoothstep(.45,1.,s))*mix(.75,.35,step(1.5,m))*born.w; vCool = fract(m*.37); gl_Position = place(p + vec3(0.,0.,-.02)); }`;
  const WAKE_F = `#version 300 es
precision highp float; in float vA, vCool; uniform vec3 hue; out vec4 o; void main(){ o = vec4(mix(hue*.85, hue*hue*.5, step(.5,vCool)), vA); }`;
  // Threads of light
  const THREAD_V = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec4 g; // along, brightness, delay, phase
out float vA, vCool;
void main(){ float t = time - pose.w - 3.0 - g.z, tip = t*.36, s = g.x;
  vec3 q = p; q += vec3(sin(clock*4.*O+g.w+s*5.), cos(clock*3.*O+g.w+s*4.), sin(clock*2.*O+g.w))*.13*s;
  float seen = smoothstep(tip, tip-.10, s) * smoothstep(0.,.06,s) * (1.-smoothstep(.72,1.,s));
  float pulse = .55 + .9*pow(.5+.5*sin(s*7. - clock*6.*O + g.w*3.), 6.);
  vA = clamp(seen*pulse*g.y*.8, 0., 1.); vCool = fract(g.w*7.3);
  gl_Position = project(facing()*q*head.w + head.xyz); }`;
  const THREAD_F = `#version 300 es
precision highp float; in float vA, vCool; out vec4 c;
void main(){ c = vec4(mix(${LILAC ? "vec3(.58,.34,.86), vec3(.28,.12,.44)" : MIMOSA ? "vec3(.93,.66,.10), vec3(.50,.34,.08)" : "vec3(.86,.20,.42), vec3(.42,.10,.26)"}, step(.62, vCool)), vA); }`;
  // Lilac: hundreds of small four-petalled flowers packed along a cone, opening from the bottom up; those at the tip stay in bud
  const FLORET_V = COMMON + `
layout(location=0) in vec3 g; layout(location=1) in vec4 at; layout(location=2) in vec4 dir; layout(location=3) in vec4 core; // along the petal and which; place, size; way it faces, start; where it grows from, tone
out vec3 vN, vF; out vec2 vUV; out float vOpen, vTone;
vec3 shape(vec2 q, float o){ float v = q.y, x = q.x*.50*pow(max(0., sin(3.14159*pow(v,.62)*.93 + .12)), .75)*mix(.6,1.,o), a = mix(.12, 1.42 - .35*v, o); return vec3(x, .30 + cos(a)*v*mix(.55,1.,o) + .20*q.x*q.x*o*v, .05 + sin(a)*v); }
void main(){ float t = time - dir.w, len = length(dir.xyz), o = ease(.5, 2.4, t)*smoothstep(.35,.9,len), k = ease(0., 1.7, t); vec3 Y = dir.xyz/len, X = normalize(cross(Y, vec3(.31,.2,.93))), Z = cross(X, Y); mat3 m = mat3(X, Y, Z)*ry(g.z*1.570796 + fract(core.w)*6.);
  vec2 q = g.xy; vec3 p = shape(q,o), a = shape(q+vec2(.05,0.),o)-shape(q-vec2(.05,0.),o), b = shape(q+vec2(0.,.05),o)-shape(q-vec2(0.,.05),o); vN = m*normalize(cross(b,a)+1e-6); vF = Y; vUV = q; vOpen = o; vTone = core.w;
  vec3 c = mix(core.xyz, at.xyz, k) + Y*sin(clock*3.*O + fract(core.w)*20.)*.006; gl_Position = project(c + m*p*at.w*k*mix(.62,1.,o)); if (t < 0.) gl_Position = vec4(2.,2.,2.,1.); }`;
  const FLORET_F = `#version 300 es
precision highp float; in vec3 vN, vF; in vec2 vUV; in float vOpen, vTone; out vec4 c;
void main(){ vec3 L = normalize(vec3(-.45,.75,.62)), n = normalize(vN); if (n.z < 0.) n = -n; float v = vUV.y, u = vUV.x, lit = max(0., dot(n,L))*.45 + max(0., dot(normalize(vF),L))*.62;
  int b = int(vTone); float tone = fract(vTone); // every branch has a purple of its own: royal, lavender, plum, violet, orchid, indigo, mauve
  vec3 hue = b == 0 ? vec3(.50,.22,.78) : b == 1 ? vec3(.70,.55,.93) : b == 2 ? vec3(.52,.16,.56) : b == 3 ? vec3(.42,.30,.84) : b == 4 ? vec3(.74,.40,.84) : b == 5 ? vec3(.33,.20,.66) : vec3(.66,.44,.76);
  vec3 deep = hue*hue*.62, pale = mix(hue, vec3(1.,.95,1.), .56); hue = mix(hue, pale, tone*.28);
  vec3 col = mix(deep*1.3, hue, smoothstep(.12,.55,lit)); col = mix(col, pale, smoothstep(.55,.98,lit)*.80); col = mix(col, pale, smoothstep(.55,1.,v)*.35*vOpen);
  col = mix(col, deep, (1.-smoothstep(.02,.16,abs(u)))*smoothstep(.15,.3,v)*(1.-smoothstep(.55,.85,v))*.35*vOpen); col = mix(col, deep, (1.-smoothstep(.10,.30,v))*.70*vOpen); col = mix(col, vec3(1.,.86,.40), (1.-smoothstep(.04,.12,v))*vOpen);
  col = mix(mix(deep, hue, smoothstep(.1,.8,lit)), col, smoothstep(.05,.6,vOpen)); col += pale*max(smoothstep(.90,1.,abs(u))*smoothstep(.3,.6,v), smoothstep(.92,1.,v))*.16*lit; c = vec4(col, 1.); }`;
  // Mimosa: little yellow puffs, soft at the rim, stippled with their stamens
  const PUFF_V = COMMON + `
layout(location=0) in vec3 g; layout(location=1) in vec4 at; layout(location=2) in vec4 dir; layout(location=3) in vec4 core;
out vec2 vP; out vec3 vF; out float vTone, vOpen;
void main(){ float t = time - dir.w, k = ease(0., 1.7, t), o = ease(.7, 2.6, t); vec3 c = mix(core.xyz, at.xyz, k); c.xy += vec2(sin(clock*3.*O + core.w*20.), cos(clock*2.*O + core.w*31.))*.006;
  vP = g.xy; vF = normalize(dir.xyz); vTone = core.w; vOpen = o; gl_Position = project(c + vec3(g.xy*at.w*k*mix(.50,1.,o), at.w*.4)); if (t < 0.) gl_Position = vec4(2.,2.,2.,1.); }`;
  const PUFF_F = `#version 300 es
precision highp float; in vec2 vP; in vec3 vF; in float vTone, vOpen; out vec4 c;
void main(){ float l = length(vP), an = atan(vP.y, vP.x), rim = mix(.80, .84 + .16*abs(sin(an*9. + vTone*40.)), vOpen); if (l > rim) discard;
  vec3 L = normalize(vec3(-.45,.75,.62)), n = vec3(vP, sqrt(max(0., 1.-l*l))); float lit = max(0., dot(n,L))*.72 + max(0., dot(vF,L))*.34;
  vec3 deep = vec3(.80,.52,.04), hue = mix(vec3(1.,.82,.14), vec3(1.,.90,.32), vTone), pale = vec3(1.,.985,.74), bud = vec3(.66,.70,.20);
  vec3 col = mix(deep, hue, smoothstep(.04,.42,lit)); col = mix(col, pale, smoothstep(.50,.95,lit)*.80);
  vec2 w = vP/(1.05 + .5*(1.-l)); float dots = pow(.5+.5*cos(w.x*17. + vTone*9.), 3.)*pow(.5+.5*cos(w.y*17. + vTone*5.), 3.); col = mix(col, pale, dots*.50*vOpen); col = mix(col, deep, smoothstep(.62,1.,l)*.30*(1.-lit));
  c = vec4(mix(col*bud*1.25, col, vOpen), 1.); }`;
  const QUAD = `#version 300 es
layout(location=0) in vec2 a; out vec2 q; void main(){ q = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;
  const PRINT = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D tex; uniform vec2 cells; out vec4 c;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 g = q*cells, id = floor(g), f = fract(g)-.5; vec2 e = .5/cells; vec4 t = (texture(tex,(id+.5)/cells+vec2(e.x,e.y)) + texture(tex,(id+.5)/cells+vec2(-e.x,e.y)) + texture(tex,(id+.5)/cells+vec2(e.x,-e.y)) + texture(tex,(id+.5)/cells-e))*.25; vec3 s = t.rgb;
  // the flowers in one black ink, as in a newspaper: nothing but dots on the paper, bigger where it is darker
  float tone = clamp(${MIMOSA ? "1.35*(1.-dot(s,vec3(0.,.80,.20)))" : "1.-dot(s,vec3(.40,.46,.14))"}, 0., 1.), r = mix(.10,.60,smoothstep(.05,.92,tone));
  vec3 col = vec3(tone < .035 ? 1. : smoothstep(r-.15, r+.13, length(f)));
  // the butterflies, marked in the fourth channel, keep their colours
  float ink = 1.-min(min(s.r,s.g),s.b), rc = mix(.0,.66,smoothstep(.0,.55,ink)), dotv = ink < .015 ? 0. : 1.-smoothstep(rc-.16, rc+.10, length(f));
  col = mix(col, mix(vec3(1.), s, dotv*.62 + .38*smoothstep(.0,.25,ink)), smoothstep(.2,.6,t.a));
  col = mix(vec3(1.), col, smoothstep(.0,.0001,q.y));
  c = vec4(${TINY && TALL ? "mix(col, vec3(1.), .30)" : "col"}, 1.); // lighter on a phone, where the words lie over it
}`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; return { p, u: (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n))) };
  };
  let P;
  try { P = { petal: prog(PETAL_V, PETAL_F), green: prog(GREEN_V, GREEN_F), leaf: prog(LEAF_V, LEAF_F), thread: prog(THREAD_V, THREAD_F), wing: prog(WING_V, WING_F), body: prog(BODY_V, BODY_F), wake: prog(WAKE_V, WAKE_F), print: prog(QUAD, PRINT), ...(TINY && { tiny: LILAC ? prog(FLORET_V, FLORET_F) : prog(PUFF_V, PUFF_F) }) }; }
  catch (e) { console.warn(e); return null; }

  // ---- the arrangement: one full rose, one turned away, one still half in bud ----
  // Few branches, with white between them. Lilac and mimosa leave the top left empty: the words of their pages stand there
  const HEADS = TINY ? (TALL ? [
    { at: [0.38, -0.16, 0.25], size: 0.40, pose: [0.35, -0.38, 0.2, 3.4], from: [-0.95, -1.75, 0] },
    { at: [-0.36, -0.62, 0.30], size: 0.32, pose: [0.35, 0.05, 2.9, 2.7], from: [-1.05, -1.65, 0] },
    { at: [0.42, -0.92, 0.30], size: 0.30, pose: [0.35, -0.75, 4.2, 3.1], from: [-0.85, -1.85, 0] },
  ] : [
    { at: [1.90, 0.52, 0.25], size: 0.82, pose: [0.35, -0.42, 0.2, 3.6], from: [-2.7, -1.80, 0] },
    { at: [1.02, -0.52, 0.35], size: 0.58, pose: [0.35, -0.55, 1.7, 3.2], from: [-2.8, -1.85, 0] },
    { at: [2.16, -0.86, 0.20], size: 0.48, pose: [0.30, -0.85, 2.9, 4.2], from: [-2.4, -2.05, 0] },
    { at: [-0.72, -0.98, 0.30], size: 0.46, pose: [0.35, -0.42, 5.2, 2.7], from: [-3.0, -1.70, 0] },
  ]) : TALL ? [
    { at: [0.26, 0.66, 0.25], size: 0.48, pose: [0.85, -0.45, 0.2, 2.6], from: [-0.95, -1.75, 0] },
    { at: [-0.24, -0.10, 0.40], size: 0.38, pose: [0.80, 0.10, 1.7, 3.3], from: [-1.05, -1.60, 0] },
    { at: [0.40, -0.72, 0.10], size: 0.28, pose: [0.55, -0.65, 2.9, 4.2], from: [-0.85, -1.80, 0] },
  ] : [
    { at: [1.62, 0.36, 0.25], size: 0.90, pose: [0.88, -0.45, 0.2, 2.8], from: [-2.9, -1.75, 0] },
    { at: [-0.12, -0.04, 0.45], size: 0.66, pose: [0.80, 0.05, 1.7, 3.4], from: [-3.05, -1.55, 0] },
    { at: [1.16, -0.98, 0.30], size: 0.46, pose: [0.50, -0.75, 2.9, 4.4], from: [-2.7, -1.85, 0] },
    { at: [-1.56, -0.36, 0.30], size: 0.42, pose: [0.62, 0.30, 4.4, 4.0], from: [-3.1, -1.45, 0] },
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

  const sheet = (nu, nv) => { const pv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pv.push((i / nu) * 2 - 1, j / nv); return mesh(pv, grid(nu, nv), [2]); };
  const petalMesh = TALL ? sheet(6, 7) : sheet(8, 10), leafMesh = TALL ? sheet(6, 9) : petalMesh, budMesh = TALL ? sheet(3, 5) : sheet(4, 7), wingMesh = TALL ? sheet(8, 8) : sheet(12, 12); // no finer than the dots they are printed in

  const gv = [], gi = [];
  const patch = (w, h, fn) => { const base = gv.length / 12; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) gv.push(...fn(i / w, j / h)); gi.push(...grid(w, h, base)); };
  const leaf = (root, dir, up, len, wid, start, droop) => patch(4, 6, (a, v) => {
    const side = a * 2 - 1, out = norm(cross(dir, up)), w = wid * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.88)), 0.6);
    const spine = add(add(root, dir, len * v), up, -droop * v * v * len), p = add(add(spine, out, side * w), up, Math.abs(side) * w * 0.45);
    return [...p, ...norm(add(up, out, -side * 0.55)), ...root, start + v * 0.7, side, 1];
  });
  HEADS.forEach((f) => {
    const axis = mat(f.pose), neck = add(f.at, axis, -0.62 * f.size), begin = f.pose[3] - 2.2;
    const dx = f.at[0] - f.from[0], dy = f.at[1] - f.from[1], c1 = [f.from[0] + dx * 0.38, f.from[1] + dy * 0.12, 0], c2 = add(add(neck, axis, -0.45 * f.size), [-dx * 0.10, -dy * 0.12, 0]);
    const TH = TINY ? (TALL ? 0.55 : 0.95) : TALL ? 0.85 : 1.45;
    patch(8, 40, (a, v) => {
      const p = bez(f.from, c1, c2, neck, v), q = bez(f.from, c1, c2, neck, v + 0.01), T = norm(sub(q, p)), X = norm(cross(T, [0, 0, 1])), Y = cross(X, T), an = a * Math.PI * 2;
      const n = add(mul(X, Math.cos(an)), Y, Math.sin(an)), r = 0.026 * TH * (1.15 - 0.35 * v) + 0.05 * f.size * Math.pow(v, 26);
      return [...add(p, n, r), ...n, ...p, begin - 0.6 + v * 1.6, 0, 0];
    });
    f.neck = neck; f.axis = axis;
  });
  const LEAVES = [];
  HEADS.forEach((f, h) => { // leaves along each stem
    const axis = mat(f.pose), neck = add(f.at, axis, -0.62 * f.size), dx = f.at[0] - f.from[0], dy = f.at[1] - f.from[1];
    const c1 = [f.from[0] + dx * 0.38, f.from[1] + dy * 0.12, 0], c2 = add(add(neck, axis, -0.45 * f.size), [-dx * 0.10, -dy * 0.12, 0]);
    const spots = TINY ? [0.62, 0.86] : f.size > (TALL ? 0.35 : 0.6) ? [0.52, 0.84] : [0.80];
    spots.forEach((v, k) => { // oleander leaves come in threes
      const p = bez(f.from, c1, c2, neck, v), T = norm(sub(bez(f.from, c1, c2, neck, v + 0.01), p)), N = [-T[1], T[0], 0], len = (TALL ? 0.44 : 0.80) * (LILAC ? 0.60 : MIMOSA ? 0.78 : 1) * (0.72 + 0.42 * f.size) * (1 - 0.07 * k), t0 = f.pose[3] - 2.2 + v * 1.6;
      [[0.85, 0.12], [-0.85, 0.20], [k % 2 ? 0.30 : -0.30, 0.75]].slice(0, TINY ? 2 : 3).forEach(([n, z], j) => {
        const d = norm(add(add(mul(T, 0.95), N, n * (0.85 + 0.12 * ((h + k + j) % 3))), [0, 0, z]));
        const up = norm(add([-0.10, 0.42, 0.85], d, -0.35));
        LEAVES.push({ root: add(p, [0, 0, 0.01 + 0.012 * j]), dir: d, up, len: len * (j === 2 ? 0.74 : 0.94 + 0.06 * ((h + k) % 2)), wid: len * ((LILAC ? 0.29 : MIMOSA ? 0.24 : 0.135) + 0.012 * ((h + 2 * k + j) % 3)), start: t0 + j * 0.22, droop: 0.42 + 0.16 * ((h + k + j) % 3), seed: LEAVES.length * 1.7 });
      });
    });
  });
  // each head is a loose cluster: open flowers over a dome, furled buds between and above them, all on short stalks
  // The tiny flowers: where each sits, its size, the way it faces, when it opens, where it grows out of, its tone
  const tiny = [];
  if (LILAC) HEADS.forEach((f, h) => { // packed along a cone, opening from the bottom up; those at the tip stay in bud
    const S = f.size, X = norm(cross(f.axis, [0.2, 0.1, 1])), Y = cross(X, f.axis), M = Math.round(TALL ? 95 + 70 * S : 120 + 80 * S), Ln = 1.55 * S, base = add(f.neck, f.axis, -0.08 * S);
    for (let k = 0; k < M; k++) {
      const t = 0.97 * Math.pow((k + 0.5) / M, 1.18), an = k * 2.39996, rad = 0.40 * S * Math.pow(1 - t, 0.72) * (0.55 + 0.45 * Math.min(1, t * 9)) * rnd(0.84, 1.10) * (1 + 0.16 * Math.sin(an * 2 + h) * (1 - t)), o = add(mul(X, Math.cos(an)), Y, Math.sin(an));
      if (o[2] < -0.45) continue;
      const core = add(base, f.axis, t * Ln), len = t > 0.86 ? 0.35 : t > 0.70 && k % 2 ? 0.55 : 1;
      tiny.push(...add(core, o, rad), S * (t > 0.86 ? 0.10 : 0.125) * rnd(0.88, 1.12), ...mul(norm(add(o, f.axis, 0.25 + 1.1 * t * t)), len), f.pose[3] - 1.2 + t * 2.6 + rnd(0, 0.5), ...core, (h % 7) + rnd(0, 0.98));
    }
  });
  if (MIMOSA) HEADS.forEach((f) => { // sprays of puffs on fine arching stalks, thick at the foot and thinning to the tip
    const S = f.size, X = norm(cross(f.axis, [0.2, 0.1, 1])), Y = cross(X, f.axis), R = 15;
    for (let q = 0; q < R; q++) {
      const an = q * 2.39996, out = q ? rnd(0.55, 1.35) : 0.05, side = add(mul(X, Math.cos(an)), Y, Math.sin(an)), root = add(f.neck, f.axis, S * (q / R) * 0.55), len = S * rnd(0.85, 1.2) * (1.10 - 0.22 * out), d = norm(add(mul(f.axis, 1.05), side, out)), begin = f.pose[3] - 1.4 + q * 0.10;
      const at = (v) => add(add(root, d, len * v), [0, -1, 0], 0.26 * len * v * v);
      patch(4, 6, (a, v) => { const p = at(v), T = norm(sub(at(v + 0.02), p)), A = norm(cross(T, [0, 0.1, 1])), B = cross(A, T), w = a * Math.PI * 2, m = add(mul(A, Math.cos(w)), B, Math.sin(w)); return [...add(p, m, 0.008 * S * (1.5 - v)), ...m, ...p, begin + v * 0.8, 0.5, 1]; });
      const M = Math.round(TALL ? 15 : 19);
      for (let k = 0; k < M; k++) {
        const v = 0.16 + 0.84 * (k + 0.5) / M, w = k * 2.39996 + q, core = at(v), o = norm([Math.cos(w), Math.sin(w), 0.55 * Math.sin(w * 1.7) + 0.35]), size = S * (0.072 - 0.036 * v) * rnd(0.85, 1.15);
        tiny.push(...add(core, o, S * (0.115 - 0.065 * v)), size, ...o, begin + 0.5 + v * 1.7 + rnd(0, 0.4), ...core, rnd());
      }
    }
  });
  let tinyMesh = null;
  if (TINY) {
    const v = [], idx = []; if (MIMOSA) { v.push(-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0); idx.push(0, 1, 2, 1, 3, 2); }
    else for (let p = 0; p < 4; p++) { const b0 = v.length / 3; for (let j = 0; j <= 3; j++) for (let i = 0; i <= 2; i++) v.push(i - 1, j / 3, p); idx.push(...grid(2, 3, b0)); }
    tinyMesh = mesh(v, idx, [3]); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tiny), gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
  }
  const PLAIN = gi.length, FLOWERS = []; let sf = 23; const rn = (a = 0, b = 1) => { sf = (sf * 16807) % 2147483647; return a + (b - a) * (sf / 2147483647); };
  if (!TINY) HEADS.forEach((f) => {
    const S = f.size, n = S > (TALL ? 0.35 : 0.6) ? 5 : S > (TALL ? 0.30 : 0.44) ? 4 : 3, buds = n > 4 ? 3 : 2;
    const stalk = (tip, start, thick) => patch(6, 9, (a, v) => {
      const m = add(add(f.neck, f.axis, 0.52 * S), sub(tip, f.neck), 0.10), at = (x) => bez(f.neck, m, add(tip, f.axis, -0.12 * S), tip, x), p = at(v), T = norm(sub(at(v + 0.02), p)), X = norm(cross(T, [0, 0.1, 1])), Y = cross(X, T), an = a * Math.PI * 2, q = add(mul(X, Math.cos(an)), Y, Math.sin(an));
      return [...add(p, q, thick * (1 + 0.9 * Math.pow(v, 9))), ...q, ...p, -9, 0.5, 1];
    });
    const put = (off, d, size, start, open) => {
      const at = add(add(f.at, off), d, -0.42 * size);
      const first = gi.length, clump = f.pose[3] - 1.22 + rn(0, 0.4);
      const F = { neck: f.neck, clump, first, spread: open > 0.5 ? 3.0 : 3.4,  at, size, pose: [Math.asin(d[2]), Math.atan2(-d[0], d[1]), rn(0, 6.28), start], open }; FLOWERS.push(F); stalk(at, start - 1.7, 0.017 * S + 0.004);
      const X = norm(cross(d, [0.3, 0.2, 1])), Y = cross(X, d); // the small calyx
      for (let k = 0; k < 4; k++) { const an = k * 1.571, o = add(mul(X, Math.cos(an)), Y, Math.sin(an)); leaf(add(at, d, -0.02 * size), norm(add(d, o, 0.55)), o, 0.20 * size, 0.045 * size, -9, -0.1); }
      F.count = gi.length - first;
    };
    for (let k = 0; k < n; k++) {
      const mid = k === n - 1, an = (k / Math.max(1, n - 1)) * 6.2832 + f.pose[2] + rn(-0.12, 0.12), rr = mid ? 0.06 * S : S * rn(0.74, 0.84), off = [Math.cos(an) * rr, Math.sin(an) * rr * 0.92, mid ? 0.62 * S : (k % 2 ? 0.16 : -0.14) * S]; // one in the middle, the rest around it, near and far by turns
      put(off, norm([off[0] * 0.95 + f.axis[0] * 0.18 * S, off[1] * 0.95 + f.axis[1] * 0.22 * S, 0.80 * S]), S * (mid ? 0.50 : rn(0.42, 0.47)), f.pose[3] + 0.1 + (k / n) * 1.8, 1);
    }
    for (let k = 0; k < buds; k++) {
      const an = Math.atan2(f.axis[1], f.axis[0]) + (k - (buds - 1) / 2) * 0.62 + rn(-0.12, 0.12), rr = S * rn(1.10, 1.30), d = norm([Math.cos(an), Math.sin(an), 0.25]);
      put([Math.cos(an) * rr, Math.sin(an) * rr * 0.92, -0.42 * S], d, S * rn(0.26, 0.38), f.pose[3] + 0.4 + k * 0.2, k % 3 === 1 ? 0.22 : 0.02);
    }
  });
  const greenMesh = mesh(gv, gi, [3, 3, 3, 3]);

  // Threads leave the outer petals and wind into loose loops, a few fine strands to each path
  const threads = HEADS.map((f) => {
    const data = [], first = [], count = [], N = 72;
    for (let k = 0; k < 9; k++) {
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

  const wake = []; for (let m = 0; m < 5; m++) for (let i = 0; i < 48; i++) wake.push(i / 47, m); const wakeMesh = mesh(wake, null, [2]);
  const HUES = [[[.84,.20,.40],[1,.62,.50]], [[.45,.30,.78],[.92,.62,.86]], [[.93,.48,.20],[1,.80,.42]], [[.22,.44,.80],[.62,.80,.96]], [[.92,.66,.20],[1,.88,.58]], [[.16,.56,.48],[.66,.88,.70]], [[.66,.20,.52],[1,.66,.72]], [[.62,.70,.88],[.98,.86,.90]]];
  const flies = [], NF = TALL ? 8 : 15;
  for (let i = 0; i < NF; i++) {
    const fx = (i + .5) / NF, X = TALL ? .72 : 2.45, cx = (fx * 2 - 1) * X, cy = (TALL ? [-1.05, .2, -.3, .95, -.65, .55] : [-.55, .55, -.95, .1, .8, -.2])[i % 6] + rnd(-.12, .12), hidden = i % 2 === 1 && !(!TALL && i === 9);
    const near = HEADS.slice().sort((a, b) => Math.abs(a.at[0] - cx) - Math.abs(b.at[0] - cx))[0], left = i % 4 === 0 || i === 9;
    flies.push({ c: [cx, cy, .35, (TALL ? rnd(.10, .16) : rnd(.13, .25))], amp: [(TALL ? .42 : .75) * rnd(.7, 1.2), .42 * rnd(.7, 1.2), rnd(.45, .85), 0], ph: [rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)],
      k: [1 + (i % 2), 1 + ((i >> 1) % 2), 1, Math.round(rnd(26, 38))], born: hidden ? [near.at[0], near.at[1], near.at[2] - .75 * near.size, 7.6 + i * .24] : [left ? -(X + 1) : X + 1, rnd(-.6, 1), .5, 4.5 + i * .38], hue: HUES[i % 8] });
  }

  // Only a few fly, each around a flower of its own. As the flowers close they settle one after another, those on the
  // last flowers to open first, and what is left keeps closer and closer in.
  const near = (f) => HEADS.reduce((a, h) => (Math.hypot(h.at[0] - f.c[0], (h.at[1] - f.c[1]) * .6) < Math.hypot(a.at[0] - f.c[0], (a.at[1] - f.c[1]) * .6) ? h : a));
  if (TINY && !TALL) flies.forEach((f) => { if (f.c[1] > -0.6 && f.c[0] < 0.9) f.c[0] = 0.9; }); // clear of the words
  if (TINY && TALL) flies.forEach((f) => { f.c[1] = Math.min(f.c[1], -0.25); });
  const shown = (TALL ? [2, 3, 6] : [0, 2, 7, 11]).map((i) => {
    // In from the nearer side, at the pace they fly anyway: a long way takes longer, not faster
    const f = flies[i], side = f.c[0] < 0 ? -1 : 1, start = [side * (TALL ? 1.2 : 3.25), TINY ? f.c[1] - .25 : f.c[1] + (i % 4 ? .35 : -.3), f.c[2], 0], way = Math.hypot(start[0] - f.c[0], start[1] - f.c[1]);
    return { ...f, born: start, head: near(f), at: 4.5 + i * .35, takes: 2 * way / (TALL ? .55 : .9), fly: 0, stay: 1 };
  });
  shown.slice().sort((a, b) => a.head.pose[3] - b.head.pose[3]).forEach((f, i, all) => { f.leaves = 4 + 4.4 * i / Math.max(1, all.length - 1); });
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mix = (a, b, k) => a + (b - a) * k;
  const settle = (growth, dt) => shown.forEach((f) => {
    if (f.fly > 0 || growth > Math.max(f.at, f.leaves)) {
      f.fly = Math.min(1, f.fly + dt / f.takes); f.stay = Math.min(1, Math.max(0, f.stay + (growth > f.leaves ? dt : -dt) / .7));
      if (!f.stay) { f.fly = 0; f.stay = 1; } // home; next time it flies in again
    }
    const left = (1 - f.fly) ** 2; // slows evenly the whole way in, with no brake at the end
    const close = 1 - smooth((growth - 3.5) / 5.5), k = mix(.45, .9, close), a = mix(.72, .34, close), h = f.head.at, stay = smooth(f.stay);
    f.now = { c: [mix(f.c[0], h[0], k), mix(f.c[1], h[1], k), f.c[2], f.c[3] * stay], amp: [f.amp[0] * a, f.amp[1] * a, f.amp[2], left], ph: f.ph, k: f.k, born: [f.born[0], f.born[1], f.born[2], stay], rate: -2 * (1 - f.fly) / f.takes, gone: stay < .01 || f.fly <= 0 };
  });

  // ---- drawing ----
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
  for (const [at, kind] of [[gl.COLOR_ATTACHMENT0, gl.RGBA8], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, TALL ? 2 : 4, kind, soft.w, soft.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b); }
  const into = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : canvas.width, o ? o.h : canvas.height); };
  const common = (pr, time, clock, f) => {
    gl.uniform1f(pr.u("time"), time); gl.uniform1f(pr.u("clock"), clock); gl.uniform1f(pr.u("aspect"), aspect);
    if (f) { gl.uniform4f(pr.u("head"), ...f.at, f.size); gl.uniform4f(pr.u("pose"), ...f.pose); }
  };
  const full = () => { gl.bindVertexArray(quad.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const bind = (unit, o) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, o.t); };
  const paint = (time, clock, dt = 0) => {
    settle(time, dt);
    if (time < .03) { into(null); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; } // shut
    into(soft); gl.colorMask(true, true, true, true); gl.clearColor(1, 1, 1, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.colorMask(true, true, true, false); gl.enable(gl.DEPTH_TEST);
    if (TINY) { gl.useProgram(P.tiny.p); common(P.tiny, time, clock); gl.bindVertexArray(tinyMesh.vao); gl.drawElementsInstanced(gl.TRIANGLES, tinyMesh.n, gl.UNSIGNED_SHORT, 0, tiny.length / 12); }
    gl.useProgram(P.green.p); common(P.green, time, clock); gl.bindVertexArray(greenMesh.vao); gl.uniform4f(P.green.u("pull"), 0, 0, 0, 1); gl.drawElements(gl.TRIANGLES, PLAIN, gl.UNSIGNED_SHORT, 0);
    const step5 = (a, b) => { const x = Math.min(1, Math.max(0, (time - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
    const out = (f) => 0.15 * step5(f.clump, f.clump + 0.5) + 0.17 * step5(f.clump, f.clump + 1.6) + 0.68 * step5(f.pose[3] - 0.9, f.pose[3] + 2.5); // bunched buds; each stalk stretches as its flower opens
    for (const f of FLOWERS) if (time > f.clump) { gl.uniform4f(P.green.u("pull"), ...f.neck, out(f)); gl.drawElements(gl.TRIANGLES, f.count, gl.UNSIGNED_SHORT, f.first * 2); }
    gl.useProgram(P.leaf.p); gl.bindVertexArray(leafMesh.vao); common(P.leaf, time, clock);
    for (const l of LEAVES) { if (time < l.start) continue; for (const u of ["root", "dir", "up"]) gl.uniform3f(P.leaf.u(u), ...l[u]); gl.uniform4f(P.leaf.u("shape"), l.len, l.wid, l.start, l.droop); gl.uniform1f(P.leaf.u("seedL"), l.seed); gl.drawElements(gl.TRIANGLES, leafMesh.n, gl.UNSIGNED_SHORT, 0); }
    gl.useProgram(P.petal.p);
    for (const f of FLOWERS) { if (time < f.clump) continue; const g = out(f); common(P.petal, time, clock, { ...f, at: f.at.map((x, i) => f.neck[i] + (x - f.neck[i]) * g) }); gl.uniform1f(P.petal.u("count"), f.open); gl.uniform1f(P.petal.u("clump"), f.clump); const m = f.open < .5 ? budMesh : petalMesh; gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, f.open < .5 ? 5 : 10); }
    const fly = (pr, f) => { gl.useProgram(pr.p); common(pr, clock, clock); for (const u of ["c", "amp", "ph", "k", "born"]) gl.uniform4f(pr.u(u), ...f.now[u]); gl.uniform4f(pr.u("perch"), ...f.head.at, f.now.rate); gl.uniform3f(pr.u("hue"), ...f.hue[0]); gl.uniform3f(pr.u("heart"), ...f.hue[1]); };
    const solid = (f) => { gl.bindVertexArray(wingMesh.vao); fly(P.wing, f); gl.drawElementsInstanced(gl.TRIANGLES, wingMesh.n, gl.UNSIGNED_SHORT, 0, 4); fly(P.body, f); gl.drawElements(gl.TRIANGLES, wingMesh.n, gl.UNSIGNED_SHORT, 0); };
    const trail = (f) => { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(wakeMesh.vao); fly(P.wake, f); for (let m = 0; m < 5; m++) gl.drawArrays(gl.LINE_STRIP, m * 48, 48); gl.depthMask(true); gl.disable(gl.BLEND); };
    gl.depthMask(true); gl.disable(gl.BLEND);
    for (const f of shown) if (!f.now.gone) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(true, true, true, true); solid(f); gl.colorMask(true, true, true, false); } // in front of everything, one at a time
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, soft.w, soft.h, 0, 0, soft.w, soft.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); // nothing of it is needed again, so a phone need not store it
    gl.colorMask(true, true, true, true); into(null); gl.useProgram(P.print.p); bind(0, scene); gl.uniform1i(P.print.u("tex"), 0); gl.uniform2f(P.print.u("cells"), ...cells); full();
  };
  return { paint, gone: () => gl.isContextLost(), end: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
};
