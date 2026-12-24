// Photo filters as one shader, so the live preview and the saved print always match.
const FILTERS = ['Natural', 'Soft glow', 'Mono', 'Noir', 'Seventies', 'Icy', 'Riso', 'Prism'];
function makeFX() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', {preserveDrawingBuffer: true});
  if (!gl) return src => src;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D s,lut;uniform vec2 r;uniform float n;uniform int m;
vec3 cell(vec3 c,float b){return texture2D(lut,vec2((b*n+c.r*(n-1.)+.5)/(n*n),(c.g*(n-1.)+.5)/n)).rgb;}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec3 blur(float k){vec3 a=vec3(0.);for(int i=0;i<16;i++){float f=float(i);float q=sqrt((f+.5)/16.)*k;float g=f*2.4;a+=texture2D(s,v+vec2(cos(g),sin(g)*r.x/r.y)*q).rgb;}return a/16.;}
void main(){
 vec3 c=texture2D(s,v).rgb;float l=L(c);
 vec2 e=v-.5;float vig=1.-dot(e,e)*1.1;
 float gr=h(floor(v*540.*vec2(1.,r.y/r.x)))-.5;
 if(m==1){vec3 b=blur(.018);c=mix(c,b,.38);c=1.-(1.-c)*(1.-b*b*.42);c*=vec3(1.03,1.,.97);}
 else if(m==2){c=vec3(smoothstep(-.04,1.02,l));}
 else if(m==3){l=smoothstep(.12,.86,l);c=vec3(l*vig+gr*.13);}
 else if(m==4){c=mix(vec3(l),c,.8);c=c*vec3(1.06,.92,.68)+vec3(.13,.07,.06);c*=mix(1.,vig,.7);c+=gr*.06;}
 else if(m==5){c=mix(vec3(l),c,.62);c=mix(c*vec3(.72,.95,1.15),c*vec3(.98,1.05,1.12),l);c=(c-.5)*1.12+.54;}
 else if(m==6){
  vec2 q=vec2(v.x,v.y*r.y/r.x)*105.;mat2 R=mat2(.924,.383,-.383,.924);vec2 g=fract(R*q)-.5;
  float dot1=smoothstep(.06,-.06,length(g)-sqrt(max(0.,1.-l*1.12))*.68);
  vec3 paper=vec3(1.,.95,.86),pink=vec3(1.,.36,.47),ink=vec3(.1,.13,.42);
  c=mix(paper,pink,smoothstep(.85,.3,l)*.85);c=mix(c,ink,dot1*smoothstep(.72,.3,l));}
 else if(m==7){float d=.012+.02*dot(e,e);c=vec3(texture2D(s,v+vec2(d,0.)).r,c.g,texture2D(s,v-vec2(d,0.)).b);c=(c-.5)*1.12+.52;}
 else if(m==8){vec3 b=blur(.02);float q=dot(c,vec3(.46,.44,.10)),bl=dot(b,vec3(.46,.44,.10));q=pow(q,.86);q=mix(q,smoothstep(.02,.97,q),.75);q=1.-(1.-q)*(1.-bl*bl*.22);c=vec3(q);}
 else if(m==9){vec3 b=blur(.02);c=1.-(1.-c)*(1.-b*b*.24);c=mix(c,smoothstep(0.,1.,c),.3);c*=mix(vec3(1.02,.96,.86),vec3(1.04,1.,.90),l);c*=mix(1.,vig,.3);}
 else if(m==10){vec3 b=blur(.022);c=1.-(1.-c)*(1.-b*b*.22);c=mix(vec3(L(c)),c,.92);c+=vec3(.035,.0,.022)*(1.-l);c*=vec3(1.02,.975,1.0);}
 else if(m==11){c=mix(c,smoothstep(.03,.95,c),.6);c=mix(vec3(L(c)),c,1.08);c*=mix(1.06,.72,smoothstep(.05,.42,dot(e,e)));}
 else if(m==20){float b=c.b*(n-1.),b0=floor(b);c=mix(cell(c,b0),cell(c,min(b0+1.,n-1.)),b-b0);}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`));
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const slot = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return gl.getParameter(gl.TEXTURE_BINDING_2D); };
  gl.activeTexture(gl.TEXTURE1); slot(); gl.activeTexture(gl.TEXTURE0); slot(); gl.uniform1i(gl.getUniformLocation(p, 'lut'), 1); const uN = gl.getUniformLocation(p, 'n'), tables = new WeakMap();
  const useTable = t => { gl.activeTexture(gl.TEXTURE1); if (tables.has(t)) gl.bindTexture(gl.TEXTURE_2D, tables.get(t)); else { tables.set(t, slot()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, t.n * t.n, t.n, 0, gl.RGB, gl.UNSIGNED_BYTE, t.data); } gl.activeTexture(gl.TEXTURE0); gl.uniform1f(uN, t.n); };
  const uR = gl.getUniformLocation(p, 'r'), uM = gl.getUniformLocation(p, 'm');
  let up = null;
  // m is a filter number or a LUT; same=true skips the upload when the source was just sent
  return (src, m, same) => {
    if (cv.width !== src.width || cv.height !== src.height) { cv.width = src.width; cv.height = src.height; }
    gl.viewport(0, 0, cv.width, cv.height);
    if (!same || up !== src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); up = src; }
    gl.uniform2f(uR, cv.width, cv.height); if (m.data) useTable(m); gl.uniform1i(uM, m.data ? 20 : m);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cv;
  };
}

// Puts people on a backdrop. key: 0 uses the AI mask, 1 keys out green, 2 keys out blue.
function makeComp() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', {preserveDrawingBuffer: true}); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D s,m,b;uniform float asp,key,k,blur;
void main(){
 vec3 c=texture2D(s,v).rgb,bg;float a;
 if(blur>.5){bg=vec3(0.);float w=0.;for(int i=0;i<28;i++){float f=float(i);float q=sqrt((f+.5)/28.)*.045;float g=f*2.4;vec2 u=v+vec2(cos(g),sin(g)*asp)*q;float n=1.02-texture2D(m,u).r*step(key,.5);bg+=texture2D(b,u).rgb*n;w+=n;}bg/=w;}
 else bg=texture2D(b,v).rgb;
 if(key<.5){
  float t=0.,w=0.;
  for(int i=0;i<16;i++){float f=float(i);float q=sqrt(f/16.)*.014;float g=f*2.4;vec2 u=v+vec2(cos(g),sin(g)*asp)*q;vec3 d=texture2D(s,u).rgb-c;float n=exp(-dot(d,d)*30.);t+=texture2D(m,u).r*n;w+=n;}
  a=smoothstep(.38,.74,t/w);
 }else{
  float main_=key<1.5?c.g:c.b,oth=key<1.5?max(c.r,c.b):max(c.r,c.g);
  float d=(main_-oth)/max(main_,.12);
  a=1.-smoothstep(.30/k-.14,.30/k+.06,d);
  if(key<1.5)c.g=min(c.g,mix(oth,c.g,.15));else c.b=min(c.b,mix(oth,c.b,.15));
 }
 c=mix(c,bg,.10*(1.-a));
 gl_FragColor=vec4(mix(bg,c,a),1.);
}`));
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(p, n), u = {asp: U('asp'), key: U('key'), k: U('k'), blur: U('blur')};
  const tex = ['s', 'm', 'b'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.uniform1i(U(n), i); return t; });
  const put = (i, src) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); };
  const fit = document.createElement('canvas'), none = Object.assign(document.createElement('canvas'), {width: 1, height: 1}); let fitted = '';
  return (src, mask, scene, {key = 0, strength = 1} = {}) => {
    const W = src.width, H = src.height; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    put(0, src); put(1, mask || none);
    if (scene.blur) { put(2, src); fitted = ''; }
    else { const art = scene.art(), id = scene.name + W + 'x' + H; if (fitted !== id) { fit.width = W; fit.height = H; const k = Math.max(W / art.width, H / art.height), w = W / k, h = H / k; fit.getContext('2d').drawImage(art, (art.width - w) / 2, (art.height - h) / 2, w, h, 0, 0, W, H); put(2, fit); fitted = id; } }
    gl.viewport(0, 0, W, H); gl.uniform1f(u.asp, W / H); gl.uniform1f(u.key, key); gl.uniform1f(u.k, strength); gl.uniform1f(u.blur, scene.blur ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
  };
}
