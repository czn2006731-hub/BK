# 清理 P1 冒烟测试在用户场景中留下的对象与材质
import bpy

removed = []
for obj in list(bpy.data.objects):
    if obj.name.startswith("BR_"):
        removed.append(obj.name)
        bpy.data.objects.remove(obj, do_unlink=True)

collection = bpy.data.collections.get("BR_Test")
if collection:
    for scene in bpy.data.scenes:
        if collection.name in scene.collection.children:
            scene.collection.children.unlink(collection)
    bpy.data.collections.remove(collection)

for material in list(bpy.data.materials):
    if material.name.startswith("clay_smoke_green"):
        bpy.data.materials.remove(material)

print("CLEANUP_RESULT", {
    "removed_objects": removed,
    "remaining_objects": [o.name for o in bpy.data.objects],
    "remaining_materials": [m.name for m in bpy.data.materials],
})
