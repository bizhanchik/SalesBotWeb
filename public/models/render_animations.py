import bpy, os

# Параметры
BASEDIR = os.path.dirname(os.path.realpath(__file__))
OUTPUT_DIR = "public/renders"
FPS        = 24
RES_X, RES_Y = 1280, 720
MODEL_PATH = os.path.join(BASEDIR, "model.glb")
HAIR_PATH  = os.path.join(BASEDIR, "hair.abc")

# Проверим, что файлы реально существуют:
if not os.path.isfile(MODEL_PATH):
    raise RuntimeError(f"Model not found: {MODEL_PATH}")
if not os.path.isfile(HAIR_PATH):
    raise RuntimeError(f"Hair not found:  {HAIR_PATH}")


os.makedirs(OUTPUT_DIR, exist_ok=True)

# 1) Чистим сцену, но оставляем Color Management (use_empty=False)
bpy.ops.wm.read_factory_settings(use_empty=False)

# Дальше ваш импорт:
bpy.ops.import_scene.gltf(filepath=MODEL_PATH)
bpy.ops.wm.alembic_import(filepath=HAIR_PATH)

# 3) Настройка рендера
scene = bpy.context.scene
scene.render.image_settings.file_format = 'PNG'
scene.render.resolution_x = RES_X
scene.render.resolution_y = RES_Y
scene.render.fps = FPS

# 4) Собираем все Action-ы
actions = bpy.data.actions[:]
root = bpy.context.selected_objects[0]

# 5) Для каждого Action создаём NLA-трек и рендерим PNG-последовательность
for action in actions:
    name = action.name
    print(f"→ Rendering «{name}»")
    root.animation_data_clear()
    root.animation_data_create()
    track = root.animation_data.nla_tracks.new()
    strip = track.strips.new(name, int(action.frame_range[0]), action)
    strip.frame_end = action.frame_range[1]

    scene.frame_start = int(action.frame_range[0])
    scene.frame_end   = int(action.frame_range[1])

    out = os.path.join(OUTPUT_DIR, name)
    os.makedirs(out, exist_ok=True)
    scene.render.filepath = os.path.join(out, "frame_")

    bpy.ops.render.render(animation=True)

print("✅ All animations rendered.")
