// Velvet curtain: one WebGL quad. open 0 = closed, 1 = parted. Touching it sends ripples through the folds.
const Curtain = (() => {
  const cv = document.getElementById('curtain'), gl = cv.getContext('webgl', {alpha: true, premultipliedAlpha: true});
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let open = 0, vel = 0, goal = 0, color = [.55, .07, .19], px = .5, amp = 0, U, last = 0, dirty = true, waiters = [];
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;
uniform float o,t,asp,px,amp;uniform vec3 c;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){
 float s=v.x<.5?v.x:1.-v.x;
 float y=v.y;
 float lag=sin(clamp(o,0.,1.)*3.1416);
 float w=.503-.45*o+lag*.09*(1.-y)*(1.-y)+o*.012*sin(y*5.+1.);
 float d=w-s;
 if(d<0.){gl_FragColor=vec4(0.,0.,0.,.55*exp(d*26.)*min(1.,o*5.));return;}
 float u=s/w, n=max(4.,floor(6.*asp));
 float side=v.x<.5?0.:7.;
 float dist=abs(v.x-px);
 float rip=amp*exp(-dist*7.)*sin(dist*38.-t*9.)*(.35+.65*(1.-y));
 float f=u*n+.16*sin(y*2.6+t*.55+u*5.+side)*(1.2-y)+.1*sin(u*11.+side)+rip*.9;
 float a=f*6.2832;
 float ht=.5+.5*sin(a), slope=cos(a);
 float fine=.5+.5*sin(a*2.7+y*1.6+side);
 float lit=.16+.62*pow(ht,1.6)+.16*max(0.,slope)*ht+.07*fine;
 lit*=mix(.62,1.12,smoothstep(0.,.75,y))*(1.-.42*smoothstep(.84,1.,y));
 float glow=exp(-pow((v.x-.5)*1.7,2.)-pow((y-.52)*1.8,2.)*1.4);
 lit*=.62+.62*glow;
 vec3 col=c*lit*1.5;
 col+=vec3(1.,.72,.6)*pow(ht,9.)*.10*glow;
 col+=(h(gl_FragCoord.xy)-.5)*.025;
 col*=1.-.55*exp(-d*90.);
 gl_FragColor=vec4(col,1.);
}`));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(p, n);
  }
  const size = () => { const k = Math.min(devicePixelRatio, 2) * .75; cv.width = innerWidth * k; cv.height = innerHeight * k; dirty = true; };
  addEventListener('resize', size); size();
  addEventListener('pointermove', e => { if (goal < .5) { px += (e.clientX / innerWidth - px) * .3; amp = Math.min(.5, amp + .03); } });
  addEventListener('pointerdown', e => { if (goal < .5) { px = e.clientX / innerWidth; amp = .7; } });
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    const moving = Math.abs(goal - open) > .0015 || Math.abs(vel) > .002;
    if (moving) { vel += ((goal - open) * 30 - vel * 9) * dt; open += vel * dt; if (calm) { open = goal; vel = 0; } }
    else if (open !== goal) { open = goal; vel = 0; dirty = true; }
    if (Math.abs(goal - open) < .06) waiters.splice(0).forEach(f => f());
    amp *= .975;
    if (!moving && !dirty && (goal > .5 || calm)) return;
    dirty = false;
    if (!gl) { cv.style.background = `rgb(${color.map(x => x * 200)})`; cv.style.opacity = 1 - open; return; }
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform1f(U('o'), open); gl.uniform1f(U('t'), calm ? 0 : now / 1000); gl.uniform1f(U('asp'), cv.width / cv.height);
    gl.uniform1f(U('px'), px); gl.uniform1f(U('amp'), calm ? 0 : amp); gl.uniform3fv(U('c'), color);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(tick);
  const to = g => { goal = g; return new Promise(r => { if (Math.abs(g - open) < .06) r(); else waiters.push(r); }); };
  return {part: () => to(1), close: () => to(0), color(hex) { color = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255); dirty = true; }};
})();
