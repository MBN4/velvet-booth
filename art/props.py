from kit import *
# Units are eye distances: the eyes are at x = -.5 and .5, z = 0. The camera looks straight at the face.
PX=int(os.environ.get('PX','640')); SP=int(os.environ.get('SP','64')); import json; META={}
if os.path.exists(H+'/props.json'): META=json.load(open(H+'/props.json'))
def start(hdr=.8,rot=30,env='studio_small_03_1k'):
    s=reset(PX,SP,alpha=True); s.view_settings.look='None'; s.view_settings.view_transform='Khronos PBR Neutral'; world(env,hdr*.6,rot); light((-3,-5,5),(0,0,.5),size=2.2,power=150,color='#fff3e4'); light((4,-5,1),(0,0,0),size=2.5,power=45,color='#e8f0ff'); light((0,3,5),(0,0,1),size=2,power=110)
def shot(name,w,h,cz):
    s=bpy.context.scene; s.render.resolution_x=PX if w>=h else int(PX*w/h); s.render.resolution_y=int(PX*h/w) if w>=h else PX
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o); d.sensor_fit='AUTO'; o.location=(0,-40,cz); o.rotation_euler=(math.pi/2,0,0); d.lens=36*40/max(w,h); d.clip_end=200; s.camera=o; META[name]=[w,h,cz]; json.dump(META,open(H+'/props.json','w')); render('p-'+name)
def rim(pts,wr,wd,m,closed=True,bend=.1,k=2.6,n=14,taper=None):
    P=np.array(pts,float); N=len(P); d=np.roll(P,-1,0)-np.roll(P,1,0)
    if not closed: d[0]=P[1]-P[0]; d[-1]=P[-1]-P[-2]
    d/=np.linalg.norm(d,axis=1)[:,None]; nn=np.stack([d[:,1],-d[:,0]],1); a=np.arange(n)/n*TAU; c=np.sign(np.cos(a))*np.abs(np.cos(a))**(2/k); s=np.sign(np.sin(a))*np.abs(np.sin(a))**(2/k); t=np.ones(N) if taper is None else np.array(taper)
    x=P[:,0,None]+nn[:,0,None]*c*wr*t[:,None]; z=P[:,1,None]+nn[:,1,None]*c*wr*t[:,None]; y=s*wd*t[:,None]+bend*x**2; V=np.stack([x,y,z],-1); f=gridf(n,N,True)
    if closed: i=np.arange(n); f=np.concatenate([f,np.stack([(N-1)*n+i,(N-1)*n+(i+1)%n,(i+1)%n,i],1)])
    return mesh(V,f,m)
def lens(pts,m,bulge=0,bend=.1,y=0,grad=None):
    P=np.array(pts,float); c=P.mean(0); K=10; r=np.linspace(0,1,K); X=c[0]+(P[None,:,0]-c[0])*r[:,None]; Z=c[1]+(P[None,:,1]-c[1])*r[:,None]; Y=y+bend*X**2-bulge*(1-r[:,None]**2)*np.ones_like(X); return mesh(np.stack([X,Y,Z],-1),gridf(len(P),K,True)[:,::-1],m)
def tint(c1,c2,a1=.94,a2=.8,rough=.04,z0=-.6,z1=.45):
    def f(t,p):
        g=t.nodes.new('ShaderNodeNewGeometry'); q=t.nodes.new('ShaderNodeSeparateXYZ'); m=t.nodes.new('ShaderNodeMapRange'); m.inputs[1].default_value=z0; m.inputs[2].default_value=z1; r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(*rgb(c2)[:3],a2); r.color_ramp.elements[1].color=(*rgb(c1)[:3],a1); L=t.links; L.new(g.outputs['Position'],q.inputs[0]); L.new(q.outputs[2],m.inputs[0]); L.new(m.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); L.new(r.outputs[1],p.inputs['Alpha'])
    return mat('lens',c1,rough,0,node=f,coat=1,coatr=.02)
GOLD=lambda r=.18:mat('gold','#e9b659',r,1)
def oval(cx,cz,a,b,k=2,n=90,shear=0,drop=0):
    t=np.arange(n)/n*TAU; x=np.sign(np.cos(t))*np.abs(np.cos(t))**(2/k)*a; z=np.sign(np.sin(t))*np.abs(np.sin(t))**(2/k)*b; z=z+shear*x; x=x*(1+drop*z); return np.stack([cx+x,cz+z],1)
def both(f):
    for s in (-1,1): f(s)
def temples(m,x,z,w=.05,h=.06): both(lambda s: rim([(s*x,z),(s*(x+.12),z-.005),(s*(x+.2),z-.03)],h,w,m,False,bend=.35))
def aviator():
    start(); g=GOLD(.14); L=tint('#15130f','#6b5230',.97,.78)
    def lp(s):
        p=oval(0,0,.46,.42,2.35,120); x,z=p[:,0],p[:,1]; z=np.where(z<0,z*1.22,z*.8); x=x*(1+.16*z)-.13*z; return np.stack([s*(.56+x),-.12+z],1)
    both(lambda s:(rim(lp(s),.022,.025,g),lens(lp(s),L))); rim([(-.12+i*.024,.1+.02*math.sin(i/10*math.pi)) for i in range(11)],.018,.02,g,False); rim([(-.3+i*.06,.265+.012*math.sin(i/10*math.pi)) for i in range(11)],.018,.02,g,False); temples(g,1.0,.1,.03,.025); shot('aviator',2.7,1.3,-.08)
def wayfarer():
    start(); m=mat('a','#0a0a0c',.12,0,coat=1,coatr=.03); L=tint('#0c0d12','#3b3f4c',.98,.84)
    def lp(s,g=0): p=oval(0,0,.43+g,.33+g,3.2); p[:,0]*=1+.16*p[:,1]; p[:,1]+=.1*p[:,0]; p[:,0]=s*(p[:,0]+.55); p[:,1]-=.07; return p
    both(lambda s:(rim(lp(s,.05),.092,.07,m),lens(lp(s,.03),L))); rim([(-.16+i*.032,.09+.03*math.sin(i/10*math.pi)) for i in range(11)],.06,.07,m,False); temples(m,1.04,.17,.06,.08); st=mat('s','#d9dde2',.2,1); both(lambda s: rim([(s*.93,.21),(s*1.0,.22)],.016,.09,st,False)); shot('wayfarer',2.75,1.15,-.05)
def hearts():
    start(); m=mat('r','#d3122f',.12,0,coat=1,coatr=.03); L=tint('#7d0a1f','#ff6a80',.9,.7)
    def hp(s,k): t=np.arange(140)/140*TAU; return np.stack([s*.57+k*.0315*16*np.sin(t)**3,-.05+k*.0325*(13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t))],1)
    both(lambda s:(rim(hp(s,1),.055,.07,m,k=2.2),lens(hp(s,.97),L))); rim([(-.14+i*.028,.12+.02*math.sin(i/10*math.pi)) for i in range(11)],.045,.05,m,False); temples(m,1.05,.17,.05,.055); shot('hearts',2.85,1.35,-.06)
def glitter(c): return lambda t,p:(lambda v,n,b:(v.inputs.__getitem__('Scale').__setattr__('default_value',55),t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Object'],v.inputs[0]),t.links.new(v.outputs['Color'],n.inputs['Color']),n.inputs['Strength'].__setattr__('default_value',.55),t.links.new(n.outputs[0],p.inputs['Normal'])))(t.nodes.new('ShaderNodeTexVoronoi'),t.nodes.new('ShaderNodeNormalMap'),None)
def star(R0,r0,n=5,rot=math.pi/2,sub=14):
    P=[(math.cos(rot+i*math.pi/n)*(R0 if i%2==0 else r0),math.sin(rot+i*math.pi/n)*(R0 if i%2==0 else r0)) for i in range(2*n)]; P=np.array(P); return np.concatenate([P[i]+(np.roll(P,-1,0)[i]-P[i])*np.linspace(0,1,sub,endpoint=False)[:,None] for i in range(2*n)])
def rnd_poly(p,k=6):
    for _ in range(k): p=(np.roll(p,1,0)+2*p+np.roll(p,-1,0))/4
    return p
def stars():
    start(); m=mat('g','#f0b93c',.22,1,node=glitter(0)); L=tint('#4a2c80','#c86bd8',.92,.74)
    both(lambda s:(rim(rnd_poly(star(.6,.36))+[s*.6,-.06],.06,.07,m,k=2.2),lens(rnd_poly(star(.58,.34))+[s*.6,-.06],L))); rim([(-.2+i*.04,.05+.02*math.sin(i/10*math.pi)) for i in range(11)],.045,.05,m,False); shot('stars',2.75,1.4,-.03)
def rounds():
    start(); g=GOLD(.14); L=tint('#b3324f','#ff9a86',.72,.6); both(lambda s:(rim(oval(s*.54,-.06,.4,.4),.024,.03,g),lens(oval(s*.54,-.06,.4,.4),L))); rim([(-.15+i*.03,.05+.05*math.sin(i/10*math.pi)) for i in range(11)],.02,.02,g,False); temples(g,.95,.02,.03,.022); shot('rounds',2.5,1.1,-.06)
def movie():
    start(.7); m=mat('c','#f6f2ea',.75,node=noisebump(60,.08,.004)); 
    def fr(): 
        out=[(-1.22,.36),(1.22,.36),(1.22,-.02),(1.05,-.42),(.3,-.42),(.14,-.12),(-.14,-.12),(-.3,-.42),(-1.05,-.42),(-1.22,-.02)]; P=np.array(out,float); Q=np.concatenate([P[i]+(np.roll(P,-1,0)[i]-P[i])*np.linspace(0,1,12,endpoint=False)[:,None] for i in range(len(P))]); return rnd_poly(Q,5)
    c=bpy.data.curves.new('f','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.02; c.bevel_depth=.006
    for P in (fr(),oval(-.56,-.03,.42,.26,5),oval(.56,-.03,.42,.26,5)): s=c.splines.new('POLY'); s.points.add(len(P)-1); [setattr(a,'co',(p[0],p[1],0,1)) for a,p in zip(s.points,P)]; s.use_cyclic_u=True
    o=bpy.data.objects.new('f',c); bpy.context.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,0); c.materials.append(m); lens(oval(-.56,-.03,.43,.27,5),mat('r','#c9001c',.12,coat=.6,alpha=.86),.02,0,-.035); lens(oval(.56,-.03,.43,.27,5),mat('b','#0070c4',.12,coat=.6,alpha=.86),.02,0,-.035); shot('movie',2.65,1.0,-.02)
def band(z0,m,r=1.28,h=1.55,w=.06,a0=.12):  # a headband over the head
    t=np.linspace(math.pi*(1-a0),math.pi*a0,60); rim(np.stack([np.cos(t)*r,z0+np.sin(t)*h],1),w,.09,m,False,bend=0)
def ear(s,base,tip,w,m,inner,bulge=.22,lean=.1,mi=.72,p=.9):
    def fn(k,dy):
        def g(U,V): u=U*2-1; wd=w*k*(np.sin(np.clip((1-V)**p,0,1)*1.571)); cx=base[0]+(tip[0]-base[0])*V+lean*np.sin(V*3.14); return s*(cx+u*wd),dy-bulge*(1-u*u)*(-1 if dy<0 else 1)*np.clip(1-V*.7,0,1),base[1]+(tip[1]-base[1])*(V*(k if k==1 else .93)+(0 if k==1 else .015))
        return g
    surf(fn(1,.1),40,50,m); surf(fn(1,.02) if False else fn(1,.09),40,50,m); surf(lambda U,V:(lambda q:(q[0],q[1]-.13,q[2]))(fn(mi,.1)(U,V)),40,50,inner)
def fur(n,fn,cols,w=.006,seg=9,seed=1,rough=.45,name='fur'):
    r=np.random.RandomState(seed); V=[];F=[]; g=gridf(2,seg); t=np.linspace(0,1,seg)
    for i in range(n):
        P=fn(r,t); d=np.gradient(P[:,[0,2]],axis=0); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; q=np.stack([d[:,1],np.zeros(seg),-d[:,0]],1)*(w*(1-t**2*.85)*r.uniform(.7,1.3))[:,None]; V.append(np.stack([P-q,P+q],1).reshape(-1,3)); F.append(g+i*2*seg)
    return mesh(np.concatenate(V),np.concatenate(F),mat(name,'#fff',rough,0,node=vary(cols),sheen=.08))
def fuzz_on(o,n,l,cols,seed=1,down=.3,w=.006):   # short fur on a surface
    dg=bpy.context.evaluated_depsgraph_get(); me=o.evaluated_get(dg).to_mesh(); M=np.array(o.matrix_world); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); no=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('normal',no); co=co.reshape(-1,3)@M[:3,:3].T+M[:3,3]; no=no.reshape(-1,3)@np.linalg.inv(M[:3,:3]); no/=np.linalg.norm(no,axis=1)[:,None]+1e-9; no*=np.where(no[:,1]>0,-1,1)[:,None]; me.calc_loop_triangles(); tr=np.array([t.vertices[:] for t in me.loop_triangles]); ar=np.linalg.norm(np.cross(co[tr[:,1]]-co[tr[:,0]],co[tr[:,2]]-co[tr[:,0]]),axis=1); R1=np.random.RandomState(seed); pick=R1.choice(len(tr),n,p=ar/ar.sum()); k=[0]
    def fn(r,t):
        i=tr[pick[k[0]]]; k[0]+=1; a,b=r.rand(2); 
        if a+b>1: a,b=1-a,1-b
        p=co[i[0]]*(1-a-b)+co[i[1]]*a+co[i[2]]*b; d=no[i].mean(0)+r.randn(3)*.45+np.array([0,-.25,-down]); d/=np.linalg.norm(d)+1e-9; L=l*r.uniform(.6,1.2); return p+d*L*t[:,None]+np.stack([0*t,0*t,-down*L*.5*t**2],1)
    return fur(n,fn,cols,w,5,seed)
def cat():
    start(); v=mat('v','#141217',.75,sheen=.6); i=mat('i','#e88fa0',.7,sheen=.5); band(.62,mat('b','#121014',.35,coat=.4)); 
    both(lambda s: ear(s,(.72,2.0),(1.08,3.02),.4,v,i,lean=-.02)); k=len(bpy.data.objects); [fuzz_on(o,5200,.06,['#17141a','#221e26','#0e0c10'],3,.05,.005) for o in list(bpy.data.objects) if o.type=='MESH' and o.data.materials and o.data.materials[0].name.startswith('v')]; shot('cat',2.95,1.95,2.25)
def catnose():
    start(); n=mat('n','#e77d92',.25,coat=.8); surf(lambda U,V:((U*2-1)*.17*np.sqrt(np.clip(1-V*.9,0,1))*(1-.3*(V<.05)),-.12*np.sin(V*3.14)*np.cos((U*2-1)*1.4)-.02,-.42-V*.2),30,30,n)
    def w(r,t): s=r.choice([-1,1]); a=r.uniform(-.3,.3); x=.28+t*1.05; return np.stack([s*x,-.2-.1*np.sin(t*3)+0*t,-.62+a*.35+(a*.75)*t-.1*t*t],1)
    fur(26,w,['#ffffff','#f4f0ea'],.012,16,5); shot('catnose',2.9,.95,-.62)
def bunny():
    start(); v=mat('v','#fbf6f2',.8,sheen=.6); i=mat('i','#f4a9b8',.75,sheen=.5); band(.62,mat('b','#fdf8f4',.5)); both(lambda s: ear(s,(.42,1.95),(.72,4.1),.34,v,i,lean=.12,mi=.62,p=.62)); [fuzz_on(o,8000,.07,['#ffffff','#f6efe9','#fffaf5'],3,.05,.006) for o in list(bpy.data.objects) if o.type=='MESH' and o.data.materials and o.data.materials[0].name.startswith('v')]; shot('bunny',2.95,3.0,2.75)
def crown():
    start(2.2,200,'st_fagans_interior_1k'); g=GOLD(.16); R0=1.25; dip=.22
    def fn(U,V): a=(U-.5)*math.pi*1.02; tall=.62+.5*np.abs(np.cos((U*5)*math.pi))**1.6; fl=1+.1*V; return np.sin(a)*R0*fl,-np.cos(a)*R0*.75*fl,1.28-dip*np.cos(a)+V*tall
    o=surf(fn,260,30,g); o.modifiers.new('s','SOLIDIFY').thickness=.05
    for z,w in ((1.33,.055),(1.62,.03)): t=(np.linspace(0,1,120)-.5)*math.pi*1.02; tube([(math.sin(a)*(R0+.03),-math.cos(a)*(R0+.03)*.75-.02,z-dip*math.cos(a)) for a in t],w,g)
    J=[mat('j',c,.04,0,coat=1,coatr=.01,glowc=c,glow=.12) for c in ('#c50f2e','#0b4fc0','#0c8a55')]; pe=mat('p','#f7f0e6',.18,coat=1)
    for i in range(6): a=(i/5-.5)*math.pi*.98; sphere((math.sin(a)*R0*1.1,-math.cos(a)*R0*.75*1.1,1.28-dip*math.cos(a)+1.2),.085,pe,28)
    for i in range(9): a=(i/8-.5)*math.pi*.92; o=sphere((math.sin(a)*(R0+.07),-math.cos(a)*(R0+.07)*.75,1.475-dip*math.cos(a)),.085 if i%2==0 else .055,J[i%3],14 if i%2==0 else 24,(1,.6,1),smooth=i%2==1)
    for i in range(5): a=((i+.5)/5-.5)*math.pi*.98; sphere((math.sin(a)*(R0+.06)*1.03,-math.cos(a)*(R0+.06)*.77,1.8-dip*math.cos(a)),.05,pe,20)
    shot('crown',3.05,1.75,1.78)
def tiara():
    start(2.2,200,'st_fagans_interior_1k'); s=mat('s','#eef1f5',.1,1); d=mat('d','#f4f9ff',.02,.75,coat=1); R0=1.2
    def P(a,z): return (math.sin(a)*R0,-math.cos(a)*R0*.7,1.55-.12*math.cos(a)+z)
    A=np.linspace(-1.25,1.25,120)
    for z,w in ((0,.03),(.12,.02)): tube([P(a,z) for a in A],w,s)
    for a in np.linspace(-1.22,1.22,37): sphere(P(a,.06),.034,d,8,smooth=False)
    for i in range(-4,5): c=i*.26; h=.78-abs(i)*.135; q=np.linspace(0,1,40); tube([P(c+.12*math.sin(t*math.pi*2)*(1-t*.2),.12+h*t) for t in q],.014,s); tube([P(c-.12*math.sin(t*math.pi*2)*(1-t*.2),.12+h*t) for t in q],.014,s); sphere(P(c,.16+h),.075-abs(i)*.007,d,9,(1,.7,1.35),False); sphere(P(c,.12+h*.27),.045,d,8,smooth=False); sphere(P(c,.12+h*.74),.045,d,8,smooth=False)
    shot('tiara',2.8,1.3,1.95)
def party():
    start(); r=random.Random(2); K=['#ff4f6d','#ffd23f','#22b8b0','#fff8ee']; n=48
    def fn(U,V): a=(U-.5)*TAU; R0=.8*(1-V)+.01; return np.sin(a)*R0,-np.cos(a)*R0,1.5-.14*np.cos(a)*(1-V)+V*2.0
    ms=[mat('c',c,.35,coat=.4,node=noisebump(90,.03,.002)) for c in K[:3]]; o=surf(fn,241,81,ms[2]); o.data.materials.append(ms[1]); o.data.materials.append(ms[0]); F=np.arange(240*80).reshape(80,240); idx=np.zeros(240*80,np.int32); u=(F%240)/240; v=(F//240)/80; q=np.floor((u*6+v*2.4)%3).astype(int); o.data.polygons.foreach_set('material_index',q.ravel()); 
    for i in range(70):
        a=r.uniform(-1.5,1.5); v0=r.uniform(.04,.85); R0=.8*(1-v0)+.02; sphere((math.sin(a)*R0,-math.cos(a)*R0,1.5-.14*math.cos(a)*(1-v0)+v0*2),.028,mat('w','#fffaf0',.4),12,(1,.5,1))
    def pom(r_,t): d=r_.randn(3); d/=np.linalg.norm(d); return np.array([0,0,3.52])+d*(.05+.27*t[:,None])*1.0+np.stack([0*t,0*t,-.03*t*t],1)
    fur(1900,pom,['#ffd23f','#ffe27a','#ffb92e'],.012,5,4)
    def fr(r_,t): a=r_.uniform(-1.62,1.62); d=r_.randn(3)*.5+[math.sin(a),-math.cos(a),-.5]; d=d/np.linalg.norm(d); return np.array([math.sin(a)*.8,-math.cos(a)*.8,1.5-.14*math.cos(a)])+d*t[:,None]*.15
    fur(2600,fr,['#fffaf0','#ffd23f','#ffe9a8'],.009,5,6); shot('party',2.1,2.75,2.5)
def tophat():
    start(1.0); m=mat('m','#141218',.36,0,sheen=.12,sheenr=.3,node=noisebump(260,.12,.002,2)); rb=mat('r','#a3122e',.32,sheen=.6)
    prof=[(1.12,0),(1.1,.05),(1.07,.4),(1.05,.9),(1.08,1.4),(1.16,1.72),(1.18,1.78),(1.14,1.82),(.9,1.83),(0,1.83)]; Z=np.array(prof)
    def body(U,V): a=U*TAU; i=V*(len(prof)-1); R0=np.interp(i,range(len(prof)),Z[:,0]); z=np.interp(i,range(len(prof)),Z[:,1]); return np.sin(a)*R0,-np.cos(a)*R0*.9,1.55+z-.13*np.cos(a)*(1-z/1.83)
    surf(body,120,120,m,close=True)
    def brim(U,V): a=U*TAU; R0=1.08+V*.62; return np.sin(a)*R0,-np.cos(a)*R0*.95,1.55-.13*np.cos(a)*(1+V*.35)+.2*np.sin(a)**2*V**1.7
    o=surf(brim,160,20,m,close=True); o.modifiers.new('s','SOLIDIFY').thickness=.05; a=np.linspace(0,TAU,160,endpoint=False); tube([(math.sin(q)*1.7,-math.cos(q)*1.615,1.55-.13*math.cos(q)*1.35+.2*math.sin(q)**2) for q in a],.04,m,True)
    surf(lambda U,V:(np.sin(U*TAU)*1.125,-np.cos(U*TAU)*1.125*.9,1.6+V*.34-.12*np.cos(U*TAU)),120,8,rb,close=True); shot('tophat',3.6,2.35,2.45)
def tubefur(path,R0,n,l,cols,seed=1,w=.007):
    P=np.array(path)
    def fn(r,t): i=r.randint(len(P)-1); p=P[i]+(P[i+1]-P[i])*r.rand(); d=r.randn(3); d[1]=-abs(d[1]); d/=np.linalg.norm(d); return p+d*(R0*.75+(R0*.25+l)*t[:,None]*r.uniform(.6,1))+np.stack([0*t,0*t,-.03*t*t],1)
    return fur(n,fn,cols,w,6,seed)
def santa():
    start(.9); m=mat('v','#b80f22',.7,sheen=.25,sheenr=.4,sheenc='#ff6a6a',node=noisebump(180,.2,.003,3)); q=np.linspace(0,1,60); 
    cx=np.where(q<.55,.12*(q/.55)**2,.12+1.35*((q-.55)/.45)**1.25); cz=np.where(q<.55,1.45+2.05*(q/.55),3.5+.28*np.sin((q-.55)/.45*3.0)-1.15*((q-.55)/.45)**2.2)
    P=np.stack([cx,0*q,cz],1); d=np.gradient(P,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; nn=np.stack([d[:,2],0*q,-d[:,0]],1); R0=1.2*(1-q)**.95*(1+.035*np.sin(q*31)*(q>.12))+.07; a=np.arange(60)/60*TAU
    V=P[:,None]+nn[:,None]*np.sin(a)[None,:,None]*R0[:,None,None]+np.array([0,-1,0])*np.cos(a)[None,:,None]*R0[:,None,None]*.85+np.stack([0*a,0*a,0*a],1)[None]; V[:,:,0]+=.03*np.sin(a*5+q[:,None]*20)*q[:,None]; mesh(V,gridf(60,60,True),m)
    t=np.linspace(-1.9,1.9,60); tr=[(math.sin(x)*1.27,-math.cos(x)*1.1,1.45-.17*math.cos(x)) for x in t]; tube(tr,.2,mat('w','#f7f3ee',.9)); W=['#ffffff','#f6f1ea','#ebe4da']; tubefur(tr,.23,15000,.09,W,2,.008); c=P[-1]+[.05,-.1,-.1]; sphere(c,.2,mat('w','#f7f3ee',.9),24)
    fur(4200,lambda r,t:(lambda d:c+d/np.linalg.norm(d)*(.17+.17*t[:,None]))(r.randn(3)),W,.008,5,7); shot('santa',3.6,3.3,2.62)
def beard():
    start(.9); W=['#ffffff','#f4efe8','#e6dfd4','#fbf8f3']
    def fn(r,t):
        s=r.uniform(-1,1); a=s*1.5; x0=math.sin(a)*1.12; z0=-1.62+1.0*(1-math.cos(a))*1.05+r.uniform(-.22,.24); z0=min(z0,-.35); L=(1.25-.75*abs(s)**1.5)*r.uniform(.6,1.15); ph=r.rand()*6; c=r.randint(9); return np.stack([x0+(-x0*.28)*t**1.3+.07*np.sin(t*7+c*.9)*t+r.randn()*.05*t,-.25-.4*math.cos(a)-.22*np.sin(t*2.4)-r.rand()*.12+0*t,z0-L*t],1)
    fur(17000,fn,W,.0085,14,3)
    def mo(r,t): s=r.choice([-1,1]); u=r.rand(); x=s*(.05+.92*t*(1-.25*u)); return np.stack([x,-.85-.12*np.sin(t*3)-r.rand()*.08+0*t,-.78+(r.rand()-.5)*.24*(1-.55*t)+.05*np.sin(t*3)-.42*t**2.1],1)
    fur(5200,mo,W,.0085,14,4); shot('beard',2.9,2.9,-1.65)
def moustache():
    start(.35)
    def mo(r,t): s=r.choice([-1,1]); o=(r.rand()-.5); x=s*(-.03+1.06*t); th=.3*np.sin(np.clip(t*.93+.1,0,1)*math.pi)**.8*(1-t*.55)+.012; return np.stack([x,-.2-.12*np.sin(t*3)-r.rand()*.1+0*t,-.83+o*th-.18*np.sin(t*3.0)+.52*np.clip(t-.5,0,1)**1.35*1.35],1)
    fur(8200,mo,['#2a1710','#3b2216','#1c0f0a','#4c2d1c'],.0065,22,4,.75); shot('moustache',2.4,.95,-.8)
def bow():
    start(); m=mat('s','#b1102c',.34,sheen=.5,sheenr=.3,node=noisebump(300,.08,.001,2),coat=.15); 
    def wing(s):
        def fn(sg):
            def g(U,V): v=V*2-1; h=.17+.36*np.sin(np.clip(U*1.15,0,1.2)*1.45)**1.1; puff=.24*np.sin(np.clip(U,0,1)*3.0)*(1-v*v)**.5; return s*(.1+U*1.12-.05*v*v*U),sg*puff-.05-.045*np.cos(v*8)*(1-U)*(1-.3*U),-2.75+v*h+.0*U
            return g
        surf(fn(-1),50,60,m); surf(fn(1),50,60,m)
    both(wing); o=sphere((0,-.16,-2.75),.19,m,40,(.95,.8,1.12)); shot('bow',2.7,1.2,-2.75)
def horns():
    start(); m=mat('h','#c20d1c',.2,coat=1,coatr=.05); band(.62,mat('b','#160a0c',.35,coat=.4))
    def h(s):
        q=np.linspace(0,1,60); P=np.stack([.78+.42*np.sin(q*2.3),-.1-.1*q,1.85+1.25*q],1); a=np.arange(30)/30*TAU; R0=.25*(1-q)**.8+.008; R0*=1+.05*np.sin(q*52)*(1-q); V=np.stack([s*(P[:,None,0]+np.cos(a)*R0[:,None]),P[:,None,1]+np.sin(a)*R0[:,None],P[:,None,2]+np.cos(a)*R0[:,None]*-.35],-1); mesh(V,gridf(30,60,True),m)
    both(h); shot('horns',2.95,2.0,2.3)
def halo():
    start(.4); g=mat('g','#ffd98a',.3,glowc='#ffca5c',glow=5); a=np.arange(140)/140*TAU; tube([(math.sin(q)*1.1,-math.cos(q)*1.1,3.0-.3*math.cos(q)) for q in a],.075,g,True); shot('halo',3.2,1.5,3.0)
def nose(): start(); sphere((0,-.2,-.55),.36,mat('r','#d80f1e',.16,coat=1,coatr=.03,sss=.1),64); shot('nose',.8,.8,-.55)
def cowboy():
    start(.8); m=mat('l','#8a5228',.62,sheen=.05,node=noisebump(70,.18,.004,6)); d=mat('d','#3a1e10',.45,coat=.3)
    def body(U,V):
        a=U*TAU; sx=np.sin(a); cy=np.cos(a); top=1.5+.26*np.abs(sx)**2.2-.0*cy; R0=np.where(V<.72,1.13-.22*(V/.72)**1.4,.91*np.sqrt(np.clip(1-((V-.72)/.28)**2,0,1))); z=np.where(V<.72,V/.72*(1.15+.2*np.abs(sx)),1.15+.2*np.abs(sx)*(1-((V-.72)/.28))+.14*np.sin(np.clip((V-.72)/.28,0,1)*1.57)-.3*np.clip((V-.72)/.28,0,1)**2); return sx*R0,-cy*R0*1.05,1.62+z-.13*cy*(1-V)
    surf(body,140,90,m,close=True)
    def brim(U,V): a=U*TAU; R0=1.1+V*(.95+.12*np.abs(np.sin(a))); return np.sin(a)*R0*(1-.06*V),-np.cos(a)*R0*.98,1.62-.13*np.cos(a)*(1+.9*V)+.8*np.abs(np.sin(a))**2.6*V**1.7
    o=surf(brim,200,30,m,close=True); o.modifiers.new('s','SOLIDIFY').thickness=.035
    surf(lambda U,V:(np.sin(U*TAU)*(1.15-.03*V),-np.cos(U*TAU)*(1.15-.03*V)*1.05,1.65+V*.2-.125*np.cos(U*TAU)),120,6,d,close=True); s=mat('s','#e2c27a',.2,1); [sphere((math.sin(q)*1.17,-math.cos(q)*1.23,1.75-.125*math.cos(q)),.05,s,20,(1,.5,1)) for q in np.linspace(-1.3,1.3,11)]; shot('cowboy',4.3,2.3,2.4)
def blooms():
    from scenes import rose, leaves
    start(.8); r=random.Random(9); R0=1.24; P=lambda a,z=0:(math.sin(a)*R0,-math.cos(a)*R0*.8,1.5-.2*math.cos(a)+z); shp=[rose(1,1),rose(4,.7)]; ms=[mat('p%d'%i,'#fff',.55,node=vary(c),sheen=.25,sss=.12) for i,c in enumerate([['#f3a9b0','#ee93a0'],['#fdf3e7','#f8e6d2'],['#d6476a','#c23a5c'],['#f6bd8d','#f2aa77']])]
    n=13
    for i in range(n):
        a=(i/(n-1)-.5)*3.05; s=.36 if i%2==0 else .27; many(*shp[i%2],[xf((*P(a,r.uniform(-.05,.09))[:2],P(a,r.uniform(-.05,.09))[2]),(1.45+r.gauss(0,.15),0,a*.8+r.gauss(0,.1)),s*1.15)],ms[[0,1,2,1,3,1][i%6]])
    U,W=np.meshgrid(np.linspace(-1,1,3),np.linspace(0,1,7)); v=np.stack([U*.25*np.sin(np.clip(W*1.02,0,1)*3.14)**.8,(-.12*np.abs(U)+.2*W**2),W],-1).reshape(-1,3); T=[xf(P(r.uniform(-1.6,1.6),r.uniform(-.1,.1)),(r.uniform(-.4,.6),r.uniform(-3.1,3.1),r.uniform(-.8,.8)),r.uniform(.28,.46)) for _ in range(74)]; many(v,gridf(3,7),T,mat('l','#fff',.4,node=vary(['#3f6d3a','#5f8a4c','#86a86c','#2f5430']),coat=.2))
    shot('blooms',3.2,1.45,1.55)
def laurel():
    start(2.2,200,'st_fagans_interior_1k'); g=GOLD(.2); U,W=np.meshgrid(np.linspace(-1,1,5),np.linspace(0,1,12)); v=np.stack([U*.2*np.sin(np.clip(W**.8*1.0,0,1)*3.14)**.9,.1*np.abs(U)-.1*W**2,W],-1).reshape(-1,3); T=[]; r=random.Random(3)
    for s in (-1,1):
        C=lambda q:(lambda a:np.array([s*math.sin(a)*1.27,-math.cos(a)*1.0,1.2+.5*q**.8]))(1.42-q*1.3)
        for i in range(8):
            q=i/7*.93; p=C(q); d=C(q+.05)-C(q-.05 if q>.05 else 0); th=math.atan2(d[0],d[2])
            for k in (-1,1): T.append(xf(tuple(p+[0,-.03*(k+1),0]),(-.12,th+k*.62,0),(.5-.1*q)*r.uniform(.95,1.05)))
        T.append(xf(tuple(C(.96)),(-.1,math.atan2(-s,.45),0),.4)); tube([tuple(C(q)) for q in np.linspace(0,1,30)],.018,g)
    o=many(v,gridf(5,12),T,g); o.modifiers.new('s','SOLIDIFY').thickness=.012; shot('laurel',3.0,1.35,1.68)
def puppy():
    start(); F=['#8a5a34','#9c6a40','#74492a','#a87848']; m=mat('v','#7d5030',.8)
    def e(s):
        def fn(U,V): u=U*2-1; w=(.2+.34*np.sin(np.clip(V*1.05,0,1)*2.6)**.8)*np.clip((1-V)*7,0,1)**.5; cx=.95+.62*np.sin(V*2.1); cz=1.95+.28*np.sin(V*3.0)-1.75*V**1.7; return s*(cx+u*w*.9),-.1-.2*(1-u*u)*np.sin(V*3)-.15*V,cz+u*w*.35
        o=surf(fn,40,60,m); fuzz_on(o,15000,.13,F,int(4+s),.5,.007)
    both(e); shot("puppy",4.6,2.4,1.35)
def dognose():
    start(); m=mat('n','#0d0b0c',.28,coat=.7,node=noisebump(26,.25,.02,3)); o=sphere((0,-.2,-.5),.3,m,64,(1.1,.7,.78)); k=mat('k','#020202',.9); both(lambda s: sphere((s*.13,-.4,-.55),.065,k,24,(1.2,.5,.8))); shot('dognose',.85,.65,-.5)
def antlers():
    start(); b=mat('b','#6b4528',.6,node=noisebump(28,.4,.02,5)); band(.62,mat('h','#4a2a18',.5))
    def a(s):
        q=np.linspace(0,1,40); P=[(s*(.6+.75*t**.8),-.05,1.95+1.9*t**1.15) for t in q]
        def br(p0,d,L,r0): c=[(p0[0]+d[0]*L*t,p0[1]-.03*t,p0[2]+d[1]*L*t+.22*L*t*t) for t in q]; tap(c,r0)
        def tap(c,r0): C=np.array(c); g=np.gradient(C,axis=0); g/=np.linalg.norm(g,axis=1)[:,None]; nn=np.stack([g[:,2],0*q,-g[:,0]],1); th=np.arange(20)/20*TAU; R0=r0*(1-q*.62)*np.sqrt(np.clip((1.0-q)*14,0.02,1)); mesh(C[:,None]+nn[:,None]*np.cos(th)[None,:,None]*R0[:,None,None]+np.array([0,1,0])*np.sin(th)[None,:,None]*R0[:,None,None],gridf(20,40,True),b)
        tap(P,.13); br(P[9],(s*.95,.35),.62,.085); br(P[19],(-s*.45,.8),.66,.085); br(P[27],(s*.8,.35),.5,.07)
    both(a); shot('antlers',3.7,2.5,2.7)
A={k:v for k,v in dict(aviator=aviator,wayfarer=wayfarer,hearts=hearts,stars=stars,rounds=rounds,movie=movie,cat=cat,catnose=catnose,bunny=bunny,crown=crown,tiara=tiara,party=party,tophat=tophat,santa=santa,beard=beard,moustache=moustache,bow=bow,horns=horns,halo=halo,nose=nose,cowboy=cowboy,blooms=blooms,laurel=laurel,puppy=puppy,dognose=dognose,antlers=antlers).items()}
if __name__=='__main__':
    for n in (sys.argv[1:] or A):
        try: A[n]()
        except Exception as e: import traceback; print('FAIL',n); traceback.print_exc()
