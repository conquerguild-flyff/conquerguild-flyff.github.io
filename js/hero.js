/* The front page's banner moves (Alfred, 30 December 2026). The picture is CONQUER's own (logo/banner/draw.py) and is drawn live over the
   still one: clouds pass, lightning strikes, the lion's mane breathes and its eyes glow, flags wave, embers rise. A GIF this size would be
   20 MB and blurry. banner-*-map.webp says what is what: red = sky, green = what glows, blue = mane and flags. The still picture stays
   underneath: it shows until this runs, and is all there is where it can not run (no WebGL 2, or a device too slow for it). */
(() => {
  const img = document.querySelector('.hero .pic img.bg'); if (!img) return;
  const start = async () => {
    const map = new Image(); map.src = img.dataset.map.split(' ')[/tall/.test(img.currentSrc) ? 1 : 0]; try { await map.decode(); } catch { return; }
    const c = document.createElement('canvas'); c.className = 'bg live'; c.setAttribute('aria-hidden', 'true');
    const gl = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) return;
    const VS = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
    const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D u, k; uniform vec4 fitv; uniform float t; uniform float asp; uniform vec3 moon;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=0.,w=.5; for(int i=0;i<4;i++){ a+=w*n(p); p=p*2.03+vec2(17.,9.); w*=.5; } return a; }
float bolt(vec2 p,float x0,float s){ float x=x0+(n(vec2(p.y*7.,s))-.5)*.16+(n(vec2(p.y*26.,s+3.))-.5)*.05; float d=abs(p.x-x); return exp(-d*520.)+.35*exp(-d*70.); }
void main(){
  vec2 q=fitv.xy+v*fitv.zw, p=vec2(q.x,q.y/asp);                         /* where we are in the picture */
  vec3 m0=textureLod(k,q,2.).rgb; vec2 mn=vec2(moon.x,moon.y/asp), d=p-mn; float r=length(d), low=smoothstep(.5,.9,q.y);
  vec2 off=vec2(0.);
  off+=m0.b*(1.-low)*normalize(d+1e-4)*vec2(1.,asp)*.0034*sin(t*1.5-r*26.)*smoothstep(.05,.2,r);      /* the mane breathes */
  off+=m0.b*(1.-low)*.0014*vec2(sin(t*2.6+q.y*46.),sin(t*2.2+q.x*42.));
  off+=m0.b*low*vec2(.0012,.0052*asp*.6)*vec2(sin(t*4.2-q.x*150.),sin(t*4.6-q.x*170.+q.y*12.));       /* flags in the wind */
  vec3 c=texture(u,q+off).rgb; vec3 m=texture(k,q+off).rgb;
  vec2 w=vec2(fb(p*3.+t*.03),fb(p*3.+5.-t*.025)); float cl=fb(p*vec2(4.2,6.5)+w*1.7-vec2(t*.075,0.)), c2=fb(p*vec2(9.,14.)+w*2.-vec2(t*.13,t*.01));
  float sky=m.r; c*=mix(1.,.62+.95*cl,sky*.9); c+=vec3(.42,.16,.85)*sky*pow(max(cl*.75+c2*.35-.38,0.),1.4)*1.5;                /* clouds passing */
  float a=atan(d.y,d.x); c+=vec3(.62,.32,1.)*sky*smoothstep(moon.z*.98,moon.z*1.25,r)*exp(-r*3.1)*pow(n(vec2(a*7.+t*.12,t*.07))*n(vec2(a*15.-t*.17,3.)),1.2)*1.5;   /* rays turning round the moon */
  float e=m.g; c+=e*vec3(1.,.62,1.)*(.24+.3*sin(t*1.9)+.22*pow(max(sin(t*.9),0.),12.));                                       /* eyes and windows */
  float gl=mod(t,5.2)/5.2*2.6-.8, sw=exp(-pow((q.x-moon.x)/.17*.5+(q.y-moon.y)*1.1-gl+.4,2.)*90.); c+=m.b*(1.-low)*sw*vec3(.62,.42,.95)*.55;    /* light over the mane */
  float T=t/4.7, id=floor(T), f=fract(T)*4.7, on=step(.35,h(vec2(id,3.))), fl=on*(exp(-f*9.)+.8*exp(-abs(f-.17)*26.)+.4*exp(-abs(f-.34)*16.));      /* lightning */
  float bx=h(vec2(id,9.)); bx=bx<.5?mix(.06,moon.x-moon.z*1.15,bx*2.):mix(moon.x+moon.z*1.15,.98,bx*2.-1.); if(asp<1.)bx=h(vec2(id,9.));
  c+=fl*sky*(vec3(.34,.2,.62)*exp(-abs(q.x-bx)*3.2)*(.35+cl)+vec3(.95,.86,1.)*bolt(q,bx,id)*smoothstep(.62,.3,q.y+.12*h(vec2(id,5.)))); c+=fl*(1.-sky)*c*.35;
  float fg=fb(p*vec2(3.2,8.)+vec2(-t*.055,sin(t*.1)*.2)); c+=vec3(.36,.13,.72)*smoothstep(.5,.86,q.y)*smoothstep(1.05,.8,q.y)*pow(fg,1.6)*.62;       /* mist over the army */
  for(int i=0;i<4;i++){ float fi=float(i), sc=9.+fi*6.5; vec2 g=vec2(p.x*sc+sin(t*.45+fi*2.+p.y*5.)*.4-t*(.16+.1*fi),p.y*sc+t*(.62+.34*fi)); vec2 ii=floor(g); float a2=h(ii+fi*17.);   /* embers rising */
    if(a2>(asp<1.?.76:.6)){ vec2 cc=fract(g)-.5-.32*vec2(sin(a2*40.+t*1.3),cos(a2*60.+t)); float l=dot(cc,cc)*(1.+fi*.4); c+=mix(vec3(1.,.6,.95),vec3(.8,.75,1.),fract(a2*7.))*(exp(-l*460.)*1.15+exp(-l*70.)*.2)*(.5+.5*sin(t*3.6+a2*50.)); } }
  c*=1.+.6*smoothstep(.42,.68,q.y)*step(1.,asp);                          /* the page darkens the lower half for the big name: castles and army stay visible */
  o=vec4(c,1.);
}`;
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn('hero:', gl.getShaderInfoLog(x)); return null; } return x; };
    const a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, FS); if (!a || !b) return;
    const P = gl.createProgram(); gl.attachShader(P, a); gl.attachShader(P, b); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return; gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    for (const [n, pic] of [[1, map], [0, img]]) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); } catch { return; }
    gl.generateMipmap(gl.TEXTURE_2D); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); }
    const U = (n) => gl.getUniformLocation(P, n), uf = U('fitv'), ut = U('t'), ua = U('asp'), IW = img.naturalWidth, IH = img.naturalHeight; gl.uniform1f(ua, IW / IH); gl.uniform1i(U('u'), 0); gl.uniform1i(U('k'), 1); gl.uniform3f(U('moon'), ...(IW > IH ? [0.6806, 0.2946, 0.2139] : [0.5, 0.5378, 0.3667])); // where the moon is, and how big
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
    (img.closest('picture') || img).after(c); size(); addEventListener('resize', size); document.addEventListener('visibilitychange', go); c.addEventListener('webglcontextlost', quit);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }).observe(img); go();
  };
  const ready = () => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => img.addEventListener('load', r, { once: true }))).then(() => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200)));
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true }); // after everything else, so the page opens as fast as before
})();
