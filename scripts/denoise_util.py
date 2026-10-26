"""
Khử nhiễu ảnh bake (lightmap) bằng OpenImageDenoise qua Compositor của Blender.
Dùng trong 07_bake.py; chạy thử riêng:
  blender -b -P scripts/denoise_util.py -- <vào.exr> <ra.exr>
"""
import os
import sys

import bpy


def denoise_exr(src_path, dst_path):
    """Đọc EXR -> Denoise (HDR) -> ghi EXR linear. Trả về dst_path."""
    img = bpy.data.images.load(src_path, check_existing=False)
    w, h = img.size
    sc = bpy.data.scenes.new("__DENOISE")
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.use_compositing = True
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "16"
    sc.render.filepath = dst_path
    sc.view_settings.view_transform = "Standard"
    tree = bpy.data.node_groups.new("__DENOISE_TREE", "CompositorNodeTree")
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    n_img = tree.nodes.new("CompositorNodeImage")
    n_img.image = img
    dn = tree.nodes.new("CompositorNodeDenoise")
    for s in dn.inputs:
        if s.name == "HDR":
            s.default_value = True
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(n_img.outputs["Image"], dn.inputs["Image"])
    tree.links.new(dn.outputs[0], out.inputs[0])
    sc.compositing_node_group = tree
    # cần 1 camera để render chạy (cảnh trống, render rất nhanh)
    cam = bpy.data.objects.new("__DN_CAM", bpy.data.cameras.new("__DN_CAM"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    bpy.ops.render.render(scene=sc.name, write_still=True)
    bpy.data.objects.remove(cam)
    bpy.data.scenes.remove(sc)
    bpy.data.node_groups.remove(tree)
    bpy.data.images.remove(img)
    return dst_path


if __name__ == "__main__" and "--" in sys.argv:
    a = sys.argv[sys.argv.index("--") + 1:]
    denoise_exr(os.path.abspath(a[0]), os.path.abspath(a[1]))
    print("[denoise] wrote", a[1])
