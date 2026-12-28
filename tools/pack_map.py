#!/usr/bin/env python3
"""Makes tf2/map/badlands.bin, the background of the model viewer, out of koth_badlands.

Only the middle of the map is kept: what can be seen from the control point, listed by number in tools/badlands.json.
The light that Valve baked into the map comes along as one picture.

Usage: python3 tools/pack_map.py koth_badlands.bsp FOLDER [all]
FOLDER has the game's "models" and "materials" folders. With "all", nothing is left out: use that to make a new list.

Needs numpy and Pillow. The result comes from TF2 and is not ours, see tf2/README.md.
"""
import io
import json
import lzma
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import pack_tf2

HERE = Path(__file__).parent
RADIUS = 1700
GROUND = 303.0  # The top of the control point
SKY = "materials/skybox/sky_badlands_01"


class Bsp:
    def __init__(self, data):
        self.d = data
        lump = self.lump
        self.vertices = np.frombuffer(lump(3), "<f4").reshape(-1, 3)
        self.edges = np.frombuffer(lump(12), "<u2").reshape(-1, 2)
        self.surfedges = np.frombuffer(lump(13), "<i4")
        self.texinfo = list(struct.iter_unpack("<16f2i", lump(6)))
        self.texdata = list(struct.iter_unpack("<3f5i", lump(2)))
        names = lump(43)
        self.names = [names[o:names.index(b"\0", o)].decode().lower() for o in np.frombuffer(lump(44), "<i4")]
        self.faces = list(struct.iter_unpack("<HBBihhhh4Bif4iiHHI", lump(7)))
        self.models = list(struct.iter_unpack("<9f3i", lump(14)))
        self.light = lump(8)
        self.disp, self.dispverts = lump(26), np.frombuffer(lump(33), "<f4").reshape(-1, 5)

    @staticmethod
    def unpack(b):
        if b[:4] != b"LZMA":
            return b
        size, packed = struct.unpack_from("<II", b, 4)
        return lzma.LZMADecompressor(lzma.FORMAT_ALONE).decompress(b[12:17] + struct.pack("<Q", size) + b[17:17 + packed], size)

    def lump(self, n):
        start, size = struct.unpack_from("<ii", self.d, 8 + 16 * n)
        return self.unpack(self.d[start:start + size])

    def entities(self):
        for block in re.findall(r"\{([^}]*)\}", self.lump(0).decode("latin1")):
            yield {k.lower(): v for k, v in re.findall(r'"([^"]*)"\s+"([^"]*)"', block)}

    def corners(self, face):
        return np.array([self.vertices[self.edges[abs(e)][0 if e >= 0 else 1]] for e in self.surfedges[face[3]:face[3] + face[4]]])

    def static_props(self):
        """[model, x, y, z, pitch, yaw, roll, skin]"""
        start = struct.unpack_from("<i", self.d, 8 + 16 * 35)[0]
        for n in range(struct.unpack_from("<i", self.d, start)[0]):
            name, _, _, at, size = struct.unpack_from("<4sHHii", self.d, start + 4 + n * 16)
            if name != b"prps":
                continue
            b = self.unpack(self.d[at:at + size])
            count = struct.unpack_from("<i", b)[0]
            models = [b[4 + k * 128:132 + k * 128].split(b"\0")[0].decode().lower() for k in range(count)]
            p = 4 + count * 128
            p += 4 + 2 * struct.unpack_from("<i", b, p)[0]
            total, p = struct.unpack_from("<i", b, p)[0], p + 4
            step = (len(b) - p) // total
            for k in range(total):
                v = struct.unpack_from("<6fHHHBxi", b, p + k * step)
                yield [models[v[6]], *v[:6], v[10]]


class Atlas:
    """All the small pictures of baked light in one"""
    def __init__(self, size):
        self.pixels, self.size, self.x, self.y, self.row = np.zeros((size, size, 3), "f4"), size, 0, 0, 0

    def add(self, rgb):
        h, w, _ = rgb.shape
        padded = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), "edge")
        if self.x + w + 2 > self.size:
            self.x, self.y, self.row = 0, self.y + self.row, 0
        if self.y + h + 2 > self.size:
            raise ValueError("The light does not fit")
        self.pixels[self.y:self.y + h + 2, self.x:self.x + w + 2] = padded
        spot = self.x + 1, self.y + 1
        self.x, self.row = self.x + w + 2, max(self.row, h + 2)
        return spot


def displacement(bsp, face, corners):
    """The bumpy ground: points, how much of the second texture shows, and the triangles"""
    at = face[6] * 176
    sx, sy, sz, first, _, power = struct.unpack_from("<3f3i", bsp.disp, at)
    turn = int(np.argmin(np.abs(corners - (sx, sy, sz)).sum(1)))
    a, b, c, d = np.roll(corners, -turn, 0)
    n = 1 << power
    flat, uv = [], []
    for i in range(n + 1):
        left, right = a + (b - a) * i / n, d + (c - d) * i / n
        for j in range(n + 1):
            flat.append(left + (right - left) * j / n)
            uv.append((j / n, i / n))
    data = bsp.dispverts[first:first + (n + 1) ** 2]
    index = []
    for i in range(n):
        for j in range(n):
            p = i * (n + 1) + j
            index += [p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2]
    flat = np.array(flat)
    return flat, flat + data[:, :3] * data[:, 3:4], np.array(uv), data[:, 4] / 255, index


def main():
    bsp, folder = Bsp(Path(sys.argv[1]).read_bytes()), Path(sys.argv[2])
    keep = None if "all" in sys.argv[3:] else json.loads((HERE / "badlands.json").read_text())
    groups, atlas = {}, []
    todo = []  # (number of the face, where its brush is)
    first, count = bsp.models[0][10:12]
    todo += [(n, np.zeros(3)) for n in range(first, first + count)]
    for e in bsp.entities():
        if e.get("classname") in ("func_illusionary", "func_brush") and e.get("model", "")[:1] == "*":
            first, count = bsp.models[int(e["model"][1:])][10:12]
            todo += [(n, np.array([float(x) for x in e.get("origin", "0 0 0").split()])) for n in range(first, first + count)]
    kept = []
    for n, origin in todo:
        face = bsp.faces[n]
        info = bsp.texinfo[face[5]]
        if info[16] & (4 | 0x80 | 0x200) or (keep and n not in keep["faces"]):
            continue
        corners = bsp.corners(face) + origin
        name = bsp.names[bsp.texdata[info[17]][3]]
        if np.hypot(corners[:, 0], corners[:, 1]).min() < RADIUS and (folder / f"materials/{name}.vmt").exists() and not name.startswith("tools/"):
            kept.append((n, face, info, corners, name, origin))
    # Tall pictures first, so they fit together well
    kept.sort(key=lambda k: -k[1][17])
    atlas = Atlas(2048 if not keep else 1024)
    for n, face, info, corners, name, origin in kept:
        w, h = face[16] + 1, face[17] + 1
        rgbe = np.frombuffer(bsp.light, "u1", w * h * 4, face[12]).reshape(h, w, 4).astype("f4") if face[12] >= 0 else np.ones((h, w, 4), "f4")
        x, y = atlas.add(rgbe[..., :3] * np.exp2(rgbe[..., 3:4].astype("i1").astype("f4")) / 255)
        alpha = None
        if face[6] >= 0:
            flat, points, part, alpha, index = displacement(bsp, face, corners)
            lit = part * (face[16], face[17])
        else:
            flat = points = corners
            index = [i for k in range(1, len(corners) - 1) for i in (0, k, k + 1)]
            local = np.c_[corners - origin, np.ones(len(corners))]
            lit = np.c_[local @ info[8:12] - face[14], local @ info[12:16] - face[15]]
        local = np.c_[flat - origin, np.ones(len(flat))]
        size = bsp.texdata[info[17]][4:6]
        uv = np.c_[local @ info[0:4] / size[0], local @ info[4:8] / size[1]]
        uv -= np.floor(uv.min(0))
        g = groups.setdefault(name, {"position": [], "uv": [], "light": [], "alpha": [], "index": [], "faces": [], "n": 0})
        g["position"].append(points - (0, 0, GROUND))
        g["uv"].append(uv)
        g["light"].append((lit + (x + 0.5, y + 0.5)) / atlas.size)
        g["alpha"].append(np.zeros(len(points)) if alpha is None else alpha)
        g["index"].append(np.array(index) + g["n"])
        g["faces"].append([n, len(index) // 3])
        g["n"] += len(points)

    data, parts = bytearray(), []
    def store(array, kind):
        data.extend(b"\0" * (-len(data) % 4))
        data.extend(np.ascontiguousarray(array).astype(kind).tobytes())
        return len(data) - array.size * np.dtype(kind).itemsize
    for name, g in groups.items():
        position, uv, light, alpha, index = (np.concatenate(g[k]) for k in ("position", "uv", "light", "alpha", "index"))
        part = {"material": name, "vertices": len(position), "indices": len(index),
                "position": store(np.round(position * 8), "<i2"), "uv": store(uv, "<f4"),
                "light": store(np.clip(np.round(light * 65535), 0, 65535), "<u2"), "index": store(index, "<u2" if len(position) < 65536 else "<u4")}
        if alpha.any():
            part["alpha"] = store(np.round(alpha * 255), "u1")
        if not keep:
            part["faces"] = g["faces"]
        parts.append(part)

    props = [p for p in bsp.static_props() if np.hypot(p[1], p[2]) < RADIUS and "light_cone" not in p[0]]
    props.append(["models/props_gameplay/cap_point_base.mdl", 0, 0, 296, 0, 0, 0, 0])
    if keep:
        props = [p for n, p in enumerate(props) if n in keep["props"]]
    placed = [[p[0], *[round(v, 1) for v in (p[1], p[2], p[3] - GROUND, *p[4:7])], p[7]] for p in props]

    top = atlas.size if not keep else 1024
    light = Image.fromarray((np.clip(atlas.pixels[:top] / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"))
    out = io.BytesIO()
    light.save(out, "WEBP", quality=88)
    files = [("map/badlands.json", json.dumps({"parts": parts, "props": placed}, separators=(",", ":")).encode()), ("map/badlands.data", bytes(data)), ("map/light.vtf", out.getvalue())]
    have = set()
    def add(path, content):
        if path not in have:
            have.add(path)
            files.append((path, content))
    def small(path, size):
        image = Image.open(io.BytesIO((folder / path).read_bytes()))
        image.thumbnail((size, size), Image.LANCZOS)
        out = io.BytesIO()
        image.save(out, "WEBP", quality=72)
        return out.getvalue()
    for name in groups:
        vmt = (folder / f"materials/{name}.vmt").read_text("latin1").lower()
        found = re.findall(r'"?\$(basetexture2?|translucent|alphatest|nocull)"?\s+"?([^"\s]+)"?', vmt)
        add(f"materials/{name}.vmt", ('"x"\n{\n' + "".join(f'"${k}" "{v}"\n' for k, v in dict(found).items()) + "}\n").encode())
        for k, v in found:
            if k.startswith("basetexture"):
                path = "materials/" + v.replace("\\", "/").replace(".vtf", "") + ".vtf"
                add(path, small(path, 256))
    for side in ("up", "rt", "lf", "ft", "bk"):
        add(f"{SKY}{side}.vtf", small(f"{SKY}{side}.vtf", 512))
    for model in sorted({p[0] for p in placed}):
        for path, content in pack_tf2.pack_model(folder, model, 128, "$^", shines=False):
            add(path, small(path, 128) if path.endswith(".vtf") else content)
    size = pack_tf2.write("map/badlands.bin", files)
    kinds = {}
    for path, content in files:
        kinds[path.rsplit(".", 1)[1]] = kinds.get(path.rsplit(".", 1)[1], 0) + len(content)
    print(size, kinds, len(kept), "faces", len(placed), "props", "light up to row", atlas.y + atlas.row)


if __name__ == "__main__":
    main()
