"""3D extruded title rendered with Blender (optional engine, Cycles CPU).

Windows:  blender -b -P scripts/blender_title.py -- --text "שלום" --out output/title.mp4
pip bpy:  python scripts/blender_title.py --text "שלום" --out output/title.mp4
"""
import argparse, math, os, shutil, subprocess, sys, tempfile
import bpy

SIZES = {"horizontal": (1920, 1080), "vertical": (1080, 1920), "square": (1080, 1080)}


def visual(text):
    """Blender draws left to right, so reorder Hebrew to visual order (Hebrew + English + numbers)."""
    rtl = lambda c: "֐" <= c <= "׿"
    first = next((c for c in text if rtl(c) or (c.isascii() and c.isalpha())), "a")
    base = "R" if rtl(first) else "L"
    kind = ["R" if rtl(c) else "L" if c.isalnum() else "N" for c in text]
    i = 0
    while i < len(kind):
        if kind[i] == "N":
            j = i
            while j < len(kind) and kind[j] == "N":
                j += 1
            prev = kind[i - 1] if i else base
            nxt = kind[j] if j < len(kind) else base
            kind[i:j] = [prev if prev == nxt else base] * (j - i)
            i = j
        else:
            i += 1
    runs = []
    for c, k in zip(text, kind):
        if runs and runs[-1][0] == k:
            runs[-1][1] += c
        else:
            runs.append([k, c])
    if base == "R":
        runs.reverse()
    return "".join(s[::-1] if k == "R" else s for k, s in runs)


def material(name, rgb, metallic, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    return m


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--text", default="תלת ממד")
    ap.add_argument("--out", default="output/blender-title.mp4")
    ap.add_argument("--size", default="horizontal", choices=SIZES)
    ap.add_argument("--fps", type=int, default=30, choices=[24, 30, 60])
    ap.add_argument("--duration", type=float, default=4)
    ap.add_argument("--samples", type=int, default=24)
    ap.add_argument("--scale", type=int, default=100, help="resolution percent (50 = fast preview)")
    a = ap.parse_args(argv)
    out = os.path.abspath(a.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    w, h = SIZES[a.size]
    sc.render.engine = "CYCLES"
    sc.cycles.samples = a.samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = a.scale
    frames = max(2, round(a.duration * a.fps))
    sc.frame_start, sc.frame_end = 1, frames

    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.012, 0.008, 0.03, 1)

    cu = bpy.data.curves.new("title", "FONT")
    cu.body = visual(a.text)
    cu.align_x = cu.align_y = "CENTER"
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = 0.18, 0.02, 3
    title = bpy.data.objects.new("title", cu)
    sc.collection.objects.link(title)
    title.data.materials.append(material("gold", (1.0, 0.55, 0.08), 1.0, 0.25))
    bpy.context.view_layer.update()
    width = max(title.dimensions.x, 1)

    cam = bpy.data.cameras.new("cam")
    cam.lens = 50
    co = bpy.data.objects.new("cam", cam)
    sc.collection.objects.link(co)
    sc.camera = co
    aspect = w / h
    dist = width * 1.25 / (36 / cam.lens) / min(1, aspect)
    co.location = (0, -dist, 0)
    co.rotation_euler = (math.radians(90), 0, 0)
    title.rotation_euler.x = math.radians(90)

    for pos, rgb, power in [((-4, -4, 3), (1, 0.9, 0.8), 600), ((5, -3, 1), (0.3, 0.4, 1), 500), ((0, -5, -3), (1, 0.2, 0.7), 250)]:
        light = bpy.data.lights.new("l", "AREA")
        light.energy, light.color, light.size = power, rgb, 3
        lo = bpy.data.objects.new("l", light)
        lo.location = pos
        lo.rotation_euler = (-lo.location).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(lo)

    for frame, angle in [(1, -70), (round(frames * 0.45), 0), (frames, 12)]:
        title.rotation_euler.z = math.radians(angle)
        title.keyframe_insert("rotation_euler", frame=frame)

    tmp = tempfile.mkdtemp()
    try:
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = os.path.join(tmp, "f_")
        bpy.ops.render.render(animation=True)
        ffmpeg = os.environ.get("FFMPEG_PATH", "ffmpeg")
        subprocess.run([ffmpeg, "-y", "-v", "error", "-framerate", str(a.fps), "-i", os.path.join(tmp, "f_%04d.png"),
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", out], check=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print("done:", out)


main()
