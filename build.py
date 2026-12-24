from pathlib import Path
import json
import shutil
from PIL import Image, ImageOps

out = Path("dist")
out.mkdir(exist_ok=True)
for file in ["index.html", "style.css", "app.js"]:
    shutil.copy(file, out)
items = []
labels = json.loads(Path("labels.json").read_text(encoding="utf-8"))
for path in sorted(Path("photo").glob("*/*/*/*")):
    if path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}:
        continue
    if not path.is_file() or any(p.is_symlink() for p in [path, *path.parents]):
        continue
    target = out / path
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(path, target)
    thumb = "preview/" + path.as_posix() + ".webp"
    try:
        with Image.open(path) as source:
            im = ImageOps.exif_transpose(source)
            width, height = im.size
            im.thumbnail((540, 720), Image.Resampling.LANCZOS)
            (out / thumb).parent.mkdir(parents=True, exist_ok=True)
            im.save(out / thumb, quality=86)
    except (OSError, ValueError) as error:
        print(path, error)
        thumb, width, height = path.as_posix(), 0, 0
    _, world, char, outfit, _ = path.parts
    profile = labels.get(world, {}).get(char, {})
    clothing = profile.get(outfit, {"d1": "기본의상", "d2": "교복"}.get(outfit, ""))
    items.append([path.as_posix(), thumb, width, height, profile.get("name", ""), clothing])
(out / "gallery.json").write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
print(len(items), "images")
