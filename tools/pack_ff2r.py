#!/usr/bin/env python3
"""Makes the small files in ff2ot/: the default bosses, and the list of files that come with Freak Fortress 2: Overtime.

Usage: python3 tools/pack_ff2r.py ENGINE    ENGINE is a copy of the engine repository

Needs Pillow and ffmpeg. See ff2ot/README.md for who made the files.
"""
import json
import struct
import subprocess
import re
import sys
import tempfile
import zipfile
from pathlib import Path

import pack_tf2
from pack_tf2 import Mdl, Out, pack_animations, pack_model, write, write_all

# Name of the config, name of the small files, what the site says about the boss, and the files in tf2/ that the model borrows from
BOSSES = [
    ("saxtonhale", "saxton_hale", "Super Jump and a rage that stuns", []),
    ("hhh_hale", "hhh", "Teleports to enemies, and a rage that stuns", ["bosses"]),
    ("brutal_sniper_hale", "brutal_sniper", "Super Jump and a rage with a bow", ["bosses"]),
    ("vagineer_hale", "vagineer", "Super Jump and a rage that stuns and makes him invincible", ["classes/engineer"]),
    ("easterbunny", "easter_bunny", "Super Jump and a rage that stuns and shoots Easter eggs", ["classes/demo"]),
    ("seeman", "seeman", "Super Jump and a rage that stuns and explodes. Plays together with Seeldier", ["classes/demo"]),
    ("seeldier", "seeldier", "Super Jump and a rage that stuns and brings clones. Plays together with Seeman", ["classes/soldier"]),
    ("demopan", "demopan", "Super Jump, shield charges and a rage that stuns and spams trades", []),
    ("ninjaspy", "ninja_spy", "Super Jump, 3 lives and attacks in slow motion", ["classes/spy", "weapons/c_scimitar"]),
]


def include(mdl, path):
    """The same model, with one included model"""
    o, start = Out(), len(mdl) + -len(mdl) % 4
    o.add(mdl + b"\0" * (-len(mdl) % 4) + bytes(8))
    o.set(336, 1)
    o.set(340, start)
    o.name(start + 4, start, path.encode())
    return o.done()


def downloads(config, folder):
    """All files that players download for a boss, in the order of the config"""
    ends = {"mdl": (".mdl", ".vvd", ".dx90.vtx", ".phy"), "mat": (".vmt", ".vtf"), "": ("",)}
    listed = re.findall(r'^\s*"((?:models|materials|sound)/[^"]+)"\s+"(\w*)"', config, re.M)
    return [path + end for path, kind in listed if not path.endswith(".mdl") for end in ends[kind] if end != ".phy" or (folder / (path + end)).exists()]


def purpose(path, model, config, folder):
    """What the config calls the thing that a file is for, when that is not the model of the boss: another model, or the first part of the name of numbered pictures"""
    if path.startswith("sound/"):
        return None
    others = [m for m in dict.fromkeys(re.findall(r'"(models/[^"]+\.mdl)"', config)) if m != model]
    for other in others:
        data = Mdl((folder / other).read_bytes())
        names = [data.s(data.i(208) + n * 64 + data.i(data.i(208) + n * 64)).decode("latin1").replace("\\", "/").lower() for n in range(data.i(204))]
        paths = [data.s(data.i(data.i(216) + n * 4)).decode("latin1").replace("\\", "/").lower() for n in range(data.i(212))]
        if path.startswith(other[:-4] + ".") or path.rsplit(".", 1)[0] in [f"materials/{where}{name}" for where in paths for name in names]:
            return other
    numbered = re.match(r"materials/(.*?)\d+\.\w+$", path)
    return numbered[1] if numbered and f'"{numbered[1]}"' in config else None


def small(path):
    """A sound in Opus. ffmpeg writes its length at the end, and can't do that in a pipe"""
    with tempfile.TemporaryDirectory() as folder:
        made = Path(folder) / "sound.webm"
        subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "48k", "-map_metadata", "-1", "-fflags", "+bitexact", made], check=True)
        return made.read_bytes()


if __name__ == "__main__":
    pack_tf2.OUT = out = Path(__file__).parent.parent / "ff2ot"
    engine, examples = Path(sys.argv[1]), out.parent / "examples"
    folder = engine / "custom/ff2r_defaults"
    bosses, more, index = [], [], []
    for name, short, about, borrowed in BOSSES:
        raw = (engine / f"addons/sourcemod/configs/freak_fortress_2/{name}.cfg").read_bytes()
        (examples / f"{name}.txt").write_bytes(raw)
        config = raw.decode()
        # Only what is directly in "character". A boss without a model looks like its class
        model, title = ((re.search(rf'^\t"{key}"\s+"([^"]+)"', config, re.M) or [None, None])[1] for key in ("model", "name"))
        index.append({"file": f"{name}.txt", "name": title, "about": about})

        if model:
            files, data = pack_model(folder, model, 512, "saxxy"), (folder / model).read_bytes()
            if not Mdl(data).i(336):  # his moves are in the model itself. On this site they are a file of their own, like those of the classes of TF2
                moves = f"{model[:-4]}_moves.mdl"
                files[0] = (model, include(files[0][1], moves))
                files.append((moves, pack_animations(data)))
                more.append({**write_all(f"{short}_all", moves, data, f"{moves[:-4]}_all.mdl"), "pack": f"ff2ot/{short}_all"})
            write(f"{short}.bin", files)

        whole = downloads(config, folder)
        sounds = [f for f in whole if f.startswith("sound/")]
        if sounds:
            write(f"{short}_sounds.bin", [(f, small(folder / f)) for f in sounds])
        with zipfile.ZipFile(out / f"{short}_whole.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            for f in whole:
                z.writestr(zipfile.ZipInfo(f, (2026, 1, 1, 0, 0, 0)), (folder / f).read_bytes(), zipfile.ZIP_DEFLATED, 9)
        bosses.append({"name": title, "model": model, "pack": f"ff2ot/{short}", "borrowed": borrowed, "whole": [[f, (folder / f).stat().st_size, *filter(None, [purpose(f, model, config, folder)])] for f in whole]})

    (examples / "index.json").write_text("[\n" + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in index) + "\n]\n")
    everything = sorted(f.relative_to(folder).as_posix().lower() for f in folder.rglob("*") if f.suffix in (".mdl", ".wav", ".mp3"))
    (out / "index.json").write_text(json.dumps({"bosses": bosses, "files": everything, "more": more}, indent=0, separators=(",", ":")) + "\n")
