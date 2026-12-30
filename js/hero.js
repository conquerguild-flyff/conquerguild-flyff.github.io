/* The front page's big picture moves (Alfred, 30 December 2026: "what we meant is this background"). A GIF this size would be 20 MB and
   blurry, so the picture that is already on the page is drawn live instead: the energy streams outwards, hair and cloth sway, the two
   fighters press against each other, sparks fly, and now and then a hit sends a wave through it. The still picture stays underneath: it
   is what shows until this runs, and all there is where it can not run (no WebGL 2, or a device too slow for it). */
(() => {
  const img = document.querySelector('.hero .pic > img.bg'); if (!img) return;
  const start = () => {
    const c = document.createElement('canvas'); c.className = 'bg live'; c.setAttribute('aria-hidden', 'true');
    const gl = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) return;
    const VS = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
    const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D u; uniform vec4 fitv; uniform float t; uniform float asp;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float blob(vec2 p,vec2 c,vec2 r){ vec2 d=(p-c)/r; return exp(-dot(d,d)); }
float en(vec3 c){ return smoothstep(.5,.82,c.b)*smoothstep(-.03,.09,c.b-c.r)*smoothstep(-.12,.02,c.g-c.r+.02); }
void main(){
  vec2 q=fitv.xy+v*fitv.zw;                                   /* where we are in the picture, 0 to 1 */
  vec2 A=vec2(1.,1./asp), hit=vec2(.365,.565), d=(q-hit)*A; float r=length(d); vec2 dir=d/max(r,.001);
  float s=sin(t*1.05), s2=sin(t*1.05+.7);
  vec2 m=vec2(0.);
  m+=blob(q,vec2(.33,.42),vec2(.24,.4))*vec2(.0055*s,.004*s2);            /* the Slayer */
  m+=blob(q,vec2(.68,.55),vec2(.24,.42))*vec2(-.006*s,-.0035*s2);         /* the Forcemaster */
  float w1=blob(q,vec2(.47,.18),vec2(.1,.12)), w2=blob(q,vec2(.6,.36),vec2(.12,.11)), w3=blob(q,vec2(.72,.41),vec2(.05,.07)), w4=blob(q,vec2(.75,.88),vec2(.3,.17));
  m+=w1*.0042*vec2(sin(t*3.1+q.y*34.),.5*sin(t*2.6+q.x*30.));             /* hair, braid and cloth in the wind */
  m+=w2*.0034*vec2(sin(t*3.4+q.y*38.+1.),.6*sin(t*2.9+q.x*34.));
  m+=w3*.008*vec2(.4*sin(t*2.7),sin(t*2.7+q.x*22.));
  m+=w4*.0045*vec2(sin(t*2.1+q.y*20.),sin(t*2.4+q.x*17.));
  float k=mod(t,6.5), ring=k*.95, wave=exp(-pow((r-ring)/.045,2.))*exp(-k*1.7);   /* a hit every few seconds */
  m-=dir/A*wave*.016;
  float e0=en(textureLod(u,q+m,2.5).rgb);
  float ang=atan(d.y,d.x);
  m+=e0*.0035*vec2(n(q*38.+vec2(0.,t*2.4))-.5,n(q*38.+vec2(t*2.4,7.))-.5)*2.;
  vec2 z=q+m; vec3 c=texture(u,z).rgb;
  float e=max(en(c),e0*.6), soft=en(textureLod(u,z,4.5).rgb);
  float run=n(vec2(ang*9.,r*7.-t*3.2))*.65+n(vec2(ang*21.,r*15.-t*5.5))*.35;       /* light running outwards along the streaks */
  c+=vec3(.75,.85,1.)*e*(smoothstep(.45,.85,run)*.75-.12);
  c+=vec3(.45,.55,1.)*soft*.3*(.5+.5*sin(t*2.2+r*7.));
  c+=vec3(1.,.55,.45)*blob(q,vec2(.55,.5),vec2(.3,.32))*(.05+.05*sin(t*1.7));
  c+=vec3(.8,.85,1.)*(wave*.32+exp(-r*r*70.)*(exp(-k*3.2)*.34+.07+.06*sin(t*9.)));
  for(int i=0;i<3;i++){                                                    /* sparks, three depths, flying up and away */
    float f=float(i), sc=9.+f*6.; vec2 g=vec2(q.x*sc+sin(t*.5+f*2.)*.35-t*(.12+.1*f),q.y/asp*sc+t*(.75+.4*f)); vec2 id=floor(g); float a=h(id+f*17.);
    if(a>.6){ vec2 cc=fract(g)-.5-.32*vec2(sin(a*40.+t*1.3),cos(a*60.+t)); float l=dot(cc,cc)*(1.+f*.5); c+=mix(vec3(1.,.72,.6),vec3(.85,.9,1.),fract(a*7.))*(exp(-l*420.)*1.1+exp(-l*70.)*.2)*(.55+.45*sin(t*4.+a*50.)); }
  }
  o=vec4(c,1.);
}`;
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn('hero:', gl.getShaderInfoLog(x)); return null; } return x; };
    const a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, FS); if (!a || !b) return;
    const P = gl.createProgram(); gl.attachShader(P, a); gl.attachShader(P, b); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return; gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch { return; }
    gl.generateMipmap(gl.TEXTURE_2D); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    const U = (n) => gl.getUniformLocation(P, n), uf = U('fitv'), ut = U('t'), ua = U('asp'), IW = img.naturalWidth, IH = img.naturalHeight; gl.uniform1f(ua, IW / IH);
    let small = 1; // turned down on a slow device before giving up
    const size = () => { // the same crop as the still picture (object-fit: cover with its object-position)
      const w = img.clientWidth, H = img.clientHeight; if (!w || !H) return; const d = Math.min(devicePixelRatio || 1, 1.5, 1600 / w) * small;
      c.width = Math.round(w * d); c.height = Math.round(H * d); gl.viewport(0, 0, c.width, c.height);
      const z = Math.max(w / IW, H / IH), fw = w / (IW * z), fh = H / (IH * z), [px, py] = getComputedStyle(img).objectPosition.split(' ').map((x) => parseFloat(x) / 100 || 0); gl.uniform4f(uf, (1 - fw) * px, (1 - fh) * py, fw, fh);
    };
    let on = true, raf = 0, last = 0, clock = 0, slow = 0, seen = 0, gone = false;
    const quit = () => { gone = true; cancelAnimationFrame(raf); c.remove(); };
    const tick = (now) => {
      raf = 0; if (gone || !on || document.hidden) return; raf = requestAnimationFrame(tick);
      c.style.transform = img.style.transform; // it slides with the scroll like the still one
      const gap = now - last; if (gap < 30) return; last = now; if (gap < 1000) clock += gap / 1000; // 30 pictures a second is enough and spares the battery
      gl.uniform1f(ut, clock); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!c.classList.contains('on')) c.classList.add('on');
      if (gap < 1000 && ++seen > 20) { slow = gap > 70 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 25) { slow = 0; seen = 0; if (small > 0.6) { small = 0.55; size(); } else quit(); } }
    };
    const go = () => { if (!raf && !gone && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    img.after(c); size(); addEventListener('resize', size); document.addEventListener('visibilitychange', go); c.addEventListener('webglcontextlost', quit);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }).observe(img.parentElement); go();
  };
  const ready = () => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => img.addEventListener('load', r, { once: true }))).then(() => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200)));
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true }); // after everything else, so the page opens as fast as before
})();
