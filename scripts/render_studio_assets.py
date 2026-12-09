"""
Headless Blender 5.2 asset renderer for novark-website ($0 API spend):
1. assets/3d/novark-mark-poster.png (1200x1200 transparent RGBA)
2. assets/img/about/studio.png + studio-depth.png (1080x1350 + pixel-aligned Mist depth)
3. assets/img/services/srv-{websites,chatbots,stores}-l{0..3}.png (1200x900 4-layer parallax)
"""
import math
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
OUT_3D = ROOT / "assets" / "3d"
OUT_ABOUT = ROOT / "assets" / "img" / "about"
OUT_SRV = ROOT / "assets" / "img" / "services"
for d in (OUT_3D, OUT_ABOUT, OUT_SRV):
    d.mkdir(parents=True, exist_ok=True)


def reset_scene(res_x: int, res_y: int, samples: int = 24, transparent: bool = False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.volume_bounces = 0

    prefs = bpy.context.preferences.addons["cycles"].preferences
    device_set = False
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == backend]
            if gpus:
                for d in prefs.devices:
                    d.use = (d.type == backend)
                scene.cycles.device = "GPU"
                device_set = True
                break
        except Exception:
            pass
    if not device_set:
        scene.cycles.device = "CPU"

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = transparent
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
    scene.view_settings.exposure = 0.20

    world = bpy.data.worlds.new("DaylightWorld")
    scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.92, 0.91, 0.88, 1.0)
    bg.inputs["Strength"].default_value = 0.55
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    return scene


def make_mat(name, base_color, roughness=0.5, metallic=0.0, transmission=0.0, ior=1.45, noise_scale=0.0, noise_amt=0.06, emission=0.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    bsdf.inputs["IOR"].default_value = ior
    if emission > 0.0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission

    if noise_scale > 0.0:
        texcoord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = noise_scale
        noise.inputs["Detail"].default_value = 6.0
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["Factor"].default_value = noise_amt
        c1 = tuple(max(0.0, c * 0.88) for c in base_color) + (1.0,)
        c2 = tuple(min(1.0, c * 1.08) for c in base_color) + (1.0,)
        mix.inputs[6].default_value = c1
        mix.inputs[7].default_value = c2
        nt.links.new(texcoord.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], mix.inputs["Factor"])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    return mat


def make_screen_mat(name, image_path: Path, emission=0.32):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.28
    if image_path.exists():
        img = bpy.data.images.load(str(image_path))
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if "Emission Color" in bsdf.inputs:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emission
    else:
        bsdf.inputs["Base Color"].default_value = (0.94, 0.93, 0.90, 1.0)
    return mat


def add_area_light(name, loc, target, energy, size_x, size_y, color=(1.0, 0.97, 0.92)):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.shape = "RECTANGLE"
    ld.size = size_x
    ld.size_y = size_y
    ld.energy = energy
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(lo)
    lo.location = loc
    direction = Vector(target) - Vector(loc)
    lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lo


def add_camera(loc, target, lens=50.0, dof_dist=None, fstop=4.0):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    if dof_dist:
        cd.dof.use_dof = True
        cd.dof.focus_distance = dof_dist
        cd.dof.aperture_fstop = fstop
    co = bpy.data.objects.new("Cam", cd)
    bpy.context.collection.objects.link(co)
    co.location = loc
    direction = Vector(target) - Vector(loc)
    co.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = co
    return co


def make_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.004, mat=None):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    obj.location = loc
    obj.rotation_euler = tuple(math.radians(a) for a in rot)
    if mat:
        obj.data.materials.append(mat)
    return obj


def make_uv_plane(name, width, height, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    hw, hh = width * 0.5, height * 0.5
    verts = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for i, loop in enumerate(mesh.loops):
        uv_layer.data[i].uv = uvs[i % 4]
    mesh.update()
    obj.location = loc
    obj.rotation_euler = tuple(math.radians(a) for a in rot)
    if mat:
        obj.data.materials.append(mat)
    return obj


def make_cylinder(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=48, mat=None):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=depth)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = tuple(math.radians(a) for a in rot)
    if mat:
        obj.data.materials.append(mat)
    return obj


def build_novark_peak_3d(scale=0.012, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Exact SOLID extruded novark peak + dot geometry from NovarkLogoScene.tsx."""
    mat_peak = make_mat("Novark_Obsidian", (0.06, 0.06, 0.06), roughness=0.25, metallic=0.88, noise_scale=30.0, noise_amt=0.05)
    mat_dot = make_mat("Novark_Vermilion", (0.85, 0.26, 0.15), roughness=0.20, metallic=0.28)

    def make_poly(name, pts, depth=14.0):
        curve = bpy.data.curves.new(name, type="CURVE")
        curve.dimensions = "2D"
        curve.fill_mode = "BOTH"
        curve.extrude = depth * scale * 0.5
        curve.bevel_depth = 1.0 * scale
        curve.bevel_resolution = 4
        sp = curve.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, (px, py) in enumerate(pts):
            sp.points[i].co = ((px - 443.0) * scale, (130.0 - py) * scale, 0.0, 1.0)
        sp.use_cyclic_u = True
        obj = bpy.data.objects.new(name, curve)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(mat_peak)
        return obj

    left = make_poly("Peak_Left", [(397, 176), (412, 176), (443.4, 114), (443.4, 84)])
    right = make_poly("Peak_Right", [(442.8, 84), (442.8, 114), (474, 176), (489, 176)])
    dot = make_cylinder("Peak_Dot", 9.5 * scale, 16.0 * scale, loc=(0.0, 0.0, (130.0 - 158.0) * scale), rot=(90, 0, 0), mat=mat_dot)

    parent = bpy.data.objects.new("NovarkMarkRoot", None)
    bpy.context.collection.objects.link(parent)
    for o in (left, right):
        o.rotation_euler = (math.radians(90), 0, 0)
        o.parent = parent
    dot.parent = parent
    parent.location = loc
    parent.rotation_euler = tuple(math.radians(a) for a in rot)
    return parent


def render_poster():
    print("[Blender] Rendering solid hero 3D mark poster...")
    scene = reset_scene(1200, 1200, samples=32, transparent=True)
    build_novark_peak_3d(scale=0.015, rot=(8, -20, 4))
    add_area_light("Key", (2.6, -2.8, 2.5), (0, 0, 0), 260, 2.5, 2.5, (1.0, 0.96, 0.90))
    add_area_light("Rim", (-2.2, 1.6, 1.8), (0, 0, 0), 160, 2.0, 2.0, (0.88, 0.93, 1.0))
    add_camera((0.0, -3.2, 0.25), (0, 0, 0.04), lens=55.0)
    scene.render.filepath = str(OUT_3D / "novark-mark-poster.png")
    bpy.ops.render.render(write_still=True)


def build_studio_base(desk_color, wall_color, slat_shadows=True):
    mat_desk = make_mat("DeskMat", desk_color, roughness=0.66, noise_scale=18.0, noise_amt=0.08)
    mat_wall = make_mat("WallMat", wall_color, roughness=0.86, noise_scale=24.0, noise_amt=0.06)
    desk = make_box("L0_Desk", (6.0, 3.6, 0.12), loc=(0.0, 0.2, -0.06), bevel=0.005, mat=mat_desk)
    wall = make_box("L0_Wall", (6.0, 0.14, 3.4), loc=(0.0, 1.45, 1.5), bevel=0.0, mat=mat_wall)
    slats = []
    if slat_shadows:
        mat_gobo = make_mat("Gobo", (0.1, 0.1, 0.1))
        for i in range(6):
            slat = make_box(f"L0_Slat_{i}", (0.04, 2.4, 0.08), loc=(-2.3, -0.2 + i * 0.26, 1.05 + i * 0.11), rot=(0, 18, 0), bevel=0.0, mat=mat_gobo)
            slat.visible_camera = False
            slats.append(slat)
    return desk, wall, slats


def render_4_layers(scene, slug: str, desk_col, wall_col, build_l1, build_l2, build_l3):
    print(f"[Blender] Rendering 4-layer stack: {slug}...")
    desk, wall, slats = build_studio_base(desk_col, wall_col)
    l1 = build_l1()
    l2 = build_l2()
    l3 = build_l3()

    add_area_light("SunKey", (-3.6, -1.6, 2.2), (0.2, 0.3, 0.1), 540, 1.3, 1.7, (1.0, 0.96, 0.89))
    add_area_light("FillWindow", (2.6, -2.4, 1.6), (0.0, 0.2, 0.1), 95, 2.5, 2.0, (0.90, 0.93, 0.98))
    add_camera((0.0, -1.55, 0.44), (0.0, 0.22, 0.14), lens=44.0, dof_dist=1.82, fstop=5.6)

    def set_group_vis(objs, vis):
        for o in objs:
            o.hide_render = not vis

    # Layer 0: opaque backdrop with all foreground objects hidden
    scene.render.film_transparent = False
    desk.hide_render = False
    desk.is_shadow_catcher = False
    wall.hide_render = False
    set_group_vis(slats, True)
    set_group_vis(l1, False)
    set_group_vis(l2, False)
    set_group_vis(l3, False)
    scene.render.filepath = str(OUT_SRV / f"{slug}-l0.png")
    bpy.ops.render.render(write_still=True)

    # Layers 1..3: PURE transparent RGBA cutouts (hide desk & wall so background alpha = 0!)
    scene.render.film_transparent = True
    desk.hide_render = True
    wall.hide_render = True
    set_group_vis(slats, False)

    for idx in (1, 2, 3):
        set_group_vis(l1, idx == 1)
        set_group_vis(l2, idx == 2)
        set_group_vis(l3, idx == 3)
        scene.render.filepath = str(OUT_SRV / f"{slug}-l{idx}.png")
        bpy.ops.render.render(write_still=True)


def build_websites_layers():
    scene = reset_scene(1200, 900, samples=22, transparent=False)
    mat_alu = make_mat("Alu", (0.76, 0.77, 0.78), roughness=0.25, metallic=0.92, noise_scale=40, noise_amt=0.03)
    mat_screen = make_screen_mat("WebScreen", ROOT / "assets" / "img" / "work" / "robertjunior-desktop-s.webp", emission=0.35)
    mat_paper = make_mat("CottonPaper", (0.95, 0.93, 0.88), roughness=0.88, noise_scale=35, noise_amt=0.05)
    mat_cover = make_mat("BookCover", (0.12, 0.12, 0.11), roughness=0.70)
    mat_cup = make_mat("Stoneware", (0.82, 0.79, 0.73), roughness=0.78, noise_scale=25, noise_amt=0.08)
    mat_coffee = make_mat("Coffee", (0.12, 0.07, 0.04), roughness=0.08)
    mat_leaf = make_mat("Olive", (0.26, 0.34, 0.22), roughness=0.58)
    mat_ink = make_mat("InkSketch", (0.20, 0.20, 0.19), roughness=0.8)

    def l1():
        base = make_box("Laptop_Base", (0.58, 0.40, 0.014), loc=(-0.10, 0.24, 0.008), rot=(0, 0, -14), bevel=0.003, mat=mat_alu)
        lid = make_box("Laptop_Lid", (0.58, 0.012, 0.38), loc=(-0.05, 0.43, 0.19), rot=(-16, 0, -14), bevel=0.003, mat=mat_alu)
        scr = make_uv_plane("Laptop_Screen", 0.54, 0.34, loc=(-0.052, 0.422, 0.192), rot=(-16, 0, -14), mat=mat_screen)
        return [base, lid, scr]

    def l2():
        book_c = make_box("Notebook_Cover", (0.34, 0.26, 0.016), loc=(0.30, 0.04, 0.008), rot=(0, 0, 11), bevel=0.002, mat=mat_cover)
        book_p = make_box("Notebook_Pages", (0.32, 0.24, 0.014), loc=(0.30, 0.04, 0.013), rot=(0, 0, 11), bevel=0.001, mat=mat_paper)
        wire1 = make_box("Wire_1", (0.12, 0.08, 0.002), loc=(0.24, 0.06, 0.021), rot=(0, 0, 11), bevel=0.0, mat=mat_ink)
        ruler = make_box("Steel_Ruler", (0.40, 0.045, 0.004), loc=(0.14, -0.14, 0.002), rot=(0, 0, -6), bevel=0.001, mat=mat_alu)
        return [book_c, book_p, wire1, ruler]

    def l3():
        cup = make_cylinder("FG_Cup", 0.065, 0.095, loc=(0.48, -0.45, 0.048), mat=mat_cup)
        liq = make_cylinder("FG_Coffee", 0.056, 0.01, loc=(0.48, -0.45, 0.092), mat=mat_coffee)
        stem = make_box("FG_Stem", (0.24, 0.008, 0.008), loc=(0.56, -0.52, 0.14), rot=(14, -18, 32), bevel=0.002, mat=mat_leaf)
        return [cup, liq, stem]

    render_4_layers(scene, "srv-websites", (0.83, 0.81, 0.77), (0.89, 0.88, 0.85), l1, l2, l3)


def build_chatbots_layers():
    scene = reset_scene(1200, 900, samples=22, transparent=False)
    mat_oak = (0.70, 0.58, 0.44)
    mat_wall = (0.84, 0.83, 0.80)
    mat_stone = make_mat("Travertine", (0.82, 0.79, 0.73), roughness=0.76, noise_scale=22, noise_amt=0.08)
    mat_phone = make_mat("SlatePhone", (0.10, 0.10, 0.11), roughness=0.34, metallic=0.6)
    mat_scr = make_screen_mat("PhoneScreen", ROOT / "assets" / "img" / "work" / "chatbot-mobile-s.webp", emission=0.35)
    mat_brass = make_mat("BrushedBrass", (0.78, 0.64, 0.34), roughness=0.28, metallic=0.92)
    mat_kraft = make_mat("KraftCard", (0.76, 0.68, 0.56), roughness=0.88)
    mat_glass = make_mat("ClearGlass", (0.93, 0.96, 0.95), roughness=0.06, transmission=0.90, ior=1.5)

    def l1():
        stand = make_box("Dock", (0.18, 0.14, 0.055), loc=(-0.10, 0.26, 0.028), rot=(0, 0, 12), bevel=0.004, mat=mat_stone)
        phone = make_box("Phone", (0.15, 0.016, 0.30), loc=(-0.10, 0.26, 0.19), rot=(-14, 0, 12), bevel=0.005, mat=mat_phone)
        scr = make_uv_plane("PhoneScr", 0.135, 0.28, loc=(-0.10, 0.250, 0.192), rot=(-14, 0, 12), mat=mat_scr)
        return [stand, phone, scr]

    def l2():
        bell_b = make_cylinder("BellBase", 0.068, 0.02, loc=(0.24, 0.06, 0.01), mat=mat_phone)
        bell_t = make_cylinder("BellDome", 0.058, 0.055, loc=(0.24, 0.06, 0.042), mat=mat_brass)
        card = make_box("ReceiptCard", (0.18, 0.24, 0.008), loc=(0.34, -0.10, 0.004), rot=(0, 0, -18), bevel=0.001, mat=mat_kraft)
        pen = make_cylinder("Pen", 0.007, 0.22, loc=(0.24, -0.12, 0.012), rot=(90, 0, 26), mat=mat_phone)
        return [bell_b, bell_t, card, pen]

    def l3():
        carafe = make_cylinder("FG_Carafe", 0.075, 0.28, loc=(-0.44, -0.46, 0.14), mat=mat_glass)
        return [carafe]

    render_4_layers(scene, "srv-chatbots", mat_oak, mat_wall, l1, l2, l3)


def build_stores_layers():
    scene = reset_scene(1200, 900, samples=22, transparent=False)
    mat_trav = (0.85, 0.83, 0.78)
    mat_wall = (0.88, 0.87, 0.84)
    mat_linen = make_mat("LinenBox", (0.80, 0.75, 0.67), roughness=0.88, noise_scale=32, noise_amt=0.07)
    mat_tissue = make_mat("DarkTissue", (0.10, 0.10, 0.10), roughness=0.82)
    mat_tag = make_mat("HangTag", (0.96, 0.95, 0.92), roughness=0.75)
    mat_term = make_mat("Terminal", (0.93, 0.92, 0.89), roughness=0.34)
    mat_term_scr = make_screen_mat("TermScr", ROOT / "assets" / "img" / "work" / "store-mobile-s.webp", emission=0.30)
    mat_ceram = make_mat("Vessel", (0.72, 0.69, 0.64), roughness=0.78, noise_scale=26, noise_amt=0.08)
    mat_ribbon = make_mat("Ribbon", (0.85, 0.26, 0.15), roughness=0.7)

    def l1():
        box = make_box("Parcel_Box", (0.38, 0.30, 0.14), loc=(-0.12, 0.24, 0.07), rot=(0, 0, -16), bevel=0.004, mat=mat_linen)
        lid = make_box("Parcel_Lid", (0.38, 0.014, 0.26), loc=(-0.17, 0.39, 0.23), rot=(-28, 0, -16), bevel=0.003, mat=mat_linen)
        tissue = make_box("Tissue", (0.34, 0.26, 0.04), loc=(-0.12, 0.24, 0.135), rot=(0, 0, -16), bevel=0.006, mat=mat_tissue)
        tag = make_box("HangTag", (0.09, 0.14, 0.004), loc=(0.04, 0.12, 0.16), rot=(8, 0, 22), bevel=0.001, mat=mat_tag)
        return [box, lid, tissue, tag]

    def l2():
        term = make_box("PayTerminal", (0.14, 0.24, 0.036), loc=(0.30, 0.05, 0.022), rot=(8, 0, 14), bevel=0.006, mat=mat_term)
        scr = make_uv_plane("PayScr", 0.11, 0.13, loc=(0.30, 0.07, 0.041), rot=(-82, 0, 14), mat=mat_term_scr)
        vessel = make_cylinder("Vessel", 0.078, 0.18, loc=(0.48, 0.20, 0.09), mat=mat_ceram)
        return [term, scr, vessel]

    def l3():
        rib1 = make_box("FG_Ribbon", (0.36, 0.028, 0.006), loc=(0.40, -0.44, 0.03), rot=(10, -8, -24), bevel=0.002, mat=mat_ribbon)
        return [rib1]

    render_4_layers(scene, "srv-stores", mat_trav, mat_wall, l1, l2, l3)


def render_about_studio_and_depth():
    print("[Blender] Rendering About 2.5D Studio Still Life + Metric Depth Map...")
    scene = reset_scene(1080, 1350, samples=28, transparent=False)
    build_studio_base((0.76, 0.67, 0.55), (0.87, 0.86, 0.82), slat_shadows=True)

    mat_alu = make_mat("AboutAlu", (0.76, 0.77, 0.78), roughness=0.25, metallic=0.92)
    mat_scr = make_screen_mat("AboutScr", ROOT / "assets" / "img" / "work" / "savorbydee-desktop-s.webp", emission=0.32)
    mat_paper = make_mat("AboutPaper", (0.94, 0.92, 0.87), roughness=0.88)
    mat_cover = make_mat("AboutCover", (0.12, 0.12, 0.11), roughness=0.72)
    mat_cup = make_mat("AboutCup", (0.82, 0.79, 0.74), roughness=0.78)
    mat_dark = make_mat("AboutDark", (0.09, 0.09, 0.09), roughness=0.35, metallic=0.7)

    make_box("About_LaptopBase", (0.56, 0.38, 0.014), loc=(-0.08, 0.34, 0.008), rot=(0, 0, -10), bevel=0.003, mat=mat_alu)
    make_box("About_LaptopLid", (0.56, 0.012, 0.37), loc=(-0.04, 0.52, 0.19), rot=(-14, 0, -10), bevel=0.003, mat=mat_alu)
    make_uv_plane("About_LaptopScr", 0.52, 0.33, loc=(-0.042, 0.512, 0.192), rot=(-14, 0, -10), mat=mat_scr)
    make_box("About_Book", (0.30, 0.22, 0.018), loc=(0.28, -0.02, 0.009), rot=(0, 0, 14), bevel=0.002, mat=mat_cover)
    make_box("About_Pages", (0.28, 0.20, 0.015), loc=(0.28, -0.02, 0.013), rot=(0, 0, 14), bevel=0.001, mat=mat_paper)
    make_cylinder("About_Cup", 0.062, 0.105, loc=(-0.38, -0.18, 0.052), mat=mat_cup)
    make_cylinder("About_Pen", 0.007, 0.21, loc=(0.12, -0.22, 0.008), rot=(90, 0, -34), mat=mat_dark)
    build_novark_peak_3d(scale=0.0030, loc=(0.34, 0.30, 0.14), rot=(4, -20, 0))

    add_area_light("AboutSun", (-3.8, -1.8, 2.2), (0.1, 0.3, 0.15), 540, 1.3, 1.8, (1.0, 0.96, 0.89))
    add_area_light("AboutFill", (2.4, -2.5, 1.5), (0.0, 0.2, 0.1), 100, 2.4, 2.0, (0.90, 0.93, 0.98))
    add_camera((0.0, -1.75, 0.52), (0.02, 0.28, 0.14), lens=48.0, dof_dist=2.05, fstop=4.5)

    # Pass 1: Beauty render
    scene.render.filepath = str(OUT_ABOUT / "studio.png")
    bpy.ops.render.render(write_still=True)

    # Pass 2: True pixel-aligned Mist depth map via Blender 5.2 compositing_node_group
    view_layer = scene.view_layers[0]
    view_layer.use_pass_mist = True
    scene.world.mist_settings.use_mist = True
    scene.world.mist_settings.start = 1.25
    scene.world.mist_settings.depth = 2.45
    scene.world.mist_settings.falloff = "LINEAR"

    ng = bpy.data.node_groups.new("DepthComp", "CompositorNodeTree")
    scene.compositing_node_group = ng
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    inv = ng.nodes.new("CompositorNodeInvert")
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Mist"], inv.inputs["Color"])
    ng.links.new(inv.outputs["Color"], out.inputs["Image"])

    scene.cycles.samples = 2
    scene.view_settings.view_transform = "Raw"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.render.image_settings.color_mode = "BW"
    scene.render.filepath = str(OUT_ABOUT / "studio-depth.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    render_poster()
    build_websites_layers()
    build_chatbots_layers()
    build_stores_layers()
    render_about_studio_and_depth()
    print("[Blender] ALL STUDIO ASSETS RENDERED OK.")
