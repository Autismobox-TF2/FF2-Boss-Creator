#!/usr/bin/env python3
"""Makes the small files in ff2ot/: the four default bosses, and the list of files that come with Freak Fortress 2: Overtime.

Usage: python3 tools/pack_ff2r.py ENGINE    ENGINE is a copy of the engine repository

Needs Pillow and ffmpeg. See ff2ot/README.md for who made the files.
"""
import json
import struct
import subprocess
import re
import sys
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
    return [path + end for path, kind in listed for end in ends[kind] if end != ".phy" or (folder / (path + end)).exists()]


if __name__ == "__main__":
    pack_tf2.OUT = out = Path(__file__).parent.parent / "ff2ot"
    engine, examples = Path(sys.argv[1]), out.parent / "examples"
    folder = engine / "custom/ff2r_defaults"
    small = lambda f: subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "48k", "-map_metadata", "-1", "-fflags", "+bitexact", "-f", "webm", "-"], stdout=subprocess.PIPE, check=True).stdout
    bosses, more, index = [], [], []
    for name, short, about, borrowed in BOSSES:
        raw = (engine / f"addons/sourcemod/configs/freak_fortress_2/{name}.cfg").read_bytes()
        (examples / f"{name}.txt").write_bytes(raw)
        config = raw.decode()
        model, title = (re.search(rf'^\s*"{key}"\s+"([^"]+)"', config, re.M)[1] for key in ("model", "name"))
        index.append({"file": f"{name}.txt", "name": title, "about": about})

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
        bosses.append({"name": title, "model": model, "pack": f"ff2ot/{short}", "borrowed": borrowed, "whole": [[f, (folder / f).stat().st_size] for f in whole]})

    (examples / "index.json").write_text("[\n" + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in index) + "\n]\n")
    everything = sorted(f.relative_to(folder).as_posix().lower() for f in folder.rglob("*") if f.suffix in (".mdl", ".wav", ".mp3"))
    (out / "index.json").write_text(json.dumps({"bosses": bosses, "files": everything, "more": more}, indent=0, separators=(",", ":")) + "\n")
