"""
Headless Blender 4.x exporter for Z-Anatomy / hybrid HuBMAP + BoneHub + DU VHF scenes.

Usage:
  blender --background scene.blend --python pipeline/blender/export_systems.py -- \
    --sex male --tier desktop --out pipeline/out/male
"""
import argparse
import json
import os
import re
import sys

import bpy
from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from bake_curves import bake_curves_and_modifiers


def slugify_key(name: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9._-]+", "_", name.strip()).strip("_").lower()
    return clean.replace(".", "_")


def should_skip(obj) -> bool:
    if obj.type not in {"MESH", "CURVE"}:
        return True
    if obj.name.endswith((".j", ".g", "_label")):
        return True
    return False


def main():
    argv = sys.argv
    argv = argv[argv.index("--") + 1 :] if "--" in argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--sex", choices=["male", "female"], required=True)
    parser.add_argument("--tier", choices=["desktop", "mobile"], default="desktop")
    parser.add_argument("--out", required=True)
    args = parser.parse_args(argv)

    os.makedirs(args.out, exist_ok=True)
    profiles_path = os.path.join(os.path.dirname(__file__), "decimate_profiles.json")
    with open(profiles_path, "r", encoding="utf-8") as fh:
        profiles = json.load(fh)

    tier_ratios = profiles[args.tier]
    min_tris = profiles.get("preserve_min_triangles", 48)
    manifest_nodes = {}
    exported_bundles = []

    for col in bpy.data.collections:
        sys_key = col.name.lower().split("_")[0]
        if sys_key not in tier_ratios:
            continue

        baked = bake_curves_and_modifiers(col)
        bpy.ops.object.select_all(action="DESELECT")
        ratio = tier_ratios[sys_key]
        mesh_count = 0

        for obj in list(col.all_objects):
            if should_skip(obj) or obj.type != "MESH":
                continue
            world_mat = obj.matrix_world.copy()
            # Flatten hierarchy so hiding a parent bone never hides nested nerves/organs
            obj.parent = None
            obj.matrix_world = world_mat

            orig_name = obj.name
            struct_key = slugify_key(orig_name)
            obj["structure_key"] = struct_key
            obj["za_name"] = orig_name

            tri_count = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
            if tri_count > min_tris and ratio < 0.99:
                mod = obj.modifiers.new(name="WebDecimate", type="DECIMATE")
                mod.ratio = max(ratio, min_tris / max(tri_count, 1))
                bpy.context.view_layer.objects.active = obj
                bpy.ops.object.modifier_apply(modifier=mod.name)

            obj.select_set(True)
            mesh_count += 1
            bbox = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
            xs, ys, zs = [v.x for v in bbox], [v.y for v in bbox], [v.z for v in bbox]
            manifest_nodes[struct_key] = {
                "original_name": orig_name,
                "bundle_key": sys_key,
                "bbox_min": [round(min(xs), 4), round(min(zs), 4), round(-max(ys), 4)],
                "bbox_max": [round(max(xs), 4), round(max(zs), 4), round(-min(ys), 4)],
            }

        if mesh_count == 0:
            continue

        out_path = os.path.join(args.out, f"{sys_key}-{args.tier}.glb")
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            use_selection=True,
            export_format="GLB",
            export_yup=True,
            export_extras=True,
            export_apply=True,
            export_materials="EXPORT",
        )
        exported_bundles.append({
            "bundle_key": sys_key,
            "tier": args.tier,
            "file": os.path.basename(out_path),
            "meshes": mesh_count,
            "curves_baked": baked,
        })

    with open(os.path.join(args.out, f"export_log_{args.sex}_{args.tier}.json"), "w", encoding="utf-8") as fh:
        json.dump({"sex": args.sex, "tier": args.tier, "bundles": exported_bundles, "nodes": manifest_nodes}, fh, indent=2)
    print(f"[OK] Exported {len(exported_bundles)} bundles to {args.out}")


if __name__ == "__main__":
    main()
