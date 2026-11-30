"""Export preserved high-resolution Oliva masters on 200 pt transparent canvases.

Run: python3 scripts/build-oliva-static.py
Requires Pillow. Does not generate new artwork or call external services.
Legacy cutouts determine layout only; pixels always come from native masters.
"""

from __future__ import annotations

import hashlib
import json
import re
import shutil
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets/images/oliva"
WORK = ROOT / "output/imagegen/oliva-static-200pt"
MASTERS = ROOT / "docs/brand/assets/oliva-masters"
ORIGINALS = MASTERS / "legacy"
POINTS, CONTENT_POINTS, BASELINE = 200, 180, 190
EXPECTED_ASSETS = 18
ALIASES = json.loads((MASTERS / "aliases.json").read_text())


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def family(name):
    if name.startswith("oliva-growth-"):
        return "growth"
    if name.startswith("oliva-view-"):
        return "turnaround"
    if name in ("oliva-hero", "oliva-well-done"):
        return "hero"
    if name == "oliva-wordmark":
        return "wordmark"
    return "expression"


def theme_ground(mode):
    source = (ROOT / "src/theme/colors.ts").read_text()
    section = source.split(f"export const {mode}: ColorTokens = {{", 1)[1]
    return re.search(r'app:\s*"(#[0-9A-Fa-f]{6})"', section).group(1)


def preserve_originals():
    # Legacy art only supplies the established relative size of each pose.
    # Keep it beside the masters so a rebuild never depends on disposable output/.
    sources = sorted(ORIGINALS.glob("*.png"))
    assert len(sources) == EXPECTED_ASSETS, "Review the export scope if the library changes."
    return sources


def export():
    sources = preserve_originals()
    missing = [source.name for source in sources if not (MASTERS / source.name).exists()]
    assert not missing, f"Prepare all high-resolution masters before replacing exports: {missing}"
    sprites, records = {}, []
    max_extent = {}
    for source in sources:
        image = Image.open(source).convert("RGBA")
        bounds = image.getchannel("A").getbbox()
        assert bounds, f"Empty source: {source.name}"
        cutout = image.crop(bounds)
        group = family(source.stem)
        max_extent[group] = max(max_extent.get(group, 0), *cutout.size)
        sprites[source.stem] = (source, image.size, bounds, cutout, group)

    # The celebration folder is intentionally excluded from both traversal and writes.
    celebration_before = {p: sha256(p) for p in (ASSETS / "celebration").rglob("*") if p.is_file()}
    for name, (source, source_size, source_bounds, legacy_cutout, group) in sprites.items():
        factor = CONTENT_POINTS / max_extent[group]
        master_path = MASTERS / f"{name}.png"
        master = Image.open(master_path).convert("RGBA")
        assert min(master.size) >= 1000
        master_bounds = master.getchannel("A").getbbox()
        cutout = master.crop(master_bounds)
        records.append(record := {
            "name": name, "family": group,
            "layoutReferenceFile": str(source.relative_to(ROOT)), "layoutReferenceSha256": sha256(source),
            "layoutReferencePixels": list(source_size), "layoutReferenceContentBounds": list(source_bounds),
            "generatedSourceFile": str((MASTERS / "sources" / f"{name}.png").relative_to(ROOT)),
            "promptFile": str((MASTERS / "prompts" / f"{name}.txt").relative_to(ROOT)),
            "masterFile": str(master_path.relative_to(ROOT)), "masterSha256": sha256(master_path),
            "masterPixels": list(master.size), "masterContentBounds": list(master_bounds),
            "points": [POINTS, POINTS], "exports": [],
        })
        # Derive every density directly from the source, not another density.
        for density in (1, 2, 3):
            side = POINTS * density
            box_width = round(legacy_cutout.width * factor * density)
            box_height = round(legacy_cutout.height * factor * density)
            master_scale = min(box_width / cutout.width, box_height / cutout.height)
            assert master_scale <= 1, f"Master must not be enlarged: {name}"
            width = round(cutout.width * master_scale)
            height = round(cutout.height * master_scale)
            x = round((side - width) / 2)
            y = (round((side - height) / 2) if group == "wordmark"
                 else BASELINE * density - height)
            artwork = cutout.convert("RGBa").resize((width, height), Image.Resampling.LANCZOS).convert("RGBA")
            canvas = Image.new("RGBA", (side, side))
            canvas.paste(artwork, (x, y))
            suffix = "" if density == 1 else f"@{density}x"
            path = ASSETS / f"{name}{suffix}.png"
            canvas.save(path, optimize=True)
            record["exports"].append({
                "file": str(path.relative_to(ROOT)), "density": density,
                "pixels": [side, side], "contentRect": [x, y, width, height],
                "masterScale": round(master_scale, 4),
                "bytes": path.stat().st_size, "sha256": sha256(path),
            })
    # Preserve alternate runtime names that already share the same drawing.
    for alias, original in ALIASES.items():
        canonical = next(record for record in records if record["name"] == original)
        record = json.loads(json.dumps(canonical))
        record.update(name=alias, aliasOf=original)
        for item, source_item in zip(record["exports"], canonical["exports"]):
            density = item["density"]
            suffix = "" if density == 1 else f"@{density}x"
            path = ASSETS / f"{alias}{suffix}.png"
            shutil.copy2(ROOT / source_item["file"], path)
            item["file"] = str(path.relative_to(ROOT))
        records.append(record)
    assert celebration_before == {p: sha256(p) for p in celebration_before}, "Sprite atlases must not change."
    manifest = {
        "canvasPoints": [POINTS, POINTS], "densities": [1, 2, 3],
        "assetCount": len(records), "uniqueMasterCount": EXPECTED_ASSETS,
        "aliases": ALIASES, "pngCount": len(records) * 3,
        "method": "high-resolution redraw masters, clean alpha, premultiplied-alpha downsampling",
        "qualityNote": "All exports downsample native masters; legacy cutouts supply layout proportions only.",
        "layout": {"contentBoxPoints": CONTENT_POINTS, "characterBaselinePoints": BASELINE,
                   "scaleWithinFamily": "shared", "wordmark": "centered, aspect ratio preserved"},
        "assets": records,
    }
    (WORK / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    return manifest


def previews(manifest):
    for mode in ("light", "dark"):
        background = theme_ground(mode)
        sheet = Image.new("RGB", (6 * 220, 3 * 232), background)
        draw = ImageDraw.Draw(sheet)
        source = (ROOT / "src/theme/colors.ts").read_text().split(f"export const {mode}: ColorTokens = {{", 1)[1]
        ink = re.search(r'primary:\s*"(#[0-9A-Fa-f]{6})"', source).group(1)
        canonical = [record for record in manifest["assets"] if not record.get("aliasOf")]
        for index, record in enumerate(canonical):
            x, y = index % 6 * 220, index // 6 * 232
            image = Image.open(ASSETS / f'{record["name"]}@3x.png').convert("RGBa")
            image = image.resize((POINTS, POINTS), Image.Resampling.LANCZOS).convert("RGBA")
            sheet.paste(image, (x + 10, y), image)
            draw.text((x + 8, y + 207), record["name"].removeprefix("oliva-"), fill=ink)
        sheet.save(WORK / f"preview-{mode}.png", optimize=True)


def validate(manifest):
    count = 0
    for record in manifest["assets"]:
        assert sha256(ROOT / record["layoutReferenceFile"]) == record["layoutReferenceSha256"]
        assert sha256(ROOT / record["masterFile"]) == record["masterSha256"]
        for item in record["exports"]:
            image = Image.open(ROOT / item["file"])
            assert image.mode == "RGBA" and list(image.size) == item["pixels"]
            alpha = image.getchannel("A")
            assert alpha.getextrema() == (0, 255)
            # All four outer borders must be completely transparent.
            assert alpha.crop((0, 0, image.width, 1)).getbbox() is None
            assert alpha.crop((0, image.height - 1, image.width, image.height)).getbbox() is None
            assert alpha.crop((0, 0, 1, image.height)).getbbox() is None
            assert alpha.crop((image.width - 1, 0, image.width, image.height)).getbbox() is None
            x, y, w, h = item["contentRect"]
            assert 0 < x and 0 < y and x + w < image.width and y + h < image.height
            assert abs(w / h - (record["masterContentBounds"][2] - record["masterContentBounds"][0]) /
                       (record["masterContentBounds"][3] - record["masterContentBounds"][1])) < 0.02
            assert item["masterScale"] <= 1
            if record["family"] != "wordmark":
                assert y + h == BASELINE * item["density"]
            count += 1
    assert count == (EXPECTED_ASSETS + len(ALIASES)) * 3
    result = {"status": "passed", "assets": EXPECTED_ASSETS + len(ALIASES), "exports": count,
              "aliases": ALIASES,
              "canvasPoints": POINTS, "dimensions": {"1x": 200, "2x": 400, "3x": 600},
              "transparentBorders": True, "originalsPreserved": True,
              "nativeHighResolutionMasters": EXPECTED_ASSETS, "sourceUpscaled": False,
              "aspectRatiosPreserved": True, "celebrationSpritesUnchanged": True,
              "exportBytes": sum(i["bytes"] for r in manifest["assets"] for i in r["exports"])}
    (WORK / "validation.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


def bundle(manifest):
    with zipfile.ZipFile(WORK / "oliva-static-200pt.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("README.txt", (
            "Oliva static assets: 200 pt transparent square canvases.\n"
            "Base PNG: 200 x 200. @2x PNG: 400 x 400. @3x PNG: 600 x 600.\n"
            "18 unique poses/marks plus the existing grown/back-view alias, at all three densities.\n"
            "Reference the unsuffixed filename; density variants share its logical size.\n"
            "Artwork proportions and relative growth-stage sizes are preserved.\n"
            "Wordmark is centered; character soil baseline is at 190 pt.\n"
            "All exports are downsampled from preserved high-resolution redraw masters.\n"
            "Masters, generated sources and prompts live in docs/brand/assets/oliva-masters/.\n"
        ))
        for record in manifest["assets"]:
            for item in record["exports"]:
                path = ROOT / item["file"]
                archive.write(path, path.name)
        for name in ("manifest.json", "validation.json", "preview-light.png", "preview-dark.png"):
            archive.write(WORK / name, name)


def reference_manifest(manifest):
    assets = []
    for record in manifest["assets"]:
        if record.get("aliasOf"):
            continue
        source = ROOT / record["generatedSourceFile"]
        prompt = ROOT / record["promptFile"]
        assert source.exists() and prompt.exists()
        assets.append({
            "name": record["name"], "family": record["family"],
            "cutout": Path(record["masterFile"]).name,
            "nativePixels": record["masterPixels"], "cutoutSha256": record["masterSha256"],
            "source": "sources/" + source.name, "sourceSha256": sha256(source),
            "prompt": "prompts/" + prompt.name, "promptSha256": sha256(prompt),
            "legacyLayoutReference": "legacy/" + Path(record["layoutReferenceFile"]).name,
        })
    data = {"assetCount": EXPECTED_ASSETS, "aliases": ALIASES, "generationTool": "built-in image_gen",
            "styleReference": "oliva-curious", "runtimeCanvasPoints": 200,
            "referenceOnly": True, "assets": assets}
    (MASTERS / "manifest.json").write_text(json.dumps(data, indent=2) + "\n")


def main():
    manifest = export()
    previews(manifest)
    validate(manifest)
    reference_manifest(manifest)
    bundle(manifest)


if __name__ == "__main__":
    main()
