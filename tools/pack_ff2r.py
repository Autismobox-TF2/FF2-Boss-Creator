#!/usr/bin/env python3
"""Makes the small files in ff2ot/: the normal Saxton Hale, and the list of files that come with Freak Fortress 2: Overtime.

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

MODEL = "models/player/saxton_hale_jungle_inferno/saxton_hale.mdl"
MOVES = MODEL[:-4] + "_moves.mdl"  # only on this site: the moves are a file of their own, like those of the classes of TF2


def include(mdl, path):
    """The same model, with one included model"""
    o, start = Out(), len(mdl) + -len(mdl) % 4
    o.add(mdl + b"\0" * (-len(mdl) % 4) + bytes(8))
    o.set(336, 1)
    o.set(340, start)
    o.name(start + 4, start, path.encode())
    return o.done()


def downloads(config):
    """All files that players download for a boss, in the order of the config"""
    ends = {"mdl": (".mdl", ".vvd", ".dx90.vtx", ".phy"), "mat": (".vmt", ".vtf"), "": ("",)}
    return [path + end for path, kind in re.findall(r'^\s*"((?:models|materials|sound)/[^"]+)"\s+"(\w*)"', config, re.M) for end in ends[kind]]


if __name__ == "__main__":
    pack_tf2.OUT = out = Path(__file__).parent.parent / "ff2ot"
    folder = Path(sys.argv[1]) / "custom/ff2r_defaults"
    files = pack_model(folder, MODEL, 512, "saxxy")
    files[0] = (MODEL, include(files[0][1], MOVES))
    write("saxton_hale.bin", files + [(MOVES, pack_animations((folder / MODEL).read_bytes()))])
    more = write_all("saxton_hale_all", MOVES, (folder / MODEL).read_bytes(), MOVES[:-4] + "_all.mdl")
    more["pack"] = "ff2ot/saxton_hale_all"

    raw = (Path(sys.argv[1]) / "addons/sourcemod/configs/freak_fortress_2/saxtonhale.cfg").read_bytes()
    (out.parent / "examples/saxtonhale.txt").write_bytes(raw)
    config = raw.decode()
    whole = downloads(config)
    with zipfile.ZipFile(out / "saxton_hale_whole.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in whole:
            z.writestr(zipfile.ZipInfo(f, (2026, 1, 1, 0, 0, 0)), (folder / f).read_bytes(), zipfile.ZIP_DEFLATED, 9)
    small = lambda f: subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "22050", "-b:a", "32k", "-map_metadata", "-1", "-f", "mp3", "-"], stdout=subprocess.PIPE, check=True).stdout
    sounds = [f for f in sorted(folder.glob("sound/saxton_hale/*.wav")) if f"/{f.name}" in config]
    write("sounds.bin", [(f.relative_to(folder).as_posix(), small(f)) for f in sounds])

    everything = sorted(f.relative_to(folder).as_posix().lower() for f in folder.rglob("*") if f.suffix in (".mdl", ".wav", ".mp3"))
    (out / "index.json").write_text(json.dumps({"model": MODEL, "sounds": [f.relative_to(folder / "sound").as_posix() for f in sounds], "files": everything, "whole": [[f, (folder / f).stat().st_size] for f in whole], "more": [more]}, indent=0, separators=(",", ":")) + "\n")
