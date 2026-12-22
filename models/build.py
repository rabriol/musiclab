import bpy,os,math
from mathutils import Vector
s=bpy.context.scene;b=bpy.ops
def mat(name,color,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough)]:n.inputs[k].default_value=v
 return m
silver=mat('Prata',(.88,.85,.81),.96,.18);pearl=mat('Madreperola',(.98,.936,.84),.17,.26);black=mat('Ebonite',(.008,.008,.01),.25,.21);tan=mat('Cortica',(.39,.16,.05),.1,.62);pad=mat('Couro',(.16,.05,.012),.07,.58);ruby=mat('Feltro',(.083,.004,.003),.1,.69)
obs={int(o.name[5:]):o for o in s.objects if o.type=='MESH'}
for i,o in obs.items():
 o.data.materials.clear()
 o.data.materials.append(black if i in [270,178] else tan if i==337 else pearl if i in [171,274,276,277,211,88,81] else ruby if i in [267,268] else pad if i in range(285,301) else silver)
b.object.select_all(action='SELECT');b.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS')
s.world=bpy.data.worlds.new('Studio');s.world.use_nodes=True
w=s.world.node_tree;env=w.nodes.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(os.path.abspath('studio.hdr'));w.links.new(env.outputs[0],w.nodes['Background'].inputs[0])
s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.use_denoising=True;s.cycles.max_bounces=4
s.render.film_transparent=True;s.render.resolution_x=510;s.render.resolution_y=1100;s.render.resolution_percentage=100
from mathutils import Quaternion
for o in list(s.objects):
 if o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
def apply(m,name):
 o=bpy.context.object;o.data.materials.append(m);o.name=name
 for f in o.data.polygons:f.use_smooth=True
 return o
def align(o,axis):
 o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector((0,0,1)).rotation_difference(Vector(axis).normalized());return o
def ring(p,axis,r,w):
 b.mesh.primitive_torus_add(major_segments=96 if r>1 else 40,minor_segments=10,major_radius=r,minor_radius=w,location=p)
 return align(apply(silver,'Aro'),axis)
def bar(a,z,r=.038,m=silver):
 v=Vector(z)-Vector(a);b.mesh.primitive_cylinder_add(vertices=18,radius=r,depth=v.length,location=Vector(a)+v*.5)
 return align(apply(m,'Haste'),v)
def oval(p,axis,r,h,m,name):
 b.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=p)
 o=align(apply(m,name),axis);o.scale=(*r,h);return o
for i in [171,274,276,277,211,88,81]:bpy.data.objects.remove(obs[i],do_unlink=True)
for key,x,y,z,r,base in [('1',.56,-.78,3.75,.273,122),('bis',.67,-.73,3.08,.166,122),('2',.59,-.8,2.25,.269,329),('3',.59,-.83,.93,.27,327),('5',.12,-1.043,-4.47,.28,309),('6',.09,-1.16,-6.37,.285,20),('7',-.03,-1.25,-7.98,.29,21)]:
 p=Vector((x,y,z));n=Vector((.52,-.854,0))
 bar(obs[base].location,p,.094);bar(p-n*.108,p,r+.029)
 ring(p,n,r,.029);oval(p+n*.011,n,(r,r),.057,pearl,'touch_'+key)
for k,i in [('G',2),('b',0),('B',4),('C',3),('e',72),('c',73),('s',120)]:obs[i].name='touch_'+k
for k,p,q in [('D',(-.69,.92,5.34),(-.32,.61,5.55)),('E',(-.72,1.12,4.69),(-.45,.58,4.4)),('F',(-.44,1.34,4.11),(.51,.39,4.41)),('O',(-1.06,.04,4.12),(-.84,.06,5.14))]:
 bar(p,q,.056);oval(p,(-.8,.6,0),(.185,.39),.068,silver,'touch_'+k)
obs[176].data.materials[0]=black
# Rolled rim and neck fittings
ring((3.444,.009,-2.109),(.751,0,.66),2.342,.054)
for z,r in [(7.22,.525),(7.97,.533),(8.08,.53),(-9.54,1.056)]:ring((0,0,z),(0,0,1),r,.028)
for x in [-6.22,-5.72]:
 z=11.77-(x+6)*.298
 ring((x,-.023,z),(1,0,-.298),.448,.044)
 bar((x,-.47,z),(x,-.635,z),.077)
 bar((x,-.621,z-.105),(x,-.621,z+.105),.044)
bar((-6.25,-.47,11.84),(-5.69,-.47,11.679),.046)
for z in [-6.025,-8.208]:
 ring((2.83 if z>-7 else 2.68,-1.9,z),(0,1,0),.207,.021)
for i in [216,217,41,270,44]:
 o=obs[i];bpy.context.view_layer.objects.active=o
 b.object.select_all(action='DESELECT');o.select_set(True)
 b.object.shade_smooth_by_angle(angle=.89)
b.object.select_all(action='SELECT');b.object.transform_apply(location=False,rotation=True,scale=True)
s['credit']='Saxo Low Poly by JanP23 (CC BY 4.0) https://sketchfab.com/3d-models/saxo-low-poly-56297e11e09c4d95a626b6fb657a242d | Adapted keys, hardware and materials for SaxLab. Studio Small 08, Poly Haven (CC0).'
b.export_scene.gltf(filepath=os.path.abspath('alto.glb'),export_format='GLB',export_texcoords=False,export_extras=True,export_cameras=False)
b.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=27.7
cam.location=(17,-34,5);cam.rotation_euler=(Vector((-.69,0,0))-cam.location).to_track_quat('-Z','Y').to_euler()
s.render.resolution_x=1050;s.render.resolution_y=1920;s.cycles.samples=12
s.render.filepath='//SaxLab.png';b.file.pack_all();b.wm.save_as_mainfile(filepath=os.path.abspath('../outputs/SaxLab-Alto.blend'),compress=True);b.render.render(write_still=True)
