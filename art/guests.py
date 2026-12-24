from props import *
# Vinyl-toy guests for the demo. Units match the props: eyes at x = -.5/.5, z = 0.
def head(skin,brow,lip='#8c2f35',mood=0):
    sk=mat('sk',skin,.42,0,sss=.12,coat=.25,coatr=.25); ink=mat('ink','#120b0a',.12,coat=1); w=mat('w','#fdfbf7',.2,coat=1)
    bpy.context.scene; o=sphere((0,0,-.18),1.34,sk,96,(1,.88,1.14)); both(lambda s: sphere((s*1.3,.1,-.22),.26,sk,40,(.6,.7,1.1)))
    face=lambda x,z,l=0:(x,-.88*1.34*math.sqrt(max(0,1-(x/1.34)**2-((z+.18)/(1.34*1.14))**2))-l,z)
    for s in (-1,1):
        if mood==1 and s==1 or mood==2: tube([face(s*.5+.2*math.cos(a),-.06+.15*math.sin(a),.015) for a in np.linspace(.25,math.pi-.25,24)],.042,ink)
        else: sphere(face(s*.5,0,-.05),.165,ink,40,(1,.55,1.2)); x,y,z=face(s*.5,0,.05); sphere((x-.05,y,z+.07),.045,mat('h','#ffffff',.2,glowc='#ffffff',glow=1.5),16)
        tube([face(s*.5+.24*t,.4+.07*(1-t*t)+(.05 if mood else 0),.01) for t in np.linspace(-1,1,20)],.05,mat('b',brow,.6))
        c=sphere(face(s*.85,-.6,-.1),.24,mat('c','#f2746b',.5,alpha=.35),30,(1,.5,.8))
    sphere(face(0,-.52,-.04),.17,sk,40,(1,.9,.85)); W=.48 if mood!=1 else .4
    def mouth(U,V):
        x=(U*2-1)*W; top=-.98-.03*(1-(x/W)**2); bot=-.98-(.36 if mood==2 else .26)*(1-(x/W)**2)**.7; z=top+(bot-top)*V; r=np.sqrt(np.clip(1-(x/1.34)**2-((z+.18)/(1.34*1.14))**2,0,1)); return x,-.88*1.34*r-.012,z
    surf(mouth,40,16,mat('mo','#5d1420',.4)); surf(lambda U,V:(lambda q:(q[0]*.93,q[1]-.012,q[2]-.012))(mouth(U,V*(.42 if mood==2 else .6))),40,10,w); tube([face(x,-.98-.03*(1-(x/W)**2),.02) for x in np.linspace(-W,W,30)],.03,mat('lp',lip,.4))
def body(col,skin,kind):
    m=mat('cl',col,.75,sheen=.4,node=noisebump(120,.12,.004,3)); tube([(0,.05,-1.3),(0,.05,-2.3)],.42,mat('nk',skin,.45,sss=.12))
    surf(lambda U,V:((lambda a,h:((np.sin(a)*(.55+1.75*np.sin(np.clip(h*1.25,0,1)*1.571)**.75)),-np.cos(a)*(.5+.75*np.sin(np.clip(h*1.2,0,1)*1.571)**.8)+.1,-1.95-3.2*h**1.25))(U*TAU,V)),120,60,m,close=True)
    if kind==0: a=np.linspace(0,TAU,90,endpoint=False); tube([(math.sin(q)*.62,-math.cos(q)*.58+.08,-1.92-.12*math.cos(q)) for q in a],.14,m,True)
    if kind==1: tube([(math.sin(q)*.95,-math.cos(q)*.86,-2.25-.42*math.cos(q)) for q in np.linspace(-1.5,1.5,60)],.028,GOLD()); sphere((0,-.98,-2.7),.11,GOLD(),24)
    if kind==2: both(lambda s: surf(lambda U,V:(s*(.12+.62*U*(1-V)+.12*V),-.72-.32*V+.12*U,-1.75-1.15*V-.15*U),20,20,mat('lap','#fff6e6',.7)))
def hand(skin,s,m0=0):
    sk=mat('hs',skin,.42,0,sss=.12,coat=.25,coatr=.25); x=s*2.15; tube([(s*1.9,-.5,-4.8),(s*2.1,-.95,-3.2),(x,-1.2,-1.9)],.27,sk); sphere((x,-1.25,-1.6),.36,sk,40,(1,.65,1.05))
    for dx,t in ((-.17,-.2),(.17,.2)): tube([(x+dx,-1.28,-1.4),(x+dx+t*.6,-1.32,-.75),(x+dx+t,-1.34,-.35)],.125,sk); sphere((x+dx+t,-1.34,-.35),.125,sk,24)
    for dx in (-.08,.14): sphere((x+dx,-1.5,-1.5),.15,sk,24,(1,1,1.3))
def hair(k):
    if k==0: m=mat('ha','#1d120e',.5,coat=.2,node=noisebump(9,.5,.05,3)); sphere((0,.12,.42),1.36,m,72,(1.02,.9,.9)); [sphere((-.95+i*.27,-.62-.32*math.sin(i/7*3.14),1.02+.2*math.sin(i/7*3.14)),.36,m,30) for i in range(8)]
    if k==1:
        m=mat('ha','#a8401a',.38,coat=.35,node=noisebump(5,.25,.04,2)); sphere((0,.22,.12),1.52,m,72,(1.02,.86,1.1)); both(lambda s:[sphere((s*(1.3+.14*math.sin(i*1.2)),.05,.1-i*.36),.46-.012*i,m,34) for i in range(8)])
        both(lambda s: tube([(s*(.05+1.15*t),-1.0+.62*t*t,1.12+.28*math.sin(t*2.4)-.62*t**2.4) for t in np.linspace(0,1,24)],.3,m))
    if k==2:
        r=random.Random(4); m=mat('ha','#17100f',.7,node=noisebump(14,.7,.05,4)); sphere((0,.42,.55),1.78,m,72,(1,.8,.95)); sphere((0,.1,.55),1.36,m,72,(1.0,.88,.82)); [sphere((lambda a,b:(math.sin(a)*1.6*math.cos(b),.2-.45*abs(math.cos(a))*0+.1,.62+1.52*math.sin(b)))(r.choice([-1,1])*1.57,r.uniform(-.5,1.57)),r.uniform(.2,.34),m,24) for _ in range(110)]
G=[('#c98556','#241511','#e9b12f',0,-1),('#f0bd97','#8a3413','#d6394a',1,1),('#7a4a30','#120c0b','#1f7f79',2,-1)]
def guest(k,mood):
    start(.9); s,b,top,kind,side=G[k]; head(s,b,mood=mood); hair(k); body(top,s,kind)
    if mood!=2: hand(s,side)
    shot(f'guest{k}{mood}',6.2,8,-1.15)
if __name__=='__main__':
    for a in (sys.argv[1:] or [f'{k}{m}' for k in range(3) for m in range(3)]): guest(int(a[0]),int(a[1]))
