from kit import *
Q=float(os.environ.get('Q','1')); R=int(1200*Q); SP=int(48*(Q if Q<1 else 1))
def folds(amp=.09, freq=9, seed=1, m=None, w=4.4, h=3.6, y=0, sag=.5, top=0):
    r=np.random.RandomState(seed); ph=r.rand(8)*TAU; f=freq*(.6+r.rand(8)*1.2)
    def fn(U,V):
        X=(U-.5)*w; Z=V*h-.3; s=sum(np.sin(X*f[i]+ph[i]+np.sin(Z*.9+ph[-i-1])*sag*.5)*[1,.6,.35,.25,.2][i] for i in range(5)); s=np.sign(s)*np.abs(s)**.85; k=.55+.45*np.clip(V*1.2,0,1); return X+.03*np.sin(s*2),y+amp*s*k,Z
    return surf(fn,1500,90,m)
def satin():
    reset(R,SP); world('studio_small_03_1k',.12); cam(5,3,fstop=4,focus=4.6); folds(.085,13,3,mat('s','#7a0f2b',.62,0,sheen=1,sheenr=.35,sheenc='#ff9fb0',node=noisebump(300,.15,.001,2))); light((-2.8,-2.6,3.6),size=.9,power=330,color='#ffe9d2'); light((2.8,-2.2,1.2),size=1,power=45,color='#ffc0d0'); render('satin')
def sequins():
    reset(R,SP); world('st_fagans_interior_1k',.7); cam(5,3,fstop=1.6,focus=4.4); r=np.random.RandomState(4); a=np.arange(18)/18*TAU; v=[[0,-.0,0]]+[[math.cos(t)*.0185,.0012,math.sin(t)*.0185] for t in a]; f=[[0,1+(i+1)%18,1+i] for i in range(18)]; T=[]; j=0
    for z in np.arange(-.1,3.15,.027):
        j+=1
        for x in np.arange(-1.75,1.75,.031): T.append(xf((x+(j%2)*.0155,-.004*(j%2)+r.rand()*.002,z),((-.16+r.randn()*.13+.1*math.sin(x*3+z*2)),r.rand()*6,(r.randn()*.13+.13*math.sin(z*2.6+x*1.4)))))
    many(v,f,T,mat('g','#e8b45a',.16,1),False); surf(lambda U,V:((U-.5)*4,.02,V*4-.5),2,2,mat('b','#4a3010',.8)); light((-1.6,-3.4,3.2),size=.8,power=130,color='#fff1d6'); light((2.2,-3,2),size=.5,power=70,color='#ffd9b0'); light((0,-4,.4),size=.5,power=30); render('sequins')
def tinsel():
    reset(R,SP); world('st_fagans_interior_1k',.8,120); cam(5,3,fstop=2,focus=4.6); r=np.random.RandomState(9); n=1500; L=70; s=np.linspace(0,1,L); V=[];F=[]; base=gridf(2,L)
    for i in range(n):
        x0=(r.rand()-.5)*3.7; y0=-r.rand()*.16; a=r.rand()*6+np.cumsum(r.randn(L)*.16)+s*r.randn()*5; z=3.2-s*3.5; x=x0+.02*np.sin(s*5+r.rand()*6)*r.rand()+.012*np.sin(s*23+r.rand()*6); y=y0+.012*np.sin(s*19+r.rand()*6); w=.0055; c,d=np.cos(a)*w,np.sin(a)*w; V.append(np.stack([np.stack([x-c,y-d,z],-1),np.stack([x+c,y+d,z],-1)],1).reshape(-1,3)); F.append(base+i*2*L)
    mesh(np.concatenate(V),np.concatenate(F),mat('t','#ffffff',.2,1,node=vary(['#f3a7b4','#e88fa6','#f7c8bd','#efb0a0','#d9809c']))); surf(lambda U,V:((U-.5)*4,.05,V*4-.5),2,2,mat('b','#5a2433',.8)); light((-1.8,-3.4,3.2),size=.9,power=150); light((2.2,-3,1.6),size=.6,power=90,color='#ffe0ea'); render('tinsel')
def petal(R0,open_,curl,w=1.0,n=7):
    U,V=np.meshgrid(np.linspace(-1,1,n),np.linspace(0,1,n)); a=U*w*(.35+.75*np.sin(np.clip(V*1.25,0,1)*1.57)*(1-.35*np.maximum(0,V-.75)*4*np.abs(U)**2)); rad=R0*(.35+.65*V)+open_*V**1.6+curl*np.maximum(0,V-.7)**2*6; h=.62*V-.12*np.abs(U)**2*V-curl*np.maximum(0,V-.7)**2*3; return np.stack([np.cos(a)*rad,np.sin(a)*rad,h],-1).reshape(-1,3)
def rose(seed=0,full=1.0):
    r=random.Random(seed); V=[];F=[];k=0; g=gridf(7,7)
    for ring,(R0,op,cu,cnt,hh) in enumerate([(.07,.0,.0,3,1.0),(.13,.03,.04,4,1.0),(.2,.09,.1,5,.95),(.28,.2,.16,6,.84),(.36,.36,.22,7,.7),(.42,.52,.26,8,.52)]):
        for i in range(cnt):
            p=petal(R0,op*full,cu,min(1.35,3.6/cnt+.35)); a=i/cnt*TAU+ring*.7+r.uniform(-.15,.15); c,s=math.cos(a),math.sin(a); p=p@np.array([[c,s,0],[-s,c,0],[0,0,1]]); p[:,2]=p[:,2]*hh*r.uniform(.92,1.06)+(.02*ring if ring<3 else 0); V.append(p); F.append(g+k); k+=49
    v=np.concatenate(V); return v,np.concatenate(F)
def leaves(n,r,area,col,size=(.05,.09),name='l',y=(-.05,.1),shape=.45,flat=.9):
    U,W=np.meshgrid(np.linspace(-1,1,3),np.linspace(0,1,6)); wd=shape*np.sin(np.clip(W*1.02,0,1)*3.14)**.8; v=np.stack([U*wd*.5,(-.12*np.abs(U)+.18*W**2),W],-1).reshape(-1,3); T=[]
    for i in range(n):
        x,z=area(r); T.append(xf((x,y[0]+r.random()*(y[1]-y[0]),z),(r.gauss(-.2,.55)*flat,r.uniform(-3.14,3.14),r.gauss(0,.6)*flat),r.uniform(*size)))
    return many(v,gridf(3,6),T,mat(name,'#ffffff',.38,0,node=vary(col),coat=.25))
def flowers():
    reset(R,SP); world('kiara_1_dawn_1k',.55); cam(5,3,fstop=3.2,focus=4.7); r=random.Random(5); shapes=[rose(i,f) for i,f in enumerate([1,.7,1.15,.45])]; pal=[['#f6d9d2','#f0c3bd'],['#fbf3ea','#f3e4d6'],['#e79aa4','#d97b8c'],['#c2486a','#a93458'],['#f3b9a2','#eca184']]; pts=[]
    for _ in range(26000):
        x,z,s=r.uniform(-1.75,1.75),r.uniform(-.2,3.2),r.choice([.12,.15,.17,.2,.23])
        if all((x-a)**2+(z-b)**2>((s+c)*.8)**2 for a,b,c in pts): pts.append((x,z,s))
    by={}
    for x,z,s in pts: by.setdefault((r.randrange(4),r.choices(range(5),[4,5,3,2,2])[0]),[]).append(xf((x,-.06-r.random()*.07,z),(1.57+r.gauss(0,.28),r.uniform(-.3,.3),r.gauss(0,.28)),s*1.45))
    ms=[mat('p%d'%i,'#fff',.55,0,node=vary(c),sheen=.25,sss=.12) for i,c in enumerate(pal)]
    for (a,b),T in by.items(): many(*shapes[a],T,ms[b])
    leaves(5200,r,lambda r:(r.uniform(-1.75,1.75),r.uniform(-.2,3.2)),['#2f5a34','#466f3c','#23482e','#6d8a55'],(.09,.17),y=(-.06,.06)); surf(lambda U,V:((U-.5)*4,.12,V*4-.5),2,2,mat('b','#142a18',.9)); light((-2.4,-3,3.6),size=1.2,power=230,color='#fff2e0'); light((2.6,-3.4,1),size=2,power=60,color='#ffe9f0'); render('flowers')
def hedge():
    reset(R,SP); world('kiara_1_dawn_1k',.7); cam(5,3,fstop=3.2,focus=4.8); r=random.Random(2); leaves(62000,r,lambda r:(r.uniform(-1.75,1.75),r.uniform(-.2,3.2)),['#3f7a35','#5b9440','#2c5c2c','#79ab4e','#386b31'],(.035,.06),y=(-.1,.08),shape=.62); surf(lambda U,V:((U-.5)*4,.12,V*4-.5),2,2,mat('b','#0c1c0c',.9))
    v,f=rose(3,1.1); many(v,f,[xf((r.uniform(-1.7,1.7),-.1,r.uniform(-.1,3.1)),(1.57+r.gauss(0,.3),0,r.gauss(0,.4)),r.uniform(.07,.11)) for _ in range(70)],mat('w','#fbf7f0',.55,sheen=.2,sss=.1)); light((-2.6,-3,3.8),size=.9,power=300,color='#fff3da'); render('hedge')
def balloon_mat(c,chrome=False): return mat('b',c,.12,1) if chrome else mat('b',c,.22,0,coat=.7,coatr=.08,sss=.12)
def garland(path,cols,seed=1,n=260,sizes=(.09,.13,.17,.21,.26),spread=.26):
    r=random.Random(seed); P=[]; 
    for _ in range(n*60):
        t=r.random(); x,y,z=path(t); s=r.choice(sizes); x+=r.gauss(0,spread*.6); z+=r.gauss(0,spread*.6); y+=r.uniform(-.22,.12)
        if all((x-a)**2+(y-b)**2+(z-c)**2>((s+q)*.86)**2 for a,b,c,q,_ in P): P.append((x,y,z,s,r.choice(cols)))
        if len(P)>=n: break
    ms={c:balloon_mat(c.lstrip('*'),c[0]=='*') for c in cols}
    for x,y,z,s,c in P: o=sphere((x,y,z),s,ms[c],36,(.93,.93,1.04)); o.rotation_euler=(r.uniform(-.7,.7),r.uniform(-.9,.9),0)
def balloons():
    reset(R,SP); world('studio_small_03_1k',.55); cam(5,3,fstop=5,focus=4.8); surf(lambda U,V:((U-.5)*6,.35,V*5-.5),2,2,mat('w','#efc9bd',.85,node=noisebump(3,.15,.02)))
    garland(lambda t:(math.cos(3.6-t*4.05)*1.2,0,1.25+math.sin(3.6-t*4.05)*1.42),['#f4b8a8','#fbe9dc','#e88f7f','#d9a441','*e7b35c','#c96a5c','#fff7ef'],7,330); light((-2.6,-3.4,4),size=1.1,power=300,color='#fff1e2'); light((3,-3,1.6),size=2,power=70); render('balloons')
def neon():
    reset(R,SP,look='AgX - High Contrast'); world(color='#0b0d18',strength=.5); cam(5,3,fstop=4,focus=5); r=random.Random(3); T=[]
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(.205,.09,.062); bpy.ops.object.transform_apply(scale=True); b=o.modifiers.new('b','BEVEL'); b.width=.006; b.segments=2; dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.materials.clear(); bpy.data.objects.remove(o)
    ms=[mat('b%d'%i,c,.75,node=noisebump(26,.55,.006)) for i,c in enumerate(['#5a3a34','#4a2f2c','#6b463c','#38282a','#73513f'])]; mm=[]
    for m in ms: q=me.copy(); q.materials.append(m); mm.append(q)
    for j in range(46):
        for i in range(-9,10): o=bpy.data.objects.new('k',r.choice(mm)); o.location=(i*.217+(j%2)*.108,.05+r.gauss(0,.004),-.1+j*.074); o.rotation_euler=(r.gauss(0,.01),r.gauss(0,.008),r.gauss(0,.012)); bpy.context.collection.objects.link(o)
    surf(lambda U,V:((U-.5)*5,.068,V*4-.5),2,2,mat('mo','#4b4442',.95,node=noisebump(60,.6,.005)))
    def glowm(c,s): return mat('n',c,.4,glowc=c,glow=s)
    h=[(.062*16*math.sin(t)**3,-.1,1.72+.062*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(0,TAU,160,endpoint=False)]; tube(h,.013,glowm('#ff2d7a',26),True); tube([(x*.86,-.1,1.72+(z-1.72)*.86) for x,_,z in h],.009,glowm('#ff8ab8',9),True)
    for sx in (-1,1): tube([(sx*1.32,-.1,.1),(sx*1.32,-.1,2.9)],.013,glowm('#2fd0ff',24)); tube([(sx*1.24,-.1,.3),(sx*1.24,-.1,2.7)],.008,glowm('#7f6bff',14))
    light((0,-4,3),size=2,power=16,color='#9fb4ff'); render('neon')
def arches():
    reset(R,SP); world(color='#cfe2ff',strength=.45); cam(6,3.1,1.45,fstop=8,focus=5.6)
    def arch(y,w,hh,m,W=6,Hh=5,th=.35):
        a=np.linspace(0,math.pi,40); inner=[(-w,-.5)]+[(-w*math.cos(t),hh+w*math.sin(t)) for t in a]+[(w,-.5)]; o=[]; n=len(inner)
        for i,(x,z) in enumerate(inner):
            t=i/(n-1); per=(Hh+.5)*2+W; d=t*per; o.append((-W/2,-.5+d) if d<Hh+.5 else ((-W/2+d-Hh-.5,Hh) if d<Hh+.5+W else (W/2,Hh-(d-Hh-.5-W))))
        V=[(x,y,z) for x,z in inner]+[(x,y,z) for x,z in o]+[(x,y+th,z) for x,z in inner]; F=[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[(2*n+i,2*n+i+1,i+1,i) for i in range(n-1)]; mesh(V,F,m,False)
    pl=lambda c:mat('p',c,.9,node=noisebump(7,.22,.02,10)); arch(-.2,1.18,1.52,pl('#e2a383')); arch(.7,.95,1.45,pl('#d88968')); arch(1.6,.72,1.38,pl('#c9724f')); surf(lambda U,V:((U-.5)*8,3.2,V*6-1),2,2,mat('s','#8cc5e8',.9,glowc='#9fd3f2',glow=.9)); surf(lambda U,V:((U-.5)*8,V*8-3,-.02),2,2,pl('#e8b796'))
    r=random.Random(6); lf=mat('lf','#335c2f',.5)
    for cx,cz,tw in [(-1.9,4.6,-.5),(1.5,5.2,.6)]:   # palm fronds outside the frame, for their shadow
        for k in range(9):
            a=tw+(k-4)*.33-1.57; 
            for s in range(26): q=.12+s*.055; w=.32*math.sin(min(1,s/20+.12)*3.0); x,z=cx+math.cos(a)*q,cz+math.sin(a)*q; [mesh([(x,-1.9,z),(x+math.cos(a+d)*w,-1.9,z+math.sin(a+d)*w),(x+math.cos(a+d)*w*.98+.012,-1.9,z+math.sin(a+d)*w-.02),(x+.02,-1.9,z-.02)],[(0,1,2,3)],lf) for d in (-.7,.7)]
    light((-4.2,-6.5,7.2),(0,0,1.2),size=.6,power=5.2,color='#ffdcae',kind='SUN'); render('arches')
def fairy():
    reset(R,SP); world(color='#ff9f5a',strength=.03); cam(5,3,fstop=.7,focus=3.7); folds(.06,10,8,mat('s','#4a2c26',.8,sheen=.4,sheenc='#ffb48a')); r=random.Random(8); em=[mat('e%d'%i,'#ffcf8a',.4,glowc=c,glow=s) for i,(c,s) in enumerate([('#ffa24a',55),('#ffb666',90),('#ff8f35',38)])]; wire=mat('w','#c9b8a0',.6)
    for i in range(24):
        x=-1.7+i*.148+r.uniform(-.02,.02); y=-.32-r.random()*.55; P=[(x+.02*math.sin(z*4+i),y,z) for z in np.linspace(3.2,-.2,40)]; tube(P,.0016,wire)
        for k in range(23): z=3.05-k*.142-r.random()*.05; o=sphere((x+.02*math.sin(z*4+i)+r.gauss(0,.006),y,z),.0095,r.choice(em),12)
    light((-2,-3,3.2),size=1.5,power=5,color='#ff9c5c'); render('fairy')
def canvas_():
    def paint(t,p):
        g=t.nodes.new('ShaderNodeTexCoord'); a=t.nodes.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=1.15; a.inputs['Detail'].default_value=9; a.inputs['Roughness'].default_value=.62; a.inputs['Distortion'].default_value=.12; r=t.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.3; e[0].color=rgb('#3b3a33'); e[1].position=.72; e[1].color=rgb('#a59c86'); m=e.new(.5); m.color=rgb('#6b6655'); t.links.new(g.outputs['Object'],a.inputs[0]); t.links.new(a.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Base Color'])
    reset(R,SP); world(color='#ffffff',strength=.12); cam(5,3,fstop=2.8,focus=4.3); folds(.014,3,12,mat('c','#888',.9,node=noisebump(240,.25,.002,2,paint))); light((-.4,-2.6,2.2),(0,0,1.7),size=1.2,power=95,color='#fff2e2'); light((-3,-3,3),size=1,power=70,color='#fff7ee'); render('canvas')
def fans():
    reset(R,SP); world('studio_small_03_1k',.5); cam(5,3,fstop=8,focus=4.9); surf(lambda U,V:((U-.5)*6,.06,V*5-.5),2,2,mat('w','#f7efe2',.9)); r=random.Random(21); cols=['#d8344f','#f28c38','#f5c33b','#2a8f86','#224b7a','#f3a6b4','#fbf3e6','#7a2048']; P=[]
    for L,(s0,n0) in enumerate([(.5,14),(.36,18),(.24,26),(.15,34)]):
        for _ in range(n0*200):
            s=s0*r.uniform(.88,1.1); x,z=r.uniform(-1.6,1.6),r.uniform(-.05,3.05)
            if sum(q[4]==L for q in P)<n0 and all(((x-a)**2+(z-b)**2>((s+c)*(1.02 if l==L else .62 if l<L else 0))**2) for a,b,c,_,l in P): P.append((x,z,s,-.03-L*.11-r.random()*.01,L))
    for x,z,s,y,_ in P:
        n=r.choice([28,36,44]); k=r.choice(cols); c2=r.choice([c for c in cols if c!=k]); rot=r.random()*6
        for R0,R1,c in ([(0,1,k),(.0,.55,c2)] if s>.18 and r.random()<.65 else [(0,1,k)]):
            a=np.arange(2*n)/(2*n)*TAU+rot; d=np.where(np.arange(2*n)%2,-1,1)*.055*s*(1.2 if R1<1 else 1); y1=y-(.05*s if R1<1 else 0); V=[[x+math.cos(q)*s*R1,y1+e,z+math.sin(q)*s*R1] for q,e in zip(a,d)]+[[x+math.cos(q)*s*.03,y1-.02,z+math.sin(q)*s*.03] for q in a]; mesh(V,[(i,(i+1)%(2*n),2*n+(i+1)%(2*n),2*n+i) for i in range(2*n)],mat('p',c,.85,node=noisebump(120,.1,.002)),False)
        o=sphere((x,y-.05*s-.02,z),s*.09,mat('d',c2 if s>.18 else k,.8),20,(1,.3,1))
    light((-2.8,-3,4.2),size=.7,power=330,color='#fff4e4'); light((3,-4,1),size=2.5,power=60); render('fans')
def disco():
    reset(R,SP,look='AgX - High Contrast'); world('potsdamer_platz_1k',.25); cam(5,3,fstop=2.2,focus=4.9); r=random.Random(4)
    m=mat('m','#ffffff',.06,1); gl=mat('g','#1a1a20',.5)
    def ball(x,y,z,R0):
        n=int(26+R0*50); bpy.ops.mesh.primitive_uv_sphere_add(segments=n*2,ring_count=n,radius=R0,location=(x,y,z)); o=bpy.context.object; me=o.data
        import bmesh; b=bmesh.new(); b.from_mesh(me); res=bmesh.ops.inset_individual(b,faces=b.faces[:],thickness=R0*.0045,depth=R0*.004); gap=set(res['faces'])
        for f in b.faces: f.material_index=1 if f in gap else 0; f.smooth=False
        for f in b.faces:
            if f.material_index==0:
                c=f.calc_center_median(); q=Euler((r.gauss(0,.022),r.gauss(0,.022),r.gauss(0,.022))).to_matrix()
                for v in f.verts: v.co=c+q@(v.co-c)
        b.to_mesh(me); b.free(); me.materials.append(m); me.materials.append(gl); o.rotation_euler=(r.uniform(-.3,.3),r.uniform(-.2,.2),r.random()*6); tube([(x,y,z+R0),(x,y,4)],.003,gl)
    for a in [(-.86,-.3,2.5,.36),(.78,-.2,2.66,.27),(-.2,.3,2.76,.2),(1.32,.2,2.05,.22),(-1.42,.1,1.75,.2),(.35,.5,2.35,.13),(1.05,-.1,1.35,.13),(-1.05,.3,1.2,.12),(-.5,.5,2.1,.1)]: ball(*a)
    w=surf(lambda U,V:((U-.5)*9,1.6,V*6-1),2,2,mat('w','#53204f',.7)); S=[]
    for i in range(260): a=r.random()*TAU; q=.4+r.random()**.7*3.4; x,z=math.cos(a)*q*.9,2.3+math.sin(a)*q*.8; S.append((x,z,.012+.009*q,r.choice(range(4)),a))
    em=[mat('e',c,.5,glowc=c,glow=s) for c,s in [('#ff5fb0',2.2),('#ffd38a',2.4),('#6fd6ff',1.8),('#ffffff',2)]]; t=np.arange(16)/16*TAU
    for x,z,s,k,a in S: mesh([(x+math.cos(a)*math.cos(q)*s*1.5-math.sin(a)*math.sin(q)*s,1.58,z+math.sin(a)*math.cos(q)*s*1.5+math.cos(a)*math.sin(q)*s) for q in t],[list(range(16))],em[k])
    light((-3,-2.5,2),size=1,power=230,color='#ff4fa0'); light((3,-2.5,3),size=.8,power=200,color='#5bb8ff'); light((0,-4.5,3.6),size=.6,power=140,color='#fff0d8'); light((0,1,-.5),(0,1.6,1.4),size=2.5,power=60,color='#ff3d8a'); render('disco')
def sky(elev,rot=0,strength=.2,dust=1.5):
    w=bpy.context.scene.world; n=w.node_tree.nodes; t=n.new('ShaderNodeTexSky')
    for k in ('MULTIPLE_SCATTERING','NISHITA','SINGLE_SCATTERING'):
        try: t.sky_type=k; break
        except Exception: pass
    t.sun_elevation=math.radians(elev); t.sun_rotation=math.radians(rot); t.sun_disc=True
    for a,v in [('dust_density',dust),('aerosol_density',dust),('sun_intensity',.35),('sun_size',math.radians(1.4))]:
        if hasattr(t,a): setattr(t,a,v)
    bg=next((x for x in n if x.type=='BACKGROUND'),None) or n.new('ShaderNodeBackground'); out=next((x for x in n if x.type=='OUTPUT_WORLD'),None) or n.new('ShaderNodeOutputWorld'); w.node_tree.links.new(t.outputs[0],bg.inputs[0]); w.node_tree.links.new(bg.outputs[0],out.inputs[0]); bg.inputs[1].default_value=strength
def waves(X,Y,seed,wind,comps):
    r=np.random.RandomState(seed); z=np.zeros_like(X)
    for i in range(comps): L=.25*1.13**i; a=wind+r.randn()*.75; k=TAU/L; p=r.rand()*TAU; q=(X*math.cos(a)+Y*math.sin(a))*k+p; z+=L*.0105*(np.exp(np.sin(q)-1)*1.6-.6)
    return z
def beach():
    reset(R,SP); sky(2.6,-5,.15,1.9); cam(6,3.2,1.55,1.5,fstop=1.4,focus=5.5); 
    def sea(U,V): Y=-1+V**3*600; X=(U-.5)*(6+Y*1.4); return X,Y,waves(X,Y,2,-1.3,24)*np.clip((Y+1)/6,.05,1)/(1+Y*.002)-.05
    surf(sea,900,1500,mat('w','#0e2e3c',.07,0,ior=1.33)); 
    def sand(U,V): Y=-5+V*7.5; X=(U-.5)*10; return X,Y,.42-.12*(Y+5)*.55+.02*np.sin(X*2+Y)+.012*np.sin(X*7+Y*5)
    surf(sand,300,300,mat('s','#b98f66',.75,node=noisebump(35,.5,.02))); render('beach')
def dunes():
    reset(R,SP); sky(9,-68,.14,1.0); cam(6,3.4,2.3,1.95,fstop=5.6,focus=11); r=np.random.RandomState(8)
    def fn(U,V):
        Y=-3+V**1.7*120; X=(U-.5)*(12+Y*1.5); z=np.zeros_like(X)
        for L,A,a in [(38,5.2,.25),(17,1.7,-.25),(8,.5,.5)]:
            q=(X*math.cos(a)+Y*math.sin(a))/L+.42*np.sin((X*math.sin(a)-Y*math.cos(a))/L*2.3+r.rand()*6)+r.rand(); t=q-np.floor(q); z+=A*np.where(t<.68,.5-.5*np.cos(t/.68*math.pi),((1-t)/.32)**1.15)*np.clip((Y-1)/(L*.7),0,1)
        rip=.007*np.sin((X*1.5+Y*2.4+.5*np.sin(X*1.1+Y*.8)+.2*np.sin(X*3.1))*17)*np.exp(-np.maximum(Y,0)/8); return X,Y,z*.62+rip+.05*np.sin(X*.6+Y*.4)
    surf(fn,1500,1600,mat('d','#cf8450',.85,node=noisebump(160,.12,.004))); render('dunes')
def pines():
    reset(R,SP); world(color='#6f8fc4',strength=.55); cam(6,3.2,1.6,1.7,fstop=.7,focus=8); r=random.Random(12); snow=mat('s','#f3f7ff',.6,sss=.2,node=noisebump(12,.3,.03)); nd=mat('n','#23422f',.8,node=vary(['#1d3a2b','#2b4d36','#18301f'])); tr=mat('t','#3a2a20',.9)
    U,W=np.meshgrid([-1,1],[0,1]); needle=np.stack([U*.05*(1-W*.8),0*W,W],-1).reshape(-1,3)
    def tree(x,y,h):
        A=[];B=[]; zb=gz(x,y); tube([(x,y,zb-.3),(x,y,zb+h)],.03*h/3,tr)
        for i in range(int(560)):
            t=r.random()**.8; z=h*(.1+.88*t); R0=h*.27*(1-t)**.85+.03; a=r.random()*TAU; T=xf((x,y,zb+z),(0,0,0),1); q=Matrix.Translation((x,y,zb+z))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(1.57+.38+r.gauss(0,.1),4,'Y')
            for k in range(7): u=(k+1)/7; m=q@Matrix.Translation((0,0,R0*u*.93))@Matrix.Rotation(r.gauss(0,.6),4,'X')@Matrix.Rotation(r.gauss(0,.5),4,'Y')@Matrix.Diagonal((h*.55,1,h*.075,1)); A.append(np.array(m))
            if r.random()<.62: m=Matrix.Translation((x,y,zb+z+.012*h))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(.36,4,'Y')@Matrix.Translation((R0*.62,0,0))@Matrix.Diagonal((R0*.42,R0*.2+.02,.018*h,1)); B.append(np.array(m))
        many(needle,[(0,1,3,2)],A,nd,False); t=np.linspace(0,math.pi,7); p=np.linspace(0,TAU,10,endpoint=False); P,Tt=np.meshgrid(p,t); many(np.stack([np.sin(Tt)*np.cos(P),np.sin(Tt)*np.sin(P),np.cos(Tt)],-1),gridf(10,7,True),B,snow)
    gz=lambda x,y:.18*math.sin(x*.7+1)+.12*math.sin(y*.5+x*.3)+.02*y
    surf(lambda U,V:((U-.5)*50,V*60-6,.18*np.sin((U-.5)*50*.7+1)+.12*np.sin((V*60-6)*.5+(U-.5)*50*.3)+.02*(V*60-6)),400,400,snow)
    for x,y,h in [(-2.1,2.2,4.2),(2.3,2.8,4.8),(-1.2,6,4.6),(1.5,7,4.2),(-3.6,6.5,5.4),(4,7,5.6),(.2,11,4.8),(-2.6,12,5.6),(2.8,13,6),(-5,14,6),(5.5,14,6),(0,18,6.4),(-3.8,20,7),(3.8,20,7)]: tree(x,y,h)
    em=mat('e','#ffc878',.5,glowc='#ffb258',glow=70)
    for x,y,h in [(-2.1,2.2,4.2),(2.3,2.8,4.8),(-1.2,6,4.6),(1.5,7,4.2)]:
        for i in range(75): t=r.random(); a=r.uniform(3.3,6.1); R0=h*.27*(1-t)**.85; sphere((x+math.cos(a)*R0,y+math.sin(a)*R0,gz(x,y)+h*(.1+.88*t)-.1*R0),.013*h/4,em,8)
    fl=[xf((r.uniform(-3,3),r.uniform(-4,5),r.uniform(0,4)),(0,0,0),r.uniform(.006,.014)) for _ in range(420)]; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1); o=bpy.context.object; v=np.array([q.co for q in o.data.vertices]); f=[list(q.vertices) for q in o.data.polygons]; bpy.data.objects.remove(o); many(v,f,fl,mat('f','#ffffff',.5,glowc='#cfe0ff',glow=.6))
    for i in range(3): surf(lambda U,V:((U-.5)*60,8+i*5,V*16-2),2,2,(lambda m:m)(mat('fog','#8fabd8',1,glowc='#8fabd8',glow=.35,alpha=.22)))
    light((-6,-4,8),(0,4,1),size=4,power=1.1,color='#bcd0ff',kind='SUN'); render('pines')
def city():
    reset(R,SP,look='AgX - High Contrast'); world(color='#26306a',strength=.4); cam(6,3.2,1.6,1.95,fstop=.5,focus=3.6); r=random.Random(17); em={c:mat('e',c,.5,glowc=c,glow=s) for c,s in [('#ffa040',60),('#ffc27a',55),('#ff5a3a',50),('#5fb4ff',36),('#ffffff',32),('#ff3f7c',38)]}; b=[mat('b',c,.7) for c in ('#141a33','#1c1f3a','#10142a')]; dots={c:[] for c in em}
    for i in range(34):
        x=r.uniform(-17,17); y=r.uniform(22,44); h=r.uniform(3,13)*(1.15-abs(x)/40); w=r.uniform(1.6,3.4); box((x,y,h/2-2),(w,2,h),r.choice(b)); k=r.choice(['#ffa040','#ffc27a','#ffc27a','#ffffff','#5fb4ff'])
        for _ in range(int(h*2.6)): dots[k].append(xf((x+(r.random()-.5)*w*.9,y-1.05,r.uniform(-1.5,h-2.2)),(0,0,0),.035))
    for i in range(80): dots[r.choice(list(em))].append(xf((r.uniform(-9,9),r.uniform(12,24),r.uniform(-1.4,.3)),(0,0,0),.036))
    a=np.linspace(0,TAU,6,endpoint=False); v=[(0,0,1)]+[(math.cos(q),math.sin(q),0) for q in a]+[(0,0,-1)]; f=[(0,1+i,1+(i+1)%6) for i in range(6)]+[(7,1+(i+1)%6,1+i) for i in range(6)]
    for k,T in dots.items():
        if T: many(v,f,T,em[k])
    box((0,30,-2),(80,40,.1),mat('g','#181c30',.15)); render('city')
def stage():
    reset(R,SP,look='AgX - High Contrast'); world(color='#07060f',strength=.2); cam(6,3.4,1.6,1.75,fstop=2.8,focus=6.2); folds(.13,6,5,mat('s','#2a1156',.65,sheen=.5),w=9,h=6,y=1.4); surf(lambda U,V:((U-.5)*10,V*8-5,0),2,2,mat('f','#0b0912',.12,coat=1,coatr=.05)); v=bpy.context.scene.world; 
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-1,2.4)); o=bpy.context.object; o.scale=(9,4.6,5.2); m=bpy.data.materials.new('v'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); q=t.nodes.new('ShaderNodeVolumeScatter'); q.inputs['Density'].default_value=.06; q.inputs['Anisotropy'].default_value=.35; z=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(q.outputs[0],z.inputs['Volume']); o.data.materials.append(m)
    k=mat('k','#0a0a0d',.4,.6); bar=box((0,.6,3.42),(8,.07,.07),k)
    for i,(x,c,tx) in enumerate([(-1.35,'#ff3f8e',-.5),(-.68,'#ffb347',.1),(0,'#8f6bff',.0),(.68,'#ffb347',-.1),(1.35,'#35b9ff',.5)]):
        light((x,.5,3.3),(tx*2.2-x*.3,-1.6,0),size=.03,power=5200,color=c,kind='SPOT',angle=19,blend=.35); sphere((x,.55,3.31),.055,mat('l',c,.4,glowc=c,glow=50),20); box((x,.62,3.36),(.15,.16,.15),k,.02)
    light((-3.4,.2,.4),(0,1.4,1.4),size=1,power=120,color='#ff3f8e'); light((3.4,.2,.4),(0,1.4,1.4),size=1,power=120,color='#35b9ff'); light((0,-4,3.4),(0,1.4,1.5),size=3,power=170,color='#8f6bff'); render('stage')
A=dict(satin=satin,sequins=sequins,tinsel=tinsel,flowers=flowers,hedge=hedge,balloons=balloons,neon=neon,arches=arches,fairy=fairy,canvas=canvas_,fans=fans,disco=disco,beach=beach,dunes=dunes,pines=pines,city=city,stage=stage)
for n in ((sys.argv[1:] or A) if __name__=="__main__" else []):
    try: A[n]()
    except Exception as e: import traceback; print('FAIL',n); traceback.print_exc()
