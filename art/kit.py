import bpy, math, sys, random, os, time
import numpy as np
from mathutils import Vector, Matrix, Euler
H=os.path.dirname(os.path.abspath(__file__)); TAU=math.tau
def rgb(h):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(x*2 for x in h); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def reset(res=1200, samples=96, w=None, h=None, alpha=False, look='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
    s.render.resolution_x=w or res; s.render.resolution_y=h or res; s.render.film_transparent=alpha; s.view_settings.view_transform='AgX'
    try: s.view_settings.look=look
    except Exception as e: print('look',e)
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; return s
def world(hdr=None, strength=1, rot=0, color=None):
    w=bpy.context.scene.world; n=w.node_tree.nodes; l=w.node_tree.links; bg=next((x for x in n if x.type=='BACKGROUND'),None) or n.new('ShaderNodeBackground'); bg.inputs[1].default_value=strength
    out=next((x for x in n if x.type=='OUTPUT_WORLD'),None) or n.new('ShaderNodeOutputWorld'); l.new(bg.outputs[0],out.inputs[0])
    if color: bg.inputs[0].default_value=rgb(color)
    if hdr:
        t=n.new('ShaderNodeTexEnvironment'); t.image=bpy.data.images.load(f'{H}/hdri/{hdr}.hdr'); m=n.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value=(0,0,math.radians(rot)); g=n.new('ShaderNodeTexCoord'); l.new(g.outputs['Generated'],m.inputs[0]); l.new(m.outputs[0],t.inputs[0]); l.new(t.outputs[0],bg.inputs[0])
def cam(dist=5, width=3, z=1.5, tz=None, fstop=None, focus=None, ortho=False):
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o); o.location=(0,-dist,z); t=Vector((0,0,z if tz is None else tz)); o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler(); d.sensor_width=36; d.lens=36*dist/width
    if ortho: d.type='ORTHO'; d.ortho_scale=width
    if fstop: d.dof.use_dof=True; d.dof.aperture_fstop=fstop; d.dof.focus_distance=focus or dist
    d.clip_end=5000; bpy.context.scene.camera=o; return o
def mat(name='m', color='#ffffff', rough=.5, metal=0, node=None, **k):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF'] if 'Principled BSDF' in m.node_tree.nodes else next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value=rgb(color) if isinstance(color,str) else color; p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    names={'coat':'Coat Weight','coatr':'Coat Roughness','sheen':'Sheen Weight','sheenr':'Sheen Roughness','sss':'Subsurface Weight','trans':'Transmission Weight','ior':'IOR','glow':'Emission Strength','alpha':'Alpha','aniso':'Anisotropic'}
    for a,v in k.items():
        if a=='glowc': p.inputs['Emission Color'].default_value=rgb(v)
        elif a=='sheenc': p.inputs['Sheen Tint'].default_value=rgb(v)
        else: p.inputs[names[a]].default_value=v
    if node: node(m.node_tree,p)
    return m
def vary(cols, rough=None):   # a random colour for each object / island
    def f(t,p):
        i=t.nodes.new('ShaderNodeNewGeometry'); r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; e=r.color_ramp.elements
        while len(e)<len(cols): e.new(.5)
        for k,c in enumerate(cols): e[k].position=k/len(cols); e[k].color=rgb(c)
        t.links.new(i.outputs['Random Per Island'],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Base Color'])
    return f
def noisebump(scale=20, strength=.2, dist=.01, detail=6, then=None):
    def f(t,p):
        g=t.nodes.new('ShaderNodeTexCoord'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; b=t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist; t.links.new(g.outputs['Object'],n.inputs[0]); t.links.new(n.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],p.inputs['Normal'])
        if then: then(t,p)
    return f
def mesh(v, f, m=None, smooth=True, name='o'):
    v=np.asarray(v,dtype=np.float32).reshape(-1,3); f=np.asarray(f,dtype=np.int32); me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); n=f.shape[1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,n,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.full(len(f),smooth)); me.update(calc_edges=True); me.validate()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def gridf(nu,nv,close=False):
    i=np.arange(nu*nv).reshape(nv,nu); a=i[:-1,:-1].ravel(); b=i[:-1,1:].ravel(); c=i[1:,1:].ravel(); d=i[1:,:-1].ravel(); f=np.stack([a,b,c,d],1)
    if close: f=np.concatenate([f,np.stack([i[:-1,-1],i[:-1,0],i[1:,0],i[1:,-1]],1)])
    return f
def surf(fn,nu,nv,m=None,u=(0,1),v=(0,1),close=False,**k):
    U,V=np.meshgrid(np.linspace(*u,nu,endpoint=not close),np.linspace(*v,nv)); x,y,z=fn(U,V); return mesh(np.stack([np.broadcast_to(x,U.shape),np.broadcast_to(y,U.shape),np.broadcast_to(z,U.shape)],-1),gridf(nu,nv,close),m,**k)
def many(v, f, T, m, smooth=True):  # copies one shape; T is (n,4,4)
    v=np.asarray(v,np.float32).reshape(-1,3); f=np.asarray(f,np.int32); n=len(T); T=np.asarray(T,np.float32); P=np.einsum('nij,kj->nki',T[:,:3,:3],v)+T[:,None,:3,3]; return mesh(P,(f[None]+np.arange(n)[:,None,None]*len(v)).reshape(-1,f.shape[1]),m,smooth)
def xf(loc,rot=(0,0,0),s=1): 
    return np.array(Matrix.Translation(loc)@Euler(rot).to_matrix().to_4x4()@Matrix.Diagonal((*( (s,)*3 if np.isscalar(s) else s),1)))
def light(loc, at=(0,0,1.5), size=1, power=100, color='#ffffff', kind='AREA', sizey=None, angle=None, blend=.4):
    d=bpy.data.lights.new('l',kind); d.energy=power; d.color=rgb(color)[:3]
    if kind=='AREA': d.size=size; 
    if kind=='AREA' and sizey: d.shape='RECTANGLE'; d.size_y=sizey
    if kind=='SUN': d.angle=math.radians(size)
    if kind=='SPOT': d.spot_size=math.radians(angle or 40); d.spot_blend=blend; d.shadow_soft_size=size
    if kind=='POINT': d.shadow_soft_size=size
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; return o
def tube(pts, r, m, closed=False, res=12):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.resolution_u=res; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(pts)-1); 
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=closed; s.use_smooth=True; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def sphere(loc,r,m,seg=48,scale=(1,1,1),smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=loc,radius=r); o=bpy.context.object; o.scale=scale; o.data.materials.append(m)
    if smooth: o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    return o
def box(loc,size,m,bevel=0,seg=3,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    return o
def render(name):
    t=time.time(); s=bpy.context.scene; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if s.render.film_transparent else 'RGB'; s.render.filepath=f'{H}/{os.environ.get("OUT","out")}/{name}.png'; bpy.ops.render.render(write_still=True); print('DONE',name,round(time.time()-t),'s',flush=True)
