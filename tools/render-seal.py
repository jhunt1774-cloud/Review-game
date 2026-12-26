import bpy as b, math as m, os
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=12
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=256
s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
def mat(name,color,metal):
 a=b.data.materials.new(name);a.use_nodes=True
 p=a.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Roughness'].default_value=.27
 p.inputs['Metallic'].default_value=metal
 return a
gold=mat('Sun gold',(1,.53,.105),.74)
jade=mat('Heart',(.01,.64,.33),.32)
def stone(z,r,h,material):
 b.ops.mesh.primitive_cone_add(vertices=8,radius1=r,radius2=r*.48,depth=h,location=(0,0,z))
 a=b.context.object;a.scale=(.74,1.25,1);a.data.materials.append(material)
 a.modifiers.new('Polish','BEVEL').width=.025
stone(0,1,.25,gold);stone(.24,.88,.48,jade)
for r in [1,1.09]:
 b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.032 if r==1 else .016)
 b.context.object.data.materials.append(gold)
for i in range(8):
 a=i*m.pi/4
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.08,location=(1.05*m.cos(a),1.05*m.sin(a),.06))
 b.context.object.data.materials.append(gold)
for x,y,p in [(-3,4,650),(4,-2,380)]:
 b.ops.object.light_add(type='AREA',location=(x,y,3));o=b.context.object;o.data.energy=p;o.data.size=3;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,0,6));s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=2.65
s.render.filepath=os.path.abspath('assets/emerald-seal.png')
b.ops.render.render(write_still=True)
