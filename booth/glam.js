// Glam: smooths skin while keeping eyes, brows, lips and hair crisp, then lights the picture.
// It never lightens or shifts anyone's skin colour on purpose: smoothing keeps the local average.
const GLAM = [{name: 'Off'}, {name: 'Natural', tone: 0}, {name: 'Black and white', tone: 8}, {name: 'Golden', tone: 9}, {name: 'Rose', tone: 10}, {name: 'Flash', tone: 11}];
function makeSmooth() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', {preserveDrawingBuffer: true}); if (!gl) return src => src;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D s;uniform float asp,k;
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
float skin(vec3 c){
 float cb=-.169*c.r-.331*c.g+.5*c.b, cr=.5*c.r-.419*c.g-.081*c.b, y=max(L(c),.08);
 cb/=mix(1.,y*1.7,.45);cr/=mix(1.,y*1.7,.45);
 return smoothstep(.0,.035,cr)*(1.-smoothstep(.20,.28,cr))*smoothstep(-.27,-.19,cb)*(1.-smoothstep(-.01,.02,cb))*smoothstep(.05,.14,L(c));
}
void main(){
 vec3 c=texture2D(s,v).rgb;float l=L(c);
 vec3 sum=c;float w=1.,sk=skin(c),sw=1.;
 float tol=mix(420.,130.,k)/mix(.35,1.,l);
 for(int i=0;i<40;i++){
  float f=float(i);float q=sqrt((f+.5)/40.)*.0155;float g=f*2.39996;
  vec3 d=texture2D(s,v+vec2(cos(g),sin(g)*asp)*q).rgb;vec3 e=d-c;
  float n=exp(-dot(e,e)*tol);sum+=d*n;w+=n;sk+=skin(d);sw+=1.;
 }
 vec3 base=sum/w;sk=smoothstep(.25,.7,sk/sw);
 vec3 fine=c-base;
 vec3 o=base+fine*mix(.55,.12,k);
 gl_FragColor=vec4(mix(c,o,sk*smoothstep(0.,.15,k)),1.);
}`));
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  const uA = gl.getUniformLocation(p, 'asp'), uK = gl.getUniformLocation(p, 'k');
  return (src, k) => {
    if (cv.width !== src.width || cv.height !== src.height) { cv.width = src.width; cv.height = src.height; }
    gl.viewport(0, 0, cv.width, cv.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.uniform1f(uA, cv.width / cv.height); gl.uniform1f(uK, k); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
  };
}
