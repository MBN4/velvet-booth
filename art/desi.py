from scenes import *
# Backdrops for Pakistani events. Run: python desi.py [mehndi barat ...]; SP is samples per pixel
SP=int(os.environ.get('SP',SP))
def marigold(seed=0):
    r=random.Random(seed); V=[];F=[];k=0; U,W=np.meshgrid(np.linspace(-1,1,4),np.linspace(0,1,3)); g=gridf(4,3)
    for ring,(el,n,ln) in enumerate([(-1.25,5,.7),(-.75,9,.78),(-.3,12,.84),(.12,13,.84),(.5,11,.8),(.88,8,.74),(1.25,5,.66),(1.5,3,.6)]):
        for i in range(n):
            a=i/n*TAU+ring*.45+r.uniform(-.12,.12); e=el+r.uniform(-.1,.1); w=.24*(.55+.45*W)*r.uniform(.9,1.15); d=.22+ln*W; ruf=.07*np.sin(U*5+r.random()*6)*W; X=d*np.cos(e+ruf); Z=d*np.sin(e+ruf)+.05*W**2; Y=U*w
            V.append(np.stack([X*math.cos(a)-Y*math.sin(a),X*math.sin(a)+Y*math.cos(a),Z],-1).reshape(-1,3)); F.append(g+k); k+=12
    return np.concatenate(V),np.concatenate(F)
def blooms(paths,cols,size=.05,gap=1.5,seed=1,name='m',jit=.15):   # flowers threaded along lines; one colour list for each path
    r=random.Random(seed); shapes=[marigold(i) for i in range(3)]; by={}
    for j,(p,cs) in enumerate(zip(paths,cols)):
        p=np.array(p,float); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]); n=max(1,int(L[-1]/(size*gap)))
        for i in range(n):
            q=[np.interp((i+.5)/n*L[-1],L,p[:,c]) for c in range(3)]; c=cs[(i//4)%len(cs)]; by.setdefault((c,r.randrange(3)),[]).append(xf(q,(r.uniform(.3,2.6),r.uniform(-.6,.6),r.uniform(0,6)),size*r.uniform(1-jit,1+jit)*.95))
    ms={}
    for (c,s),T in by.items():
        if c not in ms: ms[c]=mat(name,c,.6,sheen=.25,sss=.15)
        many(*shapes[s],T,ms[c])
def hang(x,y,top,bottom,seed=0,sway=.012): return [(x+sway*math.sin(z*2.1+seed),y+sway*math.cos(z*1.7+seed),z) for z in np.linspace(top,bottom,30)]
def swag(x0,x1,z,drop,y=-.3,n=40): return [(x0+(x1-x0)*t,y-.1*math.sin(t*math.pi),z-drop*(1-(2*t-1)**2)) for t in np.linspace(0,1,n)]
def rich(): v=bpy.context.scene.view_settings; v.view_transform='Khronos PBR Neutral'; v.look='None'   # keeps marigold orange and mirror-work colours strong
def bell(x,y,z,s,m):
    surf(lambda U,V:(x+np.cos(U*TAU)*s*(.18+.55*V**.6+.35*V**6),y+np.sin(U*TAU)*s*(.18+.55*V**.6+.35*V**6),z-V*s*1.2),24,14,m,close=True); sphere((x,y,z-s*1.25),s*.17,m,16); sphere((x,y,z+.02*s),s*.2,m,16)
def rosewall(pts,pal,seed=5,weights=None):   # pts: x, y, z, size
    r=random.Random(seed); shapes=[rose(i,f) for i,f in enumerate([1,.7,1.15,.45])]; by={}
    for x,y,z,s in pts: by.setdefault((r.randrange(4),r.choices(range(len(pal)),weights)[0]),[]).append(xf((x,y,z),(1.57+r.gauss(0,.3),r.uniform(-.3,.3),r.gauss(0,.35)),s*1.45))
    ms=[mat('r%d'%i,'#fff',.55,node=vary(c),sheen=.25,sss=.12) for i,c in enumerate(pal)]
    for (a,b),T in by.items(): many(*shapes[a],T,ms[b])
def scatter(path,n,spread,sizes=(.08,.1,.13,.16),seed=3,y=(-.34,-.12)):
    r=random.Random(seed); P=[]
    for _ in range(n*80):
        x,z=path(r.random()); x+=r.gauss(0,spread); z+=r.gauss(0,spread); s=r.choice(sizes)
        if all((x-a)**2+(z-b)**2>((s+c)*.8)**2 for a,_,b,c in P): P.append((x,r.uniform(*y),z,s))
        if len(P)>=n: break
    return P
GD=lambda r=.22:mat('gold','#e2a945',r,1)
def back(c,y=.3): surf(lambda U,V:((U-.5)*7,y,V*5-.8),2,2,mat('bk',c,.9))

def mehndi():
    reset(R,SP); rich(); world('kiara_1_dawn_1k',.26); cam(5,3,fstop=3.2,focus=4.75); folds(.07,10,3,mat('s','#0f6a3c',.6,sheen=.7,sheenc='#b7ff9a',node=noisebump(260,.12,.001,2))); P=[];C=[]
    for i in range(27): x=-1.62+i*.125; o=abs(x)/1.6; low=2.05-1.95*o**1.3+(.12 if i%2 else 0); P.append(hang(x,-.2-.05*(i%2),3.3,low,i)); C.append([['#f28a12','#f6a81c'],['#ffcf24','#ffd94a'],['#f28a12','#fff3d6']][i%3])
    blooms(P,C,.056,1.42); g=GD()
    for i in range(27): x,_,low=P[i][-1]; bell(x,P[i][-1][1],low-.05,.05,g)
    blooms([swag(-1.8+k*.9,-.9+k*.9,3.02,.34,-.42) for k in range(4)],[['#e2461c'],['#ffc21f']]*2,.085,1.3,7); light((-2.4,-3.2,3.6),size=.9,power=165,color='#ffe6bd'); light((2.6,-3,1.2),size=1.6,power=40,color='#ffd9a0'); render('mehndi')
def mayun():
    reset(R,SP); rich(); world('kiara_1_dawn_1k',.26); cam(5,3,fstop=3.2,focus=4.8); folds(.08,8,5,mat('s','#e6b010',.65,sheen=.6,sheenc='#fff0b0',node=noisebump(260,.12,.001,2))); P=[];C=[]
    for s in (-1,1):
        for i in range(6): P.append(hang(s*(1.55-i*.15),-.24-.04*(i%2),3.3,.35+i*.3,i)); C.append([['#fffaf0','#fff3dc'],['#ffd01f','#ffbe12']][i%2])
    blooms(P,C,.056,1.42); blooms([swag(-1.75,0,3.05,.5,-.36),swag(0,1.75,3.05,.5,-.36),swag(-1.75,0,3.08,.26,-.42),swag(0,1.75,3.08,.26,-.42)],[['#ffcb12'],['#ffcb12'],['#fffaf0'],['#fffaf0']],.08,1.3,5); g=GD()
    for q in P: bell(q[-1][0],q[-1][1],q[-1][2]-.05,.055,g)
    light((-2.6,-3,3.6),size=.9,power=140,color='#fff2d2'); light((2.6,-3.2,1.2),size=2,power=30,color='#ffe7bb'); render('mayun')
def mehrab(w,h,n=60,k=1.0):   # a pointed, cusped arch: left foot to right foot
    P=[(-w,0),(-w,h)]
    for t in np.linspace(0,1,n): a=t*math.pi; q=1-.09*abs(math.sin(a*4.5))*k; P.append((-math.cos(a)*w*q,h+(abs(math.sin(a))**.8*.62+.42*max(0,1-abs(t-.5)*3.2)**1.7*.6)*w*1.25*q))
    return P+[(w,h),(w,0)]
def barat():
    reset(R,SP); world('st_fagans_interior_1k',.4); cam(5,3,fstop=3.5,focus=4.8); folds(.09,11,3,mat('s','#74081a',.55,sheen=1,sheenr=.35,sheenc='#ff9a8a',node=noisebump(300,.15,.001,2)),y=.15); g=GD(.2)
    A=mehrab(1.14,1.35); tube([(x,-.16,z-.1) for x,z in A],.035,g); tube([(x*.93,-.16,z*.965-.1) for x,z in A],.014,g)
    em=mat('e','#ffcf8a',.4,glowc='#ffb04a',glow=22); p=np.array(A); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))])
    for d in np.arange(0,L[-1],.095): sphere((np.interp(d,L,p[:,0])*.965,-.2,np.interp(d,L,p[:,1])*.982-.1),.014,em,14)
    def path(t): d=t*L[-1]; return np.interp(d,L,p[:,0])*1.17,np.interp(d,L,p[:,1])*1.07-.08
    rosewall(scatter(path,190,.075,seed=4),[['#a80f22','#7e0a18'],['#c81d2c','#a01020'],['#f7e6d0','#eed3b4']],weights=[5,4,1.4]); r=random.Random(2); leaves(500,r,lambda r:(lambda q:(q[0]+r.gauss(0,.11),q[1]+r.gauss(0,.11)))(path(r.random())),['#1f4a28','#2f5f30'],(.08,.14),y=(-.2,-.08))
    P=[hang(s*x,-.3,3.3,z,i) for s in (-1,1) for i,(x,z) in enumerate([(1.58,.5),(1.45,1.0)])]; blooms(P,[['#fff4e2']]*4,.034,1.5); light((-2.4,-3.2,3.6),size=.8,power=230,color='#ffe2bd'); light((2.6,-3,1),size=1.4,power=90,color='#ffc58a'); render('barat')
def walima():
    reset(R,SP); world('studio_small_03_1k',.24); cam(5,3,fstop=2.8,focus=4.75); folds(.085,8,6,mat('s','#cdb9a2',.6,sheen=.5,node=noisebump(260,.1,.001,2))); em=mat('e','#ffe2b0',.4,glowc='#ffc27a',glow=34); r=random.Random(4)
    for i in range(20):
        x=-1.65+i*.174
        for k in range(r.randint(9,20)): z=2.95-k*.13+r.uniform(-.05,.05); sphere((x+r.gauss(0,.022),-.14,z),r.uniform(.006,.012),em,10)
    pts=scatter(lambda t:((-1.62+1.5*t*2,2.98-.62*(1-t*2)**2) if t<.5 else (1.62-1.5*(1-t)*2,2.98-.62*(1-(1-t)*2)**2)),150,.14,seed=8,y=(-.42,-.2))+scatter(lambda t:((-1.55 if t<.5 else 1.55),2.3-(t%.5)*2*1.5),70,.085,seed=9,y=(-.42,-.2))
    rosewall(pts,[['#fffaf3','#f7ecdf'],['#f5d9d2','#ecc3bd'],['#e9d3e0','#d9b9cf']],weights=[6,3,1.6]); leaves(700,r,lambda r:(lambda q:(q[0]+r.gauss(0,.08),q[2]+r.gauss(0,.1)))(r.choice(pts)),['#8fa58a','#a9bba0','#7b937a'],(.08,.15),y=(-.3,-.12)); light((-2.4,-3.2,3.6),size=1.2,power=125,color='#fff3e6'); light((2.8,-3,1.4),size=2,power=26,color='#f3e8ff'); render('walima')
def nikkah():
    reset(R,SP); world('studio_small_03_1k',.22); cam(5,3,fstop=4.5,focus=5); surf(lambda U,V:((U-.5)*6,1.1,V*5-.8),2,2,mat('g','#6b4a24',.9,glowc='#d9a868',glow=.6)); m=mat('j','#f6f1e8',.55); s=.5; o=.047
    for i in range(-4,5):
        for j in range(-1,8):
            x,z=i*s,j*s+.02; R0=s*.4; p=[(x+(R0 if k%2==0 else R0*.66)*math.cos(k*TAU/16),0,z+(R0 if k%2==0 else R0*.66)*math.sin(k*TAU/16)) for k in range(16)]; tube(p,.027,m,True)
            for k in range(0,16,4):   # arms joining the stars
                a=k*TAU/16; tube([p[k],(x+s/2*math.cos(a),0,z+s/2*math.sin(a))],.025,m)
            q=[(x+s/2+.14*math.cos(k*TAU/8+TAU/16),0,z+s/2+.14*math.sin(k*TAU/8+TAU/16)) for k in range(8)]; tube(q,.024,m,True)
            for k in (2,6,10,14): a=k*TAU/16; tube([p[k],(x+(s/2*1.414-.13)*math.cos(a),0,z+(s/2*1.414-.13)*math.sin(a))],.023,m)
    P=[];C=[]
    for sd in (-1,1):
        for i in range(6): P.append(hang(sd*(1.58-i*.115),-.3-.04*(i%2),3.3,.55+i*.37+(i%2)*.1,i)); C.append([['#fffdf6'],['#fffdf6'],['#d92f45','#fffdf6','#fffdf6']][i%3])
    blooms(P,C,.04,1.45); rosewall(scatter(lambda t:(-1.7+3.4*t,3.0-.0*t),80,.09,(.08,.1,.13),6,(-.42,-.22)),[['#fffaf2','#f5ebdc'],['#d23148','#a91f34']],weights=[5,1.3]); light((-2.4,-3.4,3.4),size=1.2,power=120,color='#fff4e4'); light((2.8,-3,1.2),size=2,power=50,color='#e8f3ff'); render('nikkah')
def dholki():
    reset(R,SP); rich(); world('st_fagans_interior_1k',.4); cam(5,3,fstop=5,focus=4.8); cols=['#d5186b','#f08a12','#128a6a','#6a2a9c','#f2c11a','#0f7fae','#d5186b','#f08a12']; g=GD(.25); n=8; w=3.6/n; mir=mat('mi','#ffffff',.04,1)
    for i,c in enumerate(cols):
        x0=-1.8+i*w; ph=i*1.3
        def fn(U,V,x0=x0,ph=ph): X=x0+U*w; Z=V*3.7-.4; return X,-.06*np.sin(U*math.pi)-.035*np.sin(U*TAU*2+ph+np.sin(Z*1.3+ph)*.5),Z
        surf(fn,60,60,mat('c%d'%i,c,.6,sheen=.7,node=noisebump(240,.12,.001,2)))
        tube([(x0,-.055,z) for z in np.linspace(-.4,3.3,20)],.02,g)
        for z in np.arange(.1,3.1,.3):
            z2=z+(i%2)*.15; o=sphere((x0+w/2,-.135,z2),.045,mir,28,(1,.12,1)); tube([(x0+w/2+.054*math.cos(a),-.135,z2+.054*math.sin(a)) for a in np.linspace(0,TAU,24,endpoint=False)],.011,g,True)
            for a in np.arange(8)/8*TAU: sphere((x0+w/2+.086*math.cos(a),-.12,z2+.086*math.sin(a)),.013,mat('d',cols[(i+4)%8],.6),10)
    P=[swag(-1.8+k*.72,-1.08+k*.72,3.05,.32,-.34) for k in range(5)]; blooms(P,[['#ffb515'],['#fff1d4'],['#f0590e'],['#fff1d4'],['#ffb515']],.075,1.3,5)
    r=random.Random(5)
    for k in range(6):
        x=-1.8+k*.72; tube([(x,-.36,3.2),(x,-.36,2.62)],.006,g); [mesh(*(lambda T:(T[0],T[1]))((lambda c:([(x,-.36,2.62)]+[(x+.02*math.cos(a),-.36+.02*math.sin(a),2.6) for a in c]+[(x+.05*math.cos(a),-.36+.05*math.sin(a),2.36) for a in c],[(1+i,1+(i+1)%16,17+(i+1)%16,17+i) for i in range(16)]))(np.arange(16)/16*TAU)),mat('t',cols[k%5],.7,sheen=.5)),sphere((x,-.36,2.63),.035,g,20)]
    light((-2.4,-3.2,3.6),size=.8,power=170,color='#fff0d8'); light((2.6,-3.2,1.2),size=1.5,power=45); render('dholki')
def mangni():
    reset(R,SP); world('studio_small_03_1k',.45); cam(5,3,fstop=3.2,focus=4.75); folds(.07,8,9,mat('s','#e3b4ac',.6,sheen=.7,sheenc='#fff0ea',node=noisebump(260,.1,.001,2)),y=.1); g=mat('rg','#d99a7c',.16,1)
    for cx,y in ((-.42,-.2),(.42,-.27)): tube([(cx+1.0*math.cos(a),y,1.62+1.0*math.sin(a)) for a in np.linspace(0,TAU,120,endpoint=False)],.03,g,True)
    P=scatter(lambda t:(-.42+1.0*math.cos(1.75+t*2.3),1.62+math.sin(1.75+t*2.3)),75,.075,seed=2)+scatter(lambda t:(.42+1.0*math.cos(1.4-t*2.3),1.62+math.sin(1.4-t*2.3)),75,.075,seed=3); rosewall(P,[['#fff5ee','#f7e2d8'],['#f0b8b4','#e39c9d'],['#c9647a','#ad4a64']],weights=[4,4,1.6]); r=random.Random(3); leaves(480,r,lambda r:(lambda q:(q[0]+r.gauss(0,.1),q[2]+r.gauss(0,.1)))(r.choice(P)),['#7c9474','#5f7d5c','#98ab8c'],(.08,.15),y=(-.22,-.1)); em=mat('e','#ffe2b0',.4,glowc='#ffbe7a',glow=24)
    for _ in range(150): sphere((r.uniform(-1.6,1.6),-.12,r.uniform(0,3.05)),.008,em,10)
    light((-2.6,-3,3.6),size=1,power=290,color='#fff0e4'); light((2.8,-3.2,1.2),size=2,power=70); render('mangni')
def star(x,y,z,s,m,d=.02,n=5,k=.42,rot=0):
    a=np.arange(2*n)/(2*n)*TAU+math.pi/2+rot; q=np.where(np.arange(2*n)%2,k,1)*s; P=[(x+q[i]*math.cos(a[i]),z+q[i]*math.sin(a[i])) for i in range(2*n)]; N=2*n; V=[(p[0],y,p[1]) for p in P]+[(x,y-d,z),(x,y+d,z)]; mesh(V,[(i,(i+1)%N,N) for i in range(N)]+[((i+1)%N,i,N+1) for i in range(N)],m,False)
def crescent(x,y,z,s,m,d=.05,rot=.6,off=.36,rr=.8):
    c=off*s; R1=rr*s; ax=(s*s-R1*R1+c*c)/(2*c); a0=math.acos(ax/s); b0=math.acos((ax-c)/R1); A=[(s*math.cos(t),s*math.sin(t)) for t in np.linspace(a0,TAU-a0,70)]; B=[(c+R1*math.cos(t),R1*math.sin(t)) for t in np.linspace(b0,TAU-b0,70)]; q=lambda p:(x+p[0]*math.cos(rot)-p[1]*math.sin(rot),z+p[0]*math.sin(rot)+p[1]*math.cos(rot)); V=[]
    for (a,b) in zip(A,B): a,b=q(a),q(b); mx,mz=(a[0]+b[0])/2,(a[1]+b[1])/2; V+=[(a[0],y,a[1]),(mx,y-d,mz),(b[0],y,b[1]),(mx,y+d,mz)]
    mesh(V,[(4*i+k,4*i+(k+1)%4,4*i+4+(k+1)%4,4*i+4+k) for i in range(69) for k in range(4)],m)
def eid():
    reset(R,SP,look='AgX - High Contrast'); world('st_fagans_interior_1k',.13); cam(5,3,fstop=2,focus=4.7); folds(.07,7,4,mat('s','#123a5e',.7,sheen=.6,sheenc='#7ac4ff'),y=.4); g=GD(.2); r=random.Random(9); core=mat('core','#ffd28a',.5,glowc='#ffb24a',glow=9); em=mat('e','#ffe0a8',.4,glowc='#ffc46a',glow=28); gls=mat('gl','#ffcf80',.3,glowc='#ff9d3a',glow=1.6,alpha=.55)
    crescent(-.05,-.1,2.42,.44,g); star(.36,-.12,2.55,.13,g,.03)
    def lantern(x,y,z,s):
        tube([(x,y,z+s*1.05),(x,y,3.6)],.005,g); a=np.arange(6)/6*TAU+.3; P=lambda rr,h:[(x+rr*s*math.cos(q),y+rr*s*math.sin(q),z+h*s) for q in a]
        A,B,C,D,T=P(.2,-.72),P(.42,-.42),P(.42,.32),P(.24,.62),P(.07,.9)
        for lo,hi in ((A,B),(B,C),(C,D),(D,T)): mesh(lo+hi,[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)],g if lo is D or lo is A else gls,False)
        for rg in (A,B,C,D): tube(rg,.02*s**.5,g,True)
        for i in range(6): tube([A[i],B[i],C[i],D[i],T[i]],.016*s**.5,g); [tube([B[i],C[(i+1)%6]],.008,g),tube([C[i],B[(i+1)%6]],.008,g)]
        sphere((x,y,z-.05*s),.16*s,core,20); sphere((x,y,z+.96*s),.06*s,g,16); sphere((x,y,z-.8*s),.06*s,g,16); light((x,y-.02,z-.05),size=.1,power=7*s,color='#ffad55',kind='POINT')
    for q in [(-1.2,-.35,1.95,.5),(1.18,-.3,2.1,.46),(-.72,0,2.62,.26),(.78,.05,2.72,.24),(1.42,.0,1.15,.3),(-1.47,.1,1.02,.26)]: lantern(*q)
    for i in range(26):
        x=-1.65+i*.132; y=r.uniform(-.1,.25); z=r.uniform(1.5,2.95); tube([(x,y,z),(x,y,3.6)],.0015,g); star(x,y,z,r.uniform(.022,.05),g,.012)
        for k in range(3): sphere((x+r.gauss(0,.02),y,r.uniform(z,3.1)),.009,em,10)
    light((-2.6,-3.4,3.4),size=1.2,power=120,color='#cfe2ff'); light((2.4,-3.2,2),size=1,power=60,color='#ffd9a8'); render('eid')
def basant():
    reset(R,SP); world(color='#9fd0f5',strength=.8); cam(5,3,fstop=3.5,focus=4.6)
    def sk(t,p):
        q=t.nodes.new('ShaderNodeTexCoord'); a=t.nodes.new('ShaderNodeMapping'); a.inputs['Scale'].default_value=(.35,1,.9); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.0; n.inputs['Detail'].default_value=10; n.inputs['Roughness'].default_value=.55; r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.48; r.color_ramp.elements[0].color=rgb('#4fa6e6'); r.color_ramp.elements[1].position=.72; r.color_ramp.elements[1].color=rgb('#ffffff'); L=t.links; L.new(q.outputs['Object'],a.inputs[0]); L.new(a.outputs[0],n.inputs[0]); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.95; p.inputs['Base Color'].default_value=(0,0,0,1)
    surf(lambda U,V:((U-.5)*16,6,V*12-4),2,2,mat('sky','#000',1,node=sk)); r=random.Random(11); C=['#e8203f','#ffc815','#12a05c','#f0187c','#ff7a14','#6a2bb8','#ffffff','#1356c4']; bam=mat('ba','#b98a4a',.6)
    def kite(x,y,z,s,tilt,a,b,k):
        ca,sa=math.cos(tilt),math.sin(tilt); q=lambda u,v,d=0:(x+(u*ca-v*sa)*s,y-d*s+.05*s*u*u,z+(u*sa+v*ca)*s); ma,mb=mat('k',a,.55,sss=.15),mat('k',b,.55,sss=.15); top,bot,l,rt,o=(0,1),(0,-.92),(-.92,.05),(.92,.05),(0,.05); N=10
        def tri(p0,p1,p2,m,d=0):
            V=[]; idx={}
            for i in range(N+1):
                for j in range(N+1-i): idx[i,j]=len(V); V.append(q(*(np.array(p0)*(1-(i+j)/N)+np.array(p1)*i/N+np.array(p2)*j/N),d))
            mesh(V,[(idx[i,j],idx[i+1,j],idx[i,j+1]) for i in range(N) for j in range(N-i)]+[(idx[i+1,j],idx[i+1,j+1],idx[i,j+1]) for i in range(N-1) for j in range(N-1-i)],m)
        if k==0: tri(top,l,o,ma); tri(top,o,rt,mb); tri(bot,o,l,mb); tri(bot,rt,o,ma)
        if k==1: tri(top,l,rt,ma); tri(bot,rt,l,ma); [tri((0,.42),(-.36,.05),(.36,.05),mb,.012),tri((0,-.32),(.36,.05),(-.36,.05),mb,.012)]
        if k==2: tri(top,l,rt,ma); tri(bot,rt,l,mb)
        tri((0,-.72),(-.3,-1.2),(.3,-1.2),mb,.01); tube([q(0,1,.02),q(0,-.95,.02)],.012*s,bam); tube([q(u,.05+.34*(1-(u/.92)**2),.02) for u in np.linspace(-.92,.92,20)],.009*s,bam)
        w=r.uniform(-.6,.6); tube([(x+w*t**1.5*1.2,y-.05-t*.9,z-t*(z+1.2)) for t in np.linspace(0,1,24)],.0016,mat('st','#ffffff',.6))
    for i,(x,z,s,y) in enumerate([(-1.08,2.32,.42,-.3),(1.1,2.2,.46,-.35),(.1,2.62,.3,.6),(-1.3,1.15,.28,.4),(1.4,1.1,.27,.6),(-.5,2.05,.17,2),(.58,1.9,.16,2.2),(-1.75,2.8,.24,1.2),(1.9,2.95,.26,1),(-.62,2.95,.17,1.8),(.72,2.98,.2,1.4),(0,1.6,.12,3),(-1.0,.62,.13,3),(1.05,.6,.13,3)]): a=C[i%8]; b=C[(i*3+1)%8]; kite(x,y,z,s,r.uniform(-.45,.45),a,b if b!=a else '#ffffff',i%3)
    fl=[xf((r.uniform(-2.2,2.2),r.uniform(-.2,1.6),r.uniform(-.35,.34)),(r.uniform(0,1.6),0,r.uniform(0,6)),r.uniform(.022,.042)) for _ in range(2600)]; many(*marigold(1),fl,mat('f','#ffd21a',.6,sss=.15)); leaves(9000,r,lambda r:(r.uniform(-2.2,2.2),r.uniform(-.7,.14)),['#5f9a35','#7bb042','#467f2c'],(.1,.24),y=(-.2,1.6),shape=.2); light((-3,-5,6),(0,0,1.4),size=3,power=3.2,color='#fff3da',kind='SUN'); render('basant')
def azadi():
    reset(R,SP); world('studio_small_03_1k',.5); cam(5,3,fstop=5,focus=4.8); folds(.07,8,4,mat('s','#0a5a35',.6,sheen=.7,sheenc='#9dffc4',node=noisebump(260,.1,.001,2)),y=.35); w=mat('w','#ffffff',.35,coat=.4)
    garland(lambda t:((-1.42+.12*math.sin(t*20) if t<.5 else 1.42+.12*math.sin(t*20)),0,(t%.5)*2*2.9),['#ffffff','#0b7a45','#f4fff8','#1fa463','#064d2c','*dfe6e2'],5,230,(.08,.11,.15,.2),.17); crescent(-.04,-.05,2.12,.5,w,.07,.62); star(.3,-.1,2.42,.17,w,.05,rot=-.3); r=random.Random(3)
    ms=[mat('f1','#ffffff',.7),mat('f2','#0c8a4e',.7)]
    for row,(z,d) in enumerate([(3.05,.2)]):
        p=swag(-1.8,1.8,z,d,-.5,200); tube(p,.006,ms[0])
        for i in range(17): a=np.array(p[4+i*11]); b=np.array(p[13+i*11]); c=(a+b)/2; mesh([a,b,(c[0],c[1]-.05,c[2]-.24)],[(0,1,2)],ms[i%2])
    light((-2.6,-3.4,4),size=1.1,power=320,color='#fff6e8'); light((3,-3,1.6),size=2,power=80); render('azadi')
A=dict(mehndi=mehndi,mayun=mayun,barat=barat,walima=walima,nikkah=nikkah,dholki=dholki,mangni=mangni,eid=eid,basant=basant,azadi=azadi)
if __name__=='__main__':
    for n in (sys.argv[1:] or A):
        try: A[n]()
        except Exception: import traceback; print('FAIL',n); traceback.print_exc()
