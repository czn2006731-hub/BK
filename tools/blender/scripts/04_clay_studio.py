"""Build editable clay studies. blender -b --factory-startup -P 04_clay_studio.py -- prince|world"""
import bpy, sys, random, json, struct
from pathlib import Path
from math import sin, cos, pi, radians, exp
from mathutils import Vector as V, Quaternion
sys.path.insert(0, str(Path(__file__).parent))
import b612_lib as lib

root = Path(__file__).resolve().parents[3]
source = root/'photo/b612'
models = root/'frontend-clean/assets/models'
preview = root/'docs/little-prince/asset-previews/b612'
for folder in (source, preview, models):
    folder.mkdir(exist_ok=True, parents=True)
assert bpy.app.background, 'Run in a separate background Blender process'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 24
sc.view_settings.exposure = -.83
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.look = 'AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version = 0
random.seed(612)
Z = V((0,0,1))
O = (0,0,0)
mats = {}

def palette(**colors):
    for name, color in colors.items():
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        mats[name] = m
        nt = m.node_tree
        b = nt.nodes.get('Principled BSDF')
        rgb = tuple(lib.hex_rgb(color))[:3]+(1,)
        m.diffuse_color = rgb
        b.inputs['Base Color'].default_value = rgb
        b.inputs['Roughness'].default_value = .91
        if name == 'Crystal':
            b.inputs['Roughness'].default_value = .05
            b.inputs['IOR'].default_value = 1.45
            b.inputs['Transmission Weight'].default_value = 1
            b.inputs['Alpha'].default_value = .24
            m.surface_render_method = 'BLENDED'
            m.diffuse_color = (*rgb[:3],.18)
        elif name in ('Ember','Spark','Lens','Pupil','Pool'):
            b.inputs['Roughness'].default_value = .24
            if name in ('Ember','Spark'):
                b.inputs['Emission Color'].default_value = rgb
                b.inputs['Emission Strength'].default_value = 3
        else:
            coord = nt.nodes.new('ShaderNodeTexCoord')
            noise = nt.nodes.new('ShaderNodeTexNoise')
            bump = nt.nodes.new('ShaderNodeBump')
            coord.location=(-950,0)
            noise.location=(-720,0)
            bump.location=(-420,0)
            noise.inputs['Scale'].default_value = 42 if name in ('Sand','Ash','Pumice') else 135
            noise.inputs['Detail'].default_value = 3
            bump.inputs['Strength'].default_value = .31
            bump.inputs['Distance'].default_value = .016 if name in ('Sand','Ash','Pumice') else .003
            nt.links.new(coord.outputs['Object'],noise.inputs['Vector'])
            nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
            nt.links.new(bump.outputs[0],b.inputs['Normal'])

def group(name, parent=None, pos=O):
    obj = bpy.data.objects.new(name,None)
    sc.collection.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    obj.empty_display_size = .06
    return obj

def surface(name,p,c,rows,cap=True):
    n = len(rows[0])
    verts = [v for row in rows for v in row]
    faces = [(k+i,k+(i+1)%n,k+(i+1)%n+n,k+i+n)
             for k in range(0,len(verts)-n,n) for i in range(n)]
    if cap:
        faces += [tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(obj)
    obj.parent = p
    mesh.materials.append(mats[c])
    for f in mesh.polygons:
        f.use_smooth = True
    return obj

def angles(n):
    return [2*pi*i/n for i in range(n)]

def loft(name,p,c,profile,n=14,pos=O):
    rows = []
    for z,r,*extra in profile:
        ry,x,y = (extra+[0,0])[:3] if extra else (r,0,0)
        rows.append([(x+r*cos(a),y+ry*sin(a),z) for a in angles(n)])
    o = surface(name,p,c,rows)
    o.location = pos
    return o

def egg(name,p,c,pos,r,n=10,h=7):
    x,y,z = (r,r,r) if isinstance(r,(int,float)) else r
    return loft(name,p,c,[(z*sin(t),x*cos(t),y*cos(t)) for t in
                [(i/h-.5)*3.04 for i in range(h+1)]],n,pos)

def sweep(name,p,c,path,width,depth=1,n=8,axis=(0,1,0)):
    pts = list(map(V,path))
    rows = []
    for i,v in enumerate(pts):
        tangent = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        w = tangent.cross(V(axis)).normalized()
        d = tangent.cross(w)
        r = width[i] if isinstance(width,list) else width
        rows.append([v+r*(cos(a)*w+depth*sin(a)*d) for a in angles(n)])
    return surface(name,p,c,rows)

def strand(name,p,c,points,r,depth=.78,n=8,axis=(0,1,0)):
    a,b,d,e = map(V,points)
    path = [a*(1-t)**3+3*b*t*(1-t)**2+3*d*t*t*(1-t)+e*t**3
            for t in (0,.16,.34,.54,.74,.9,1)]
    return sweep(name,p,c,path,[r*f for f in (.38,.86,1,.93,.65,.33,.065)],depth,n,axis)

def tint(obj,fn):
    col = obj.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for v in obj.data.vertices:
        base = obj.data.materials[0].diffuse_color
        col.data[v.index].color = (*[a*b for a,b in zip(base,fn(*v.co))],1)
    m = obj.data.materials[0]
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = col.name
    vc.location = (-780,350)

    nt.links.new(vc.outputs[0],b.inputs['Base Color'])


def prince():
    palette(Blush='FFBB85',Peach='FFBB85',Cheek='E99265',Pupil='392323',Brow='93502C',Butter='FFBD27',
            Honey='EE9818',Sun='FFCC42',Silk='FFAB12',Moss='888F40',Leaf='ABB34E',
            Fern='646F33',Boot='925736',Sole='653925',Stitch='C3834F',Spark='FFF1C3')
    hero = group('LittlePrince')
    head = group('Head',hero,(0,0,1.13))
    face = egg('Face',head,'Blush',(0,-.024,.165),(.189,.168,.182),32,20)
    def blush(x,y,z):
        a = exp(-((abs(x)-.103)**2+(z+.044)**2)/.00135) if y<0 else 0
        return (1,1-.53*a,1-.45*a)
    tint(face,blush)
    for s in (-1,1):
        egg('Ear',head,'Peach',(s*.183,-.018,.101),(.039,.033,.044))
        egg('Ear_fold',head,'Cheek',(s*.19,-.045,.102),(.021,.008,.026),8,5)
        egg('Eye',head,'Pupil',(s*.076,-.177,.156),(.014,.011,.019),12)
        egg('Catchlight',head,'Spark',(s*.076-.003,-.187,.163),.003,6,4)
        strand('Brow',head,'Brow',[(s*x,y,z) for x,y,z in
               [(.061,-.177,.216),(.076,-.17,.229),(.095,-.159,.226),(.108,-.154,.208)]],.0055)
    egg('Nose',head,'Peach',(0,-.19,.124),(.021,.018,.017))
    sweep('Smile',head,'Brow',[(x,-.178+x*x*2,.089+6*x*x) for x in
          [-.032,-.024,-.012,0,.012,.024,.032]],[.001,.0026,.003,.003,.003,.0026,.001],n=6)
    egg('Hair_cap',head,'Honey',(0,.05,.228),(.218,.184,.183),20,12)
    for i,a in enumerate([-1.46,-1.12,-.73,-.34,.05,.44,.83,1.22,1.54]):
        def curl(t,r,z):
            return (r*sin(t),.045+r*cos(t)*.92,z)
        strand('Nape',head,'Butter' if i%2 else 'Honey',
               [curl(a,.09,.385),curl(a-.25,.274,.311),curl(a,.237,.119),curl(a+.32,.161,.054)],.065,axis=(sin(a),cos(a),0))
    for s in (-1,1):
        for j,(points,r) in enumerate([
            ([(.105,-.075,.31),(.19,-.13,.293),(.174,-.105,.181),(.177,-.097,.163)],.042),
            ([(.105,-.03,.348),(.231,-.05,.324),(.205,-.067,.184),(.28,-.06,.219)],.059),
            ([(.086,.054,.323),(.207,.02,.335),(.243,.003,.364),(.202,.005,.41)],.056),
            ([(.125,.055,.27),(.228,.08,.214),(.18,.076,.139),(.242,.054,.156)],.047)]):
            strand('Temple',head,'Butter',[(s*x,y,z+(s*.012 if j else 0)) for x,y,z in points],r)
    for i,points in enumerate([
        [(.07,.034,.327),(.024,.061,.445),(-.128,.025,.37),(-.092,.008,.466)],
        [(-.065,-.035,.334),(-.022,-.03,.407),(.116,-.018,.427),(.166,-.06,.326)],
        [(.021,-.113,.35),(-.082,-.128,.373),(-.13,-.147,.239),(-.214,-.11,.278)],
        [(.02,-.119,.335),(.126,-.16,.377),(.119,-.158,.277),(.191,-.122,.24)],
        [(.062,-.134,.359),(-.018,-.2,.361),(-.027,-.217,.232),(-.111,-.186,.252)]]):
        strand('Fringe',head,'Sun' if i%2==0 else 'Butter',points,.057,depth=.72,n=10)
    loft('Jacket',hero,'Leaf',[(.736,.12,.084),(.745,.145,.099),(.77,.15,.103),
         (.86,.125,.092),(.982,.129,.099),(1.022,.137,.094),(1.063,.111,.078),(1.08,.065,.056)],20)
    loft('Waist',hero,'Moss',[(.612,.045,.036),(.665,.09,.077),(.72,.14,.091),(.764,.135,.087)],16)
    for i in range(3):
        egg('Button',hero,'Butter',(0,-.098,.813+i*.078),(.016,.012,.016),8,5)
    for s,side in [(-1,'R'),(1,'L')]:
        leg = group('Leg_'+side,hero,(s*.077,0,.704))
        loft('Breeches',leg,'Moss',[(z,r,r*.94,s*x,0) for z,r,x in [
            (-.527,.05,.052),(-.49,.089,.052),(-.447,.104,.052),(-.35,.108,.047),
            (-.23,.097,.031),(-.102,.088,.009),(.008,.084,-.007),(.058,.072,-.008)]])
        boot = group('Boot_'+side,leg,(s*.051,0,-.704))
        boot.rotation_euler.z = s*.19
        loft('Leather',boot,'Boot',[(.012,.078,.128,0,-.044),(.032,.09,.14,0,-.044),
             (.068,.088,.133,0,-.04),(.087,.079,.105,0,-.023),(.103,.068,.071),
             (.155,.067,.069),(.172,.078,.078),(.196,.076,.076),(.201,.062,.062)])
        loft('Outsole',boot,'Sole',[(0,.074,.122),(.006,.086,.137),(.02,.09,.14),(.026,.086,.135)],14,(0,-.044,0))
        loft('Boot_cuff',boot,'Stitch',[(.162,.073),(.169,.08),(.19,.079),(.196,.07)],12)
        arm = group('Arm_'+side,hero,(s*.106,0,1.008))
        arm.rotation_euler.y = -s*.59
        loft('Sleeve',arm,'Leaf',[(-.355,.063),(-.349,.074),(-.325,.075),(-.21,.064),
                                 (-.174,.068),(-.14,.065),(-.032,.061),(.014,.046),(.031,.012)],12)
        loft('Cuff',arm,'Moss',[(-.354,.067),(-.347,.076),(-.33,.077),(-.325,.073)],12)
        hand = group('Hand_'+side,arm,(0,0,-.344))
        hand.rotation_euler.y = s*.32
        egg('Palm',hand,'Peach',(0,0,-.055),(.042,.045,.073))
        egg('Thumb',hand,'Peach',(-s*.032,-.029,-.074),(.021,.022,.048),8)
        for k in range(4):
            egg('Finger',hand,'Peach',(.009*s,k*.022-.033,-.106),(.023,.014,.043-.005*abs(k-1)),7,5)
        pocket = egg('Pocket',hero,'Moss',(s*.091,-.077,.819),(.036,.009,.016),10,5)
        pocket.rotation_euler.z = s*.51
        egg('Collar',hero,'Fern',(s*.047,-.087,1.014),(.041,.018,.057)).rotation_euler.y = -s*.38
    egg('Neck',hero,'Peach',(0,0,1.12),(.075,.069,.089))
    for z,tilt in [(1.069,.045),(1.109,-.1)]:
        egg('Scarf_fold',hero,'Silk',(0,0,z),(.144,.13,.046),20).rotation_euler.y = tilt
    scarf = group('Scarf',hero,(.075,.069,1.099))
    for j in range(2):
        path = [(t*(.43-.09*j),.13*t,.029*sin(t*7+1)-.116*j*t) for t in [i/16 for i in range(17)]]
        sweep('Ribbon',scarf,'Silk' if j==0 else 'Honey',path,
              [(.047-.02*j)*(1+.46*t/16) for t in range(17)],.22,10)
    return hero

def studio(space=False):
    sc.world = bpy.data.worlds.new('Sky_Backdrop')
    sc.world.use_nodes = True
    nt = sc.world.node_tree
    bg = nt.nodes.get('Background')
    bg.inputs[0].default_value = (.42,.49,.76,1)
    bg.inputs[1].default_value = .63
    if space:
        def node(kind,x,y):
            v = nt.nodes.new('ShaderNode'+kind)
            v.location = (x,y)
            return v
        sky = node('Background',-160,-180)
        coords = node('TexCoord',-1100,-200)
        vor = node('TexVoronoi',-880,-220)
        vor.inputs['Scale'].default_value = 46
        nt.links.new(coords.outputs['Normal'],vor.inputs['Vector'])
        ramp = node('ValToRGB',-570,-200)
        ramp.color_ramp.elements[0].position = .002
        ramp.color_ramp.elements[0].color = (6,3.4,1.2,1)
        ramp.color_ramp.elements[1].position = .063
        ramp.color_ramp.elements[1].color = (.014,.058,.088,1)
        nt.links.new(vor.outputs[0],ramp.inputs[0])
        nt.links.new(ramp.outputs[0],sky.inputs[0])
        mix = node('MixShader',140,0)
        rays = node('LightPath',-150,390)
        nt.links.new(rays.outputs[0],mix.inputs[0])
        nt.links.new(bg.outputs[0],mix.inputs[1])
        nt.links.new(sky.outputs[0],mix.inputs[2])
        nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs[0])
    else:
        palette(Paper='F5DCC6')
        bpy.ops.mesh.primitive_plane_add(size=200)
        bpy.context.object.data.materials.append(mats['Paper'])
    for name,vec,power,col in [('Apricot',(-7,-4,8),4.4,(1,.76,.53)),
                              ('Halo',(2,4,6),5,(1,.74,.44)),('Lilac',(6,-4,1),1.1,(.62,.71,1))]:
        light = bpy.data.lights.new(name,'SUN')
        light.energy,light.color,light.angle = power,col,.19
        obj = bpy.data.objects.new(name,light)
        sc.collection.objects.link(obj)
        obj.rotation_euler = (-V(vec)).to_track_quat('-Z','Y').to_euler()
    cam = bpy.data.cameras.new('Portrait')
    sc.camera = bpy.data.objects.new('Camera',cam)
    sc.collection.objects.link(sc.camera)

def view(name,target,offset,scale,w=900,h=900,up=None):
    cam = sc.camera
    cam.location = V(target)+V(offset)
    cam.rotation_euler = (-V(offset)).to_track_quat('-Z','Y').to_euler()
    if up is not None:
        from mathutils import Matrix
        z = V(offset).normalized()
        x = up.cross(z).normalized()
        cam.rotation_euler = Matrix([x,z.cross(x),z]).transposed().to_euler()
    cam.data.type = 'ORTHO' if scale else 'PERSP'
    cam.data.ortho_scale = scale or 1
    cam.data.lens = 54
    sc.render.resolution_x,sc.render.resolution_y = w,h
    sc.render.filepath = str(preview/(name+'.png'))
    if '--draft' in sys.argv:
        sc.render.resolution_percentage = 55
        sc.cycles.samples = 4
    bpy.ops.render.render(write_still=True)

def save(name):
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                s = area.spaces.active
                s.region_3d.view_perspective = 'CAMERA'
                s.shading.color_type = 'MATERIAL'
                s.shading.light = 'STUDIO'
                s.shading.show_cavity = True
                s.overlay.show_overlays = False
    sc.render.filepath = '//../../docs/little-prince/asset-previews/b612/'+name+'.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(source/(name+'.blend')),compress=True)

def export(obj,name):
    bpy.ops.object.select_all(action='DESELECT')
    for part in [obj,*obj.children_recursive]:
        part.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(models/(name+'.glb')),export_format='GLB',
        use_selection=True,export_texcoords=False,export_yup=True,export_apply=True,export_animations=False)

def portrait():
    hero = prince()
    hero.rotation_euler.z = pi
    export(hero,'little_prince_clay')
    hero.rotation_euler.z = 0
    studio()
    for name,offset,x in [('side',(6,0,.24),0),('back',(0,6,.24),.055),('front',(0,-6,.24),.055)]:
        view('prince-'+name,(x,0,.8),offset,1.92,800,1080)
    save('little_prince_v1')

if 'prince' in sys.argv:
    portrait()

def site(name,el,az,yaw=0,dz=0):
    o = group(name,planet_root)
    locate(o,el,az,yaw,dz)
    return o

def locate(o,el,az,yaw=0,dz=0):
    normal,pt = lib.on_sphere(el,az)
    o.location = pt+normal*dz
    o.rotation_euler = (Z.rotation_difference(normal) @ Quaternion(Z,radians(yaw))).to_euler()

def rod(name,p,c,a,b,r,r2=None,n=10):
    length = (V(b)-V(a)).length
    t = min(.015,length*.12,r*.32)
    u = r if r2 is None else r2
    obj = loft(name,p,c,[(0,r*.8),(t,r),(length-t,u),(length,u*.8)],n,a)
    obj.rotation_euler = Z.rotation_difference((V(b)-V(a)).normalized()).to_euler()
    return obj

def terrain():
    globe = lib.build_planet(mats['Sand'])
    globe.parent = planet_root
    # Keep the walking patch smooth enough for shoes and the bell jar.
    for v in globe.data.vertices:
        v.co = v.co.normalized()*(10+.58*(v.co.length-10)*min(1,v.co.xy.length*.65))
    def ochre(x,y,z):
        k = .92+.036*sin(2*x+z)*cos(y)+random.uniform(-.026,.026)
        return (k,k**1.5,k*k)
    tint(globe,ochre)
    for i,(az,el,r,h) in enumerate([(-139,50,2.05,2.13),(180,50,2.53,2.94),(139,49,1.9,1.88)]):
        p = site('B612_Volcano_'+'ABC'[i],el,az)
        rows = []
        for z,w in [(-.65,1.21),(-.28,1.14),(.08,1),(.33,.78),(.59,.59),
                    (.88,.45),(.98,.41),(1,.36),(.98,.31),(.91,.29),(.62,.25),(.54,.12)]:
            ring = []
            for a in angles(36):
                d = r*w*(1+(.035+.033*(1-z))*sin(8*a+z)+.039*sin(4*a+i)+.025*cos(11*a))
                ring.append((d*cos(a)+.115*z,d*sin(a),z*h+.048*cos(a*5)+.027*sin(8*a)))
            rows.append(ring)
        rock = surface('Caldera',p,'Ash',rows)
        rock.data.materials.append(mats['Pumice'])
        for f in rock.data.polygons:
            if f.index>=8*36:
                f.material_index = 1
        if i==1:
            continue
        egg('Lava',p,'Ember',(.1,0,h*.93),(r*.315,r*.315,.085),20,5)
        smoke = group('Smoke',p,(.1,0,h))
        for j in range(5):
            size = .13+.049*j
            egg('Puff',smoke,'Mist',(.045*j*j,-.01*j,.12+.22*j+.027*j*j),size,8,5)
    return globe

def blade(p,base,a,length,width,rise,kind='Sprig'):
    x,y,z = base
    path = [(x+t*length*cos(a),y+t*length*sin(a),z+rise*(1.95*t-1.08*t*t))
            for t in [0,.23,.49,.72,.9,1]]
    return sweep('Leaflet',p,kind,path,[width*k for k in (.15,.68,1,.88,.55,.07)],.43,6,Z)

def garden():
    pot = site('RosePot',55,0)
    loft('Saucer',pot,'Clay',[(-.045,.47),(.01,.55),(.11,.57),(.15,.55),(.15,.49),(.09,.46)],32)
    egg('Loam',pot,'Earth',(0,0,.09),(.467,.467,.103),24,6)
    rose = site('Rose',55,0,dz=.16)
    sweep('Stem',rose,'Sprig',[(0,0,0),(-.016,0,.255),(.028,0,.55),(.012,0,.77)],.031)
    for i,a in enumerate([.23,2.96,-1.1]):
        blade(rose,(0,0,.29+i*.075),a,.32 if i<2 else .18,.097,.184,'Sprig' if i else 'Bud')
    flower = group('Corolla',rose,(.01,0,.744))
    flower.rotation_euler.x = .56
    egg('Heart',flower,'Wine',(0,0,.137),(.09,.09,.125))
    for j in range(8):
        k = j/7
        for i in range(5):
            a = 2*pi*i/5+j*.46+.065*sin(i+j)
            rows = []
            for t in [0,.34,.68,.89,1]:
                row = []
                for b in angles(14):
                    u = cos(b)
                    w = ( .017+.187*k)*(.35+.65*sin(1.64*t))
                    d = (.022+.146*k)*(1+(.18+.58*k)*t**3)-.46*w*u*u-.017*sin(b)+.032*u
                    z = -.07*k+t*(.272-.046*k+.017*sin(3*a))-.104*u*u*t+.033*u*t
                    row.append((d*cos(a)-w*u*sin(a),d*sin(a)+w*u*cos(a),z))
                rows.append(row)
            surface('Petal',flower,['Wine','Ruby','Scarlet','Ruby'][j//2],rows)
    dome = site('RoseDome',55,0,dz=.14)
    shell = loft('Bell_jar',dome,'Crystal',[(0,.47),(.022,.49),(.05,.471),(.852,.47)]+
                 [(.852+.47*sin(a),.47*cos(a)) for a in [i*.168 for i in range(1,10)]],32)
    shell.visible_shadow = False
    egg('Finial',dome,'Crystal',(0,0,1.413),.102,14,9).visible_shadow=False
    return pot

def props():
    chair = site('Chair',58,-47,27)
    for s in [-1,1]:
        x = .478*s
        rod('Rail',chair,'Wood',(x,-.52,-.08),(x,.62,1.21),.047)
        rod('Brace',chair,'Wood',(x,.52,-.08),(x,-.47,.46),.05)
        egg('Pin',chair,'Brass',(1.07*x,-.17,.29),.046,8,4)
    for y,z in [(-.47,.45),(.62,1.2)]:
        rod('Spreader',chair,'Wood',(-.54,y,z),(.54,y,z),.05)
    for i in range(7):
        sweep('Canvas',chair,'Peony' if i%2==0 else 'Cream',
              [((i-3)*.124,y,z) for y,z in [(-.47,.46),(-.21,.354),(.054,.336),(.2,.43),(.39,.799),(.62,1.21)]],
              .064,.28,8,(0,1,-1))
    for s in [-1,1]:
        p = site('Windbreak_'+('L' if s<0 else 'R'),21,35*s,-s*19)
        for x in [-.98,.98]:
            rod('Post',p,'Wood',(x,0,-.12),(x,0,1.12),.064)
            egg('Cap',p,'Clay',(x,0,1.13),.093,8,5)
            for z in [.16,.96]:
                rod('Binding',p,'Brass',(x,0,z-.034),(x,0,z+.034),.08,n=8)
        for i in range(3):
            sweep('Screen',p,'Peony' if i==1 else 'Cream',
                  [(x,.19*(1-x*x),.282+i*.275-.086*(1-x*x)) for x in [-.98,-.7,-.33,0,.33,.7,.98]],.14,.1,6)
    can = site('WateringCan',55,11,14)
    loft('Jug',can,'Slate',[(-.02,.158),(.01,.193),(.054,.19),(.343,.156),(.373,.176),
                (.398,.17),(.4,.136),(.359,.132),(.094,.146)],18)
    rod('Spout',can,'Slate',(.104,0,.087),(.45,0,.389),.083,.039)
    rod('Sprinkler',can,'Slate',(.44,0,.38),(.53,0,.46),.04,.116,14)
    for a in angles(7):
        egg('Hole',can,'Pumice',(.534+.046*cos(a),.067*sin(a),.467-.05*cos(a)),.012,6,3)
    for name,x,z,r in [('Grip',0,.36,.147),('Loop',-.158,.221,.111)]:
        sweep(name,can,'Slate',[(x+r*cos(a),0,z+r*sin(a)) if not x else
              (x-r*sin(a),0,z+r*cos(a)) for a in [pi*i/12 for i in range(13)]],.026,n=7)
    scope = site('Telescope',43,53,-16)
    for a in angles(3):
        rod('Tripod',scope,'Wood',(.58*sin(a),.58*cos(a),-.055),(0,0,1.12),.043,.068)
    rod('Hub',scope,'Brass',(0,0,1),(0,0,1.29),.146)
    tube = group('Optics',scope,(0,0,1.34))
    tube.rotation_euler.y = -.36
    for x,x2,r,u,c in [(-.77,-.41,.069,.073,'Wood'),(-.54,.64,.121,.208,'Wood'),(-.74,-.671,.089,.089,'Brass'),
                        (-.56,-.466,.141,.141,'Brass'),(.51,.675,.231,.23,'Brass'),(.67,.689,.185,.18,'Lens')]:
        rod('Barrel',tube,c,(x,0,0),(x2,0,0),r,u,14)
    roots = site('Roots_Telescope',43,53,-16)
    for j,a in enumerate(angles(3)):
        strand('Tendril',roots,'Earth',[(0,0,.62),(.7*sin(a),.7*cos(a),.16),
            (.44*sin(a+1),.44*cos(a+1),.06),(sin(a+1),cos(a+1),-.075)],.084,axis=Z)
    sapling = site('BaobabSprout',22,11)
    loft('Bulb',sapling,'Clay',[(-.055,.26),(.041,.323),(.26,.297),(.42,.17),(.69,.097),(.738,.121)],14)
    for i,a in enumerate(angles(5)):
        blade(sapling,(0,0,.663),a,.54,.163,.34+.125*cos(i*4),'Bud' if i%2 else 'Sprig')
    spring = site('Spring',6,-74)
    egg('Water',spring,'Pool',O,(.795,.685,.074),22,6)
    for i,a in enumerate(angles(10)):
        egg('Pebble',spring,'Stone' if i%2 else 'Clay',(.801*sin(a),.69*cos(a),.039),(.289,.223,.17+.1*sin(a)),8,5)
    for i,(el,az) in enumerate([(47,-11),(37,-28),(11,-4),(28,48),(47,-76),(15,17),(-19,-38),(-41,98),(26,142),(-33,209),(0,152),(-67,-27)]):
        p = site('Rock_%02d'%(i+1),el,az)
        egg('Stone',p,'Stone',O,(.21,.18,.148),8,4)
        egg('Chip',p,'Clay',(.239,0,0),(.097,.091,.084),6,4)
    for i,(el,az) in enumerate([(48,-13),(46,12),(15,-21),(42,28),(71,-22),(36,-62),(33,2),(61,69),(-21,18),(-15,158),(13,-126),(-51,76)]):
        p = site('Grass_%02d'%(i+1),el,az)
        for a in angles(3):
            blade(p,(0,0,-.053),a+i,.154,.054,.312+.096*sin(a+i),'Bud')

def world():
    global planet_root
    palette(Sand='E3A855',Ash='8C7A6B',Pumice='58483F',Ember='FF7623',Mist='C2AFA0',
            Clay='C98A63',Stone='B28B68',Earth='855039',Sprig='6E8F4A',Bud='9DAF48',
            Wine='A40F27',Ruby='C8232C',Scarlet='EF3934',Crystal='FFFFFF',
            Wood='A9764F',Cream='F0DCC8',Peony='E78870',Slate='7393A0',Pool='46BAC6',
            Lens='244862',Brass='EAA65E')
    planet_root = group('B612')
    globe = terrain()
    pot = garden()
    props()
    assert max(globe.dimensions)-min(globe.dimensions)<.2
    export(planet_root,'b612_scene')
    hero = prince()
    locate(hero,55,-10,36,-.007)
    scarf = bpy.data.objects['Scarf']
    scarf.location.x = -.053
    scarf.rotation_euler.z = 2.48
    studio(True)
    bpy.data.objects['Lilac'].data.energy = 1.55
    light = bpy.data.lights.new('Bounce','AREA')
    light.energy,light.size,light.color = 180,4,(1,.79,.59)
    fill = bpy.data.objects.new('Bounce',light)
    sc.collection.objects.link(fill)
    fill.location = pot.location+V((-1,-3,.42))
    fill.rotation_euler = (pot.location-fill.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.view_layer.update()
    up = pot.location.normalized()
    forward = up.cross(V((1,0,0)))
    target = pot.location + up*.79 - V((.19,0,0))
    view('garden',target,-forward*6.55+up*.95,0,1440,900,up)
    view('game',target,-forward*9.4+up*4.2+V((2.8,0,0)),0,1440,900,up)
    for name,vec in [('front',(0,-40,0)),('side',(40,0,0)),('back',(0,40,0))]:
        view(name,(0,0,1.4),vec,28)
    # Looking down into all three craters from behind the summit.
    view('summit',(0,5,7.6),(3,17,24),0,1360,960)
    view('orbit',(0,0,1.25),(2,-33,25),0,1280,1280)
    save('b612_master_v1')

if 'world' in sys.argv:
    world()

def check_exports():
    """Reimport both deliverables, measure their actual Y-up bounds and sync just these entries."""
    manifest_path = models/'manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf8'))
    for name in ['b612_scene','little_prince_clay']:
        path = models/(name+'.glb')
        data = path.read_bytes()
        length = struct.unpack_from('<I',data,12)[0]
        gltf = json.loads(data[20:20+length])
        primitives = [p for m in gltf['meshes'] for p in m['primitives']]
        def count(idx):
            return gltf['accessors'][idx]['count']
        tris = sum(count(p['indices'])//3 for p in primitives)
        assert any('COLOR_0' in p['attributes'] for p in primitives)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path))
        bpy.context.view_layer.update()
        objects = bpy.context.scene.objects
        pts = [o.matrix_world @ v.co for o in objects if o.type=='MESH' for v in o.data.vertices]
        axes = list(zip(*[(p.x,p.z,-p.y) for p in pts]))
        bounds = {f.__name__:[round(f(a),5) for a in axes] for f in (min,max)}
        planet = name=='b612_scene'
        if planet:
            for part in ['B612_Planet','Rose','RoseDome','Chair','Telescope','Roots_Telescope',
                         'WateringCan','Windbreak_L','Windbreak_R','Spring','BaobabSprout']:
                assert part in objects, part
            import bmesh
            mesh = bmesh.new()
            mesh.from_mesh(objects['B612_Planet'].data)
            assert all(e.is_manifold for e in mesh.edges)
            mesh.free()
            dims = objects['B612_Planet'].dimensions
            assert tris<40000 and max(dims)-min(dims)<.2
            print('Sphere',tuple(dims))
        else:
            assert abs(min(axes[1]))<.001 and abs(max(axes[1])-1.6)<.01
            assert objects['Nose'].matrix_world.translation.y>0
        record = dict(file=path.name,name=name,triangles=tris,
            vertices=sum(count(p['attributes']['POSITION']) for p in primitives),
            bytes=len(data),materials=[m['name'] for m in gltf['materials']],bounds=bounds,
            recommendedCollision='sphere: r=10' if planet else 'capsule: r=0.22 h=1.10',
            pivot='星球几何中心' if planet else '脚底中心',generator='tools/blender/scripts/04_clay_studio.py')
        print('Verified',name,tris,len(gltf['nodes']),len(gltf['materials']),bounds)
        manifest['models'] = [m for m in manifest['models'] if m['file']!=path.name]+[record]
    manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')

if 'check' in sys.argv:
    check_exports()
