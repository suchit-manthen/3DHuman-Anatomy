"""
Blender 4.x helper: convert Curve/Text-free bevel vascular & nerve paths to clean meshes
and apply modifiers before glTF export (glTF 2.0 does not support live Blender Curves).
"""
import bpy


def bake_curves_and_modifiers(collection, curve_resolution_u=8, bevel_resolution=3):
    bpy.ops.object.select_all(action="DESELECT")
    converted = 0
    for obj in list(collection.all_objects):
        if obj.type == "CURVE":
            obj.data.resolution_u = min(obj.data.resolution_u, curve_resolution_u)
            obj.data.bevel_resolution = min(obj.data.bevel_resolution, bevel_resolution)
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.convert(target="MESH")
            obj.select_set(False)
            converted += 1
        elif obj.type == "MESH" and obj.modifiers:
            bpy.context.view_layer.objects.active = obj
            for mod in list(obj.modifiers):
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                except RuntimeError as exc:
                    print(f"[WARN] Could not apply modifier {mod.name} on {obj.name}: {exc}")
    return converted
