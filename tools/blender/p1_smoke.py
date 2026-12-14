# P1 最小闭环：在 Blender 内建一个黏土质感球体并导出 GLB
# 通过 tools/blender/bridge.js exec-file 调用；不删除已有对象，仅新增。
import bpy
import bmesh
import os

OUT_DIR = r"d:\GitHubprogram\bk\tools\blender\out"
OUT_FILE = os.path.join(OUT_DIR, "p1_smoke.glb")

# 1) 独立集合，避免污染用户场景
collection = bpy.data.collections.get("BR_Test") or bpy.data.collections.new("BR_Test")
if collection.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(collection)

# 2) 建球
mesh = bpy.data.meshes.new("BR_SmokeSphereMesh")
obj = bpy.data.objects.new("BR_SmokeSphere", mesh)
collection.objects.link(obj)

bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.5)
bm.to_mesh(mesh)
bm.free()

# 3) 黏土材质（高粗糙、非金属）
# 注意：中文界面下节点名被本地化，必须按节点类型查找；输入口按索引赋值避免语言差异
mat = bpy.data.materials.new("clay_smoke_green")
mat.use_nodes = True
bsdf = next((node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED'), None)
if bsdf is None:
    raise RuntimeError("未找到 Principled BSDF 节点")
bsdf.inputs[0].default_value = (0.235, 0.443, 0.157, 1.0)  # Base Color
bsdf.inputs[1].default_value = 0.0                          # Metallic
bsdf.inputs[2].default_value = 0.9                          # Roughness
obj.data.materials.append(mat)

# 4) 只选中测试球后导出，避免把用户场景一并导出
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active = obj

os.makedirs(OUT_DIR, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_FILE,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
)

triangles = sum(len(poly.vertices) - 2 for poly in obj.data.polygons)
print("P1_RESULT", {
    "scene_objects": len(bpy.data.objects),
    "test_vertices": len(obj.data.vertices),
    "test_triangles": triangles,
    "exported": OUT_FILE,
    "exists": os.path.exists(OUT_FILE),
    "bytes": os.path.getsize(OUT_FILE) if os.path.exists(OUT_FILE) else 0,
})
