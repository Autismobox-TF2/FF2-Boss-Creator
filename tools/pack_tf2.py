#!/usr/bin/env python3
"""Makes the small files in tf2/ out of the files of Team Fortress 2.

A pack is a list of files, compressed together with zlib: one line of JSON, [[path, size], ...], and then the files.
Models keep only their most detailed version, and textures become WebP pictures. The page reads both in js/tf2.js.

Usage: python3 tools/pack_tf2.py FOLDER    FOLDER has the game's "models" and "materials" folders, unpacked from its .vpk files

Needs Pillow. Everything in tf2/ comes from TF2 and is not ours, see tf2/README.md.
"""
import io
import json
import re
import struct
import sys
import zlib
from pathlib import Path

from PIL import Image

CLASSES = "scout soldier pyro demo heavy engineer medic sniper spy".split()
OUT = Path(__file__).parent.parent / "tf2"

# The game moves a class in another way for every kind of weapon. The first list is there for each of them, and the last word
# of the name says which. weapons.json says what kind a weapon is
KINDS = "melee melee_allclass primary secondary item1 item2 item4 building pda primary2 secondary2".split()
MOVES = [("Stand", "stand"), ("Run", "run"), ("Attack", "attack_stand"), ("In the air", "airwalk"), ("Crouch", "crouch"), ("Crouch and walk", "crouchwalk")]
OTHERS = [
    ("Stunned", "primary_stun_middle"), ("Lost the round", "stand_loser"), ("Dies", "dieviolent"), ("Laugh", "taunt_laugh"),
    ("Taunt, primary", "taunt01"), ("Taunt, secondary", "taunt02|taunt05"), ("Taunt, melee", "taunt03"),
]


JIGGLE = 5  # the kind of bone that swings, such as a chain on a weapon


class Mdl:
    def __init__(self, data):
        self.d = data

    def i(self, p):
        return struct.unpack_from("<i", self.d, p)[0]

    def h(self, p):
        return struct.unpack_from("<h", self.d, p)[0]

    def s(self, p):
        return self.d[p:self.d.index(b"\0", p)]


class Out:
    """A new file, where names are added at the end and then pointed to"""
    def __init__(self):
        self.d, self.names = bytearray(), []

    def add(self, data):
        self.d += b"\0" * (-len(self.d) % 4)
        self.d += data
        return len(self.d) - len(data)

    def set(self, p, value, kind="<i"):
        struct.pack_into(kind, self.d, p, value)

    def name(self, at, base, text):
        self.names.append((at, base, bytes(text)))

    def done(self):
        where = {}
        for at, base, text in self.names:
            if text not in where:
                where[text] = len(self.d)
                self.d += text + b"\0"
            self.set(at, where[text] - base)
        self.set(76, len(self.d))
        return bytes(self.d)


def start(m, bones=True):
    """Header and bones. Every other list starts empty"""
    o = Out()
    o.add(m.d[:408])
    for p in range(156, 408, 4):
        o.set(p, 0)
    count, first = m.i(156), m.i(160)
    at = o.add(m.d[first:first + 216 * count])
    o.set(156, count)
    o.set(160, at)
    for n in range(count):
        p, q = first + n * 216, at + n * 216
        o.name(q, q, m.s(p + m.i(p)))
        loose = m.i(p + 164) == JIGGLE and m.d[p + m.i(p + 168):p + m.i(p + 168) + 140]
        for gone in (164, 168, 172, 176):  # physics, procedural bones and surface
            o.set(q + gone, 0)
        if loose:
            o.set(q + 164, JIGGLE)
            o.set(q + 168, o.add(loose) - q)
    return o


def track_end(m, p, frames, bones):
    """Where the numbers of one block of frames stop"""
    end = p + 4
    while True:
        bone, flags, following = m.d[p], m.d[p + 1], m.h(p + 2)
        if bone == 255 or bone >= bones:
            return max(end, p + 4)
        q = p + 4
        for size, raw in ((6, flags & 2), (8, flags & 32)):
            q += size if raw else 0
        for curves in ((flags & 8) and not flags & 34, (flags & 4) and not flags & 1):
            if curves:
                for c in range(3):
                    offset = m.h(q + c * 2)
                    if offset:
                        r, done = q + offset, 0
                        while done < frames and m.d[r + 1]:
                            done += m.d[r + 1]
                            r += (m.d[r] + 1) * 2
                        end = max(end, r)
                q += 6
        end = max(end, q + (6 if flags & 1 else 0))
        if not following:
            return end
        p += following


# What the page calls the groups of all other animations, and what the game's name for one of them looks like
GROUPS = [
    ("Voice commands", "act_mp_gesture_vc"), ("Karts", "act_kart|vehicle"), ("PASS Time", ".*passtime"), ("Reload", "act_mp_reload|reload"),
    ("Attack", "act_mp_(attack|throw|falling_stomp)|act_grapple"), ("Move", "act_mp_(stand|run|walk|crouch|swim|jump|airwalk|doublejump|deployed)"),
    ("Other", "act_|.*(death|selectionmenu|stun_)|die|ragdoll"),
]
PARTS = "ragdollspawn|ragdoll|test|user_ref|a_.*|s_swimalign.*|layer_.*|.*pose_.*|.*_startpose|broom_look_anim|.*_layer"  # these only help other animations
# Words of the game's names, and what people call them
WORDS = [
    ("allclass", "all classes"), ("(?<=[a-z]{2})(?=[0-9])", " "), ("gesture_flinch_chest", "flinch"), ("gesture_vc_", ""), ("fingerpoint", "point"), ("handmouth", "shout"), ("fistpump", "fist pump"),
    ("thumbsup", "thumbs up"), ("airwalk", "in the air"), ("crouchwalk", "crouch and walk"), ("loserstate|loser", "lost the round"), ("winnerstate", "won the round"), ("cyoa_pda", "contracker"),
    ("passtime", "PASS Time"), ("highfive|high_five", "high five"), ("brutallegend", "Brutal Legend"), ("dosido", "do-si-do"), ("^rps", "RPS"), ("^(taunt )0", r"\1"),
]


def ahead(m, p, name, wide, tall):
    """The place in the grid of a sequence that looks straight ahead and runs forward. js/anim.js does the same for models that people open"""
    runs, sides = re.search("^(?!.*aimmatrix).*(run|walk|swim|move)", name, re.I), []
    for n, size in enumerate((wide, tall)):
        of, (first, last) = m.i(p + 76 + n * 4), (struct.unpack_from("<f", m.d, p + o + n * 4)[0] for o in (84, 92))
        at = m.i(304) + of * 20
        sides.append((size, first, last, m.s(at + m.i(at)).decode("latin1").lower() if 0 <= of < m.i(300) else ""))
    if runs and "move_x" not in [s[3] for s in sides]:
        return wide - 1, (tall - 1) // 2
    return [min(size - 1, max(0, int(((1 if runs and of == "move_x" else 0) - first) / (last - first) * (size - 1) + .5))) if size > 1 and of and first != last else (size - 1) // 2 for size, first, last, of in sides]


def moving(m, seq, anim, depth=0):
    """Whether any bone moves during a sequence or one of its layers"""
    p = m.i(192) + seq * 212
    a, bones = anim(p), m.i(156)
    frames, length = m.i(a + 16), m.i(a + 84)
    blocks = [a + m.i(a + m.i(a + 80) + j * 8 + 4) for j in range(frames // length + 1)] if length else [a + m.i(a + 56)]
    for b in blocks if frames > 1 else []:
        while m.d[b] != 255 and m.d[b] < bones:
            if m.d[b + 1] & 12:
                return True
            if not m.h(b + 2):
                break
            b += m.h(b + 2)
    return depth < 4 and any(moving(m, m.h(p + m.i(p + 152) + k * 24), anim, depth + 1) for k in range(m.i(p + 148)))


def all_names(name, acts, flags, frames, taken):
    """The animations that the lists above leave out: [(number, label, group)]"""
    more, used = [], {label.lower().replace(",", "") for label in taken.values()}
    for n, act in enumerate(acts):
        if n in taken or flags[n] & 1024 or frames[n] < 2 or (not act and re.fullmatch(PARTS, name[n], re.I)):
            continue
        group = next((g for g, pattern in GROUPS if re.match(pattern, act or name[n], re.I)), "Taunt")
        label = re.sub("^act_(mp_)?(gesture_vc_)?", "", act) if act and acts.count(act) == 1 else re.sub("^(taunt_?(?=[a-z])|a_)", "", name[n], flags=re.I)
        label = re.sub("(?<=[a-z])(?=[A-Z])", "_", label).lower()
        label = re.sub(f"_({'|'.join(CLASSES)}|demoman)(?=_|$)", "", label)
        for word, better in WORDS:
            label = re.sub(word, better, label)
        label = label.replace("_", " ").strip()
        label = label[0].upper() + label[1:]
        while label.lower() in used:
            label += " 2"
        used.add(label.lower())
        more.append((n, label, group))
    return more


def pack_animations(data, everything=False):
    """The most used animations. With everything, returns all of them and {group: [labels]}"""
    m = Mdl(data)
    count, seqs, anims, bones = m.i(188), m.i(192), m.i(184), m.i(156)
    name = [m.s(seqs + n * 212 + m.i(seqs + n * 212 + 4)).decode("latin1") for n in range(count)]
    acts = [m.s(seqs + n * 212 + m.i(seqs + n * 212 + 8)).decode("latin1").lower() for n in range(count)]
    keep = []
    for kind in KINDS:
        for label, act in MOVES:
            # Two weapons of the Soldier only attack in another way
            also = f"act_mp_{act}_primary_alt" if kind == "primary2" else None
            hit = next((n for n in range(count) if acts[n] in (f"act_mp_{act}_{kind}", also)), None)
            if hit is not None:
                keep.append((hit, f"{label}, {kind}"))
    for label, pattern in OTHERS:
        for one in pattern.split("|"):
            hit = next((n for n in range(count) if re.fullmatch(one, name[n], re.I)), None)
            if hit is not None:
                keep.append((hit, label))
                break
        else:
            if not everything:
                print("  no", label)
    groups = {}
    if everything:
        def place(p):
            wide, tall = max(1, m.i(p + 68)), max(1, m.i(p + 72))
            x, y = ahead(m, p, m.s(p + m.i(p + 4)).decode("latin1"), wide, tall)
            return anims + 100 * m.h(p + m.i(p + 60) + (y * wide + x) * 2)
        flag = [m.i(seqs + n * 212 + 12) for n in range(count)]
        # One that only adds to another animation, and doesn't move, shows nothing
        frames = [m.i(place(seqs + n * 212) + 16) if not flag[n] & 4 or moving(m, n, place) else 0 for n in range(count)]
        more = all_names(name, acts, flag, frames, dict(keep))
        first = dict((label, "Move") for label, _ in MOVES) | {"Attack": "Attack", "Taunt": "Taunt", "Laugh": "Taunt"}
        for label, group in [(label, first.get(label.split(", ")[0], "Other")) for _, label in keep] + [(label, group) for _, label, group in more]:
            groups.setdefault(group, []).append(label)
        keep += [(n, label) for n, label, _ in more]
    numbers = [n for n, _ in keep]
    for n in numbers:  # and the layers they use
        p = seqs + n * 212
        for k in range(m.i(p + 148)):
            layer = m.h(p + m.i(p + 152) + k * 24)
            if layer not in numbers:
                numbers.append(layer)
    labels = dict(keep)

    o = start(m)
    new_seqs = o.add(b"".join(m.d[seqs + n * 212:seqs + n * 212 + 212] for n in numbers))
    o.set(188, len(numbers))
    o.set(192, new_seqs)
    new_anims = o.add(bytes(100 * len(numbers)))
    o.set(180, len(numbers))
    o.set(184, new_anims)
    for k, n in enumerate(numbers):
        p, q = seqs + n * 212, new_seqs + k * 212
        o.set(q, 0)
        o.name(q + 4, q, labels.get(n, name[n]).encode())
        o.name(q + 8, q, m.s(p + m.i(p + 8)))
        if n not in labels:
            o.set(q + 12, m.i(p + 12) | 1024)
        wide, tall = max(1, m.i(p + 68)), max(1, m.i(p + 72))
        x, y = ahead(m, p, name[n], wide, tall)
        anim = anims + 100 * m.h(p + m.i(p + 60) + (y * wide + x) * 2)
        for gone in range(20, 32, 4):
            o.set(q + gone, 0)
        for field in (56, 68, 72):
            o.set(q + field, 1)
        for gone in (64, 144, 148, 160, 164, 168, 172, 176, 180):
            o.set(q + gone, 0)
        o.set(q + 60, o.add(struct.pack("<hh", k, 0)) - q)
        o.set(q + 156, o.add(m.d[p + m.i(p + 156):p + m.i(p + 156) + 4 * bones]) - q)
        layers = [bytearray(m.d[a:a + 24]) for a in (p + m.i(p + 152) + j * 24 for j in range(m.i(p + 148))) if m.h(a) in numbers]
        for layer in layers:
            struct.pack_into("<h", layer, 0, numbers.index(struct.unpack_from("<h", layer)[0]))
        if layers:
            o.set(q + 152, o.add(b"".join(map(bytes, layers))) - q)
            o.set(q + 148, len(layers))

        a, frames, length = new_anims + k * 100, m.i(anim + 16), m.i(anim + 84)
        o.d[a:a + 100] = m.d[anim:anim + 100]
        for gone in range(20, 100, 4):
            o.set(a + gone, 0)
        o.set(a, 0)
        o.set(a + 4, 0)
        if length:
            table = anim + m.i(anim + 80)
            sections = frames // length + 2
            at = o.add(bytes(8 * sections))
            o.set(a + 80, at - a)
            o.set(a + 84, length)
            for j in range(sections):
                if m.i(table + j * 8):
                    raise ValueError("frames in an .ani file")
                b = anim + m.i(table + j * 8 + 4)
                o.set(at + j * 8 + 4, o.add(m.d[b:track_end(m, b, length, bones)]) - a)
        else:
            b = anim + m.i(anim + 56)
            o.set(a + 56, o.add(m.d[b:track_end(m, b, frames, bones)]) - a)
    return (o.done(), groups) if everything else o.done()


def write_all(name, path, data, new_path=None):
    """Packs all animations of a file. Returns what the page needs to list and find them"""
    packed, groups = pack_animations(data, True)
    write(f"{name}.bin", [(new_path or path, packed)])
    return {"pack": name, "file": new_path or path, "groups": groups}


def slim_mdl(m):
    """Bones, materials, skins and meshes"""
    o = start(m)
    at = o.add(m.d[m.i(208):m.i(208) + 64 * m.i(204)])
    o.set(204, m.i(204))
    o.set(208, at)
    materials = [m.s(m.i(208) + n * 64 + m.i(m.i(208) + n * 64)) for n in range(m.i(204))]
    for n, text in enumerate(materials):
        o.name(at + n * 64, at + n * 64, text)
    paths = [m.s(m.i(m.i(216) + n * 4)) for n in range(m.i(212))]
    at = o.add(bytes(4 * len(paths)))
    o.set(212, len(paths))
    o.set(216, at)
    for n, text in enumerate(paths):
        o.name(at + n * 4, 0, text)
    refs, families = m.i(220), m.i(224)
    o.set(228, o.add(m.d[m.i(228):m.i(228) + refs * families * 2]))
    o.set(220, refs)
    o.set(224, families)
    includes = [m.s(p + m.i(p + 4)) for p in (m.i(340) + n * 8 for n in range(m.i(336)))]
    at = o.add(bytes(8 * len(includes)))
    o.set(336, len(includes))
    o.set(340, at)
    for n, text in enumerate(includes):
        o.name(at + n * 8 + 4, at + n * 8, text)

    first, count = m.i(236), m.i(232)
    parts = o.add(m.d[first:first + 16 * count])
    o.set(232, count)
    o.set(236, parts)
    for b in range(count):
        p, q = first + b * 16, parts + b * 16
        o.name(q, q, m.s(p + m.i(p)))
        models = p + m.i(p + 12)
        new = o.add(m.d[models:models + 148 * m.i(p + 4)])
        o.set(q + 12, new - q)
        for k in range(m.i(p + 4)):
            r, t = models + k * 148, new + k * 148
            meshes = r + m.i(r + 76)
            o.set(t + 76, o.add(m.d[meshes:meshes + 116 * m.i(r + 72)]) - t)
            eyes = r + m.i(r + 104)
            for gone in (88, 92, 96, 100, 104, 108):
                o.set(t + gone, 0)
            if m.i(r + 100):
                at = o.add(m.d[eyes:eyes + 172 * m.i(r + 100)])
                o.set(t + 100, m.i(r + 100))
                o.set(t + 104, at - t)
                for e in range(m.i(r + 100)):
                    o.name(at + e * 172, at + e * 172, b"")
    return o.done()


def slim_vvd(d):
    """Only the vertices of the most detailed version"""
    fixups, table, start_at = struct.unpack_from("<iii", d, 48)
    count = struct.unpack_from("<i", d, 16)[0]
    ranges = [struct.unpack_from("<iii", d, table + n * 12)[1:] for n in range(fixups)] or [(0, count)]
    vertices = b"".join(d[start_at + a * 48:start_at + (a + n) * 48] for a, n in ranges)
    n = len(vertices) // 48
    return d[:12] + struct.pack("<i8i4i", 1, *[n] * 8, 0, 64, 64, 64 + len(vertices)) + vertices


def slim_vtx(d):
    """One plain list of triangles for every mesh"""
    i = lambda p: struct.unpack_from("<i", d, p)[0]
    u = lambda p: struct.unpack_from("<H", d, p)[0]
    o = bytearray(d[:36])
    parts = i(28)
    struct.pack_into("<iii", o, 20, 1, 0, parts)
    struct.pack_into("<i", o, 32, 36)
    o += bytes(8 * parts)

    def table(at, count, size, base=None):
        struct.pack_into("<ii", o, at, count, len(o) - (at if base is None else base) if count else 0)
        first = len(o)
        o.extend(bytes(size * count))
        return first

    for b in range(parts):
        p = i(32) + b * 8
        models = table(36 + b * 8, i(p), 8)
        for k in range(i(p)):
            q = p + i(p + 4) + k * 8
            if not i(q):
                continue
            lod = q + i(q + 4)
            new_lod = table(models + k * 8, 1, 12)
            meshes = table(new_lod, i(lod), 9)
            for j in range(i(lod)):
                mesh, triangles = lod + i(lod + 4) + j * 9, []
                for g in range(i(mesh)):
                    s = mesh + i(mesh + 4) + g * 25
                    verts, indices = s + i(s + 4), s + i(s + 12)
                    at = lambda n: u(verts + u(indices + n * 2) * 9 + 4)
                    for t in range(i(s + 16)):
                        strip = s + i(s + 20) + t * 27
                        amount, first = i(strip), i(strip + 4)
                        if d[strip + 18] & 2:
                            for n in range(amount - 2):
                                triangles += [at(first + n), at(first + n + 1 + (n & 1)), at(first + n + 2 - (n & 1))]
                        else:
                            triangles += [at(first + n) for n in range(amount)]
                if not triangles:
                    continue
                used = sorted(set(triangles))
                number = {v: n for n, v in enumerate(used)}
                group = table(meshes + j * 9, 1, 25)
                verts = table(group, len(used), 9)
                for n, v in enumerate(used):
                    struct.pack_into("<H", o, verts + n * 9 + 4, v)
                indices = table(group + 8, len(triangles), 2, group)
                struct.pack_into(f"<{len(triangles)}H", o, indices, *[number[v] for v in triangles])
                strip = table(group + 16, 1, 27, group)
                struct.pack_into("<iiii", o, strip, len(triangles), 0, len(used), 0)
                o[strip + 18] = 1
    return bytes(o)


def picture(vtf, size, alpha=False, quality=80):
    """The largest version of a .vtf texture as WebP. alpha can also be the channels to keep, such as A"""
    if vtf[:4] == b"RIFF":  # already made smaller
        return vtf
    header, width, height = struct.unpack_from("<I", vtf, 12)[0], *struct.unpack_from("<HH", vtf, 16)
    kind, mips = struct.unpack_from("<i", vtf, 52)[0], vtf[56]
    codec = {13: b"DXT1", 14: b"DXT3", 15: b"DXT5", 20: b"DXT1"}.get(kind)
    plain = {0: ("RGBA", "ABGR", 4), 12: ("RGBA", "BGRA", 4), 2: ("RGB", "RGB", 3), 3: ("RGB", "BGR", 3), 16: ("RGB", "BGRX", 4)}.get(kind)
    length = lambda w, h: max(1, (w + 3) // 4) * max(1, (h + 3) // 4) * (8 if codec == b"DXT1" else 16) if codec else w * h * plain[2]
    data = vtf[len(vtf) - length(width, height):]  # the largest comes last
    if codec:
        dds = struct.pack("<4sIIIIIII44xII4s20xI16x", b"DDS ", 124, 0x81007, height, width, len(data), 0, 1, 32, 4, codec, 0x1000)
        image = Image.open(io.BytesIO(dds + data)).convert("RGBA")
    else:
        image = Image.frombytes(plain[0], (width, height), data, "raw", plain[1]).convert("RGBA")
    image = Image.merge("RGB", [image.getchannel(c) for c in (alpha * 3)[:3]]) if isinstance(alpha, str) else image if alpha else image.convert("RGB")
    image.thumbnail((size, size), Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, "WEBP", quality=quality, method=6)
    return out.getvalue()


# How a material shines. $phongmask is only of this site: a small picture of the parts that shine, which TF2 keeps in the
# transparency of another texture. The small $phongexponenttexture has its transparency, for the edges, in the blue channel
SHINE = ("$phongexponent", "$phongboost", "$phongfresnelranges", "$phongtint", "$phongexponentfactor", "$invertphongmask", "$phongalbedotint", "$rimlight", "$rimlightexponent", "$rimlightboost", "$rimmask")


def shine(text, read):
    """The settings for the shine of a material, and its small pictures as [path, data] pairs.
    With the small textures of the site instead of those of TF2, FOLDER has these pictures already, as <texture>_shine.vtf"""
    pick = lambda key: next((a or b for a, b in re.findall(rf'^\s*"?\{key}"?\s+(?:"([^"\n]*)"|(\S+))', text, re.I | re.M)), "").strip()
    tidy = lambda path: re.sub(r"\.vtf$", "", path.replace("\\", "/").replace("//", "/").lower())
    if pick("$phong") != "1":
        return {}, []
    keep, files = {"$phong": "1", **{k: pick(k) for k in SHINE if pick(k)}}, []

    def part(path, channels):
        """Channels of a texture as a small picture"""
        ready, vtf = read(f"materials/{path}_shine.vtf"), read(f"materials/{path}.vtf")
        if ready is None and (vtf is None or vtf[:4] == b"RIFF"):
            print("  no shine", path)
            return None
        return ready or picture(vtf, 256, channels, 60)

    mask = tidy(pick("$basetexture") if pick("$basemapalphaphongmask") == "1" else pick("$bumpmap"))
    if mask:
        data = part(mask, "A")
        if data is None:
            return {}, []
        low, high = Image.open(io.BytesIO(data)).convert("L").getextrema()
        if high < 8:  # only the edges shine
            if not re.match(r"[1-9]", pick("$rimlight")):
                return {}, []
            keep["$phongboost"] = "0"
        elif low < 248:  # otherwise everything shines
            keep["$phongmask"] = f"{mask}_shine"
            files.append((f"materials/{mask}_shine.vtf", data))
    power = tidy(pick("$phongexponenttexture"))
    if power and (not pick("$phongexponent") or pick("$rimmask") == "1"):
        data = part(power, "RGA")
        if data:
            keep["$phongexponenttexture"] = f"{power}_shine"
            files.append((f"materials/{power}_shine.vtf", data))
    return keep, files


def shown(m):
    """The numbers of the materials that a model shows on RED and BLU. The others are for the gold weapons and the like"""
    d, i = m.d, m.i
    refs = [struct.unpack_from(f"<{i(220)}h", d, i(228) + n * i(220) * 2) for n in range(min(2, i(224)))]
    parts = [i(236) + n * 16 for n in range(i(232))]
    models = [p + i(p + 12) for p in parts if i(p + 4)]
    meshes = [q + i(q + 76) + n * 116 for q in models for n in range(i(q + 72))]
    return {row[i(r)] for r in meshes for row in refs}


def pack_model(folder, path, size, skip=r"(?!)", shines=True):
    """A model with its textures, as [path, data] pairs. skip is for the names of materials that it doesn't show"""
    read = lambda p: next((f.read_bytes() for f in [folder / p.lower().replace("//", "/")] if f.exists()), None)
    m, stem = Mdl(read(path)), path[:-4]
    files = [(path, slim_mdl(m)), (f"{stem}.vvd", slim_vvd(read(f"{stem}.vvd"))), (f"{stem}.dx90.vtx", slim_vtx(read(f"{stem}.dx90.vtx")))]
    names = [m.s(m.i(208) + n * 64 + m.i(m.i(208) + n * 64)).decode("latin1").replace("\\", "/") for n in range(m.i(204))]
    paths = [m.s(m.i(m.i(216) + n * 4)).decode("latin1").replace("\\", "/") for n in range(m.i(212))] or [""]
    seen = shown(m)
    return files + pack_materials(read, [name for n, name in enumerate(names) if n in seen or not re.search(skip, name, re.I)], paths, size, shines)


def pack_materials(read, names, paths, size, shines=True):
    """Materials with their textures. names are looked up in every folder of paths"""
    files, done = [], set()
    for name in names:
        for where in paths:
            f = f"materials/{where}/{name}.vmt".lower().replace("//", "/")
            vmt = read(f)
            if vmt is None:
                continue
            if f in done:
                break
            text = vmt.decode("latin1")
            pick = lambda key: (re.search(rf'^\s*"?\{key}"?\s+"?([^"\s]+)', text, re.I | re.M) or [None, None])[1]
            keep = {k: pick(k) for k in ("$basetexture", "$alphatest", "$alphatestreference", "$translucent", "$additive", "$nocull", "$no_draw") if pick(k)}
            eye = pick("$iris")
            if re.match(r'\s*"?refract\b', text, re.I):
                keep = {"$no_draw": "1"}  # glass, which only bends what is behind it
            if eye:
                color = re.search(r'^\s*"?\$ambientocclcolor"?\s+"(\[[^"]*\])"', text, re.I | re.M)
                keep = {k: v for k, v in (("$iris", eye), ("$ambientoccltexture", pick("$ambientoccltexture")), ("$ambientocclcolor", color and color[1]), ("$dilation", pick("$dilation"))) if v}
            glow, masks = shine(text, read) if shines and not eye else ({}, [])
            keep.update(glow)
            done.add(f)
            files.append((f, (("EyeRefract" if eye else "VertexLitGeneric") + "\n{\n" + "".join(f'"{k}" "{v}"\n' for k, v in keep.items()) + "}\n").encode()))
            for used in [v for k, v in keep.items() if v and k in ("$basetexture", "$iris", "$ambientoccltexture")] or [""]:
                texture = (re.sub(r"\.(vtf|psd|tga)$", "", "materials/" + used.replace("\\", "/").lower()) + ".vtf").replace("//", "/")
                vtf = read(texture)
                if vtf and texture not in done:
                    done.add(texture)
                    files.append((texture, picture(vtf, size, "$alphatest" in keep or "$translucent" in keep)))
            files += [(p, data) for p, data in masks if p not in done]
            done.update(p for p, _ in masks)
            break
        else:
            print("  no material", name)
    return files


def sound_names(folder):
    """The names that TF2 has for sounds, such as Halloween.HeadlessBossBoo, each with the first file that it plays"""
    listed = {path for group in json.loads((OUT / "sounds.json").read_text()) for path in group}
    names = {}
    for file in sorted((folder / "scripts").glob("game_sounds*.txt")):
        if re.search("phonemes|manifest", file.name):
            continue
        depth, name = 0, ""
        for m in re.finditer(r'"([^"]*)"|([{}])|([^\s"{}]+)', re.sub(r"//[^\n]*", "", file.read_text("latin1"))):
            word = m[1] if m[1] is not None else m[3]
            if m[2]:
                depth += 1 if m[2] == "{" else -1
            elif not depth:
                name = word.lower()
                names.setdefault(name, None)
            elif not names[name]:
                path = re.sub(r"^\W+", "", word.replace("\\", "/").lower())
                names[name] = path if path in listed else None
    (OUT / "sound-names.bin").write_bytes(zlib.compress(json.dumps(names, separators=(",", ":")).encode(), 9))


def bosses(folder):
    """Materials that the bosses in ff2ot/ borrow from TF2, and that no class has"""
    read = lambda p: (folder / p).read_bytes() if (folder / p).exists() else None
    return pack_materials(read, ["bots/headless_hatman/headless_hatman", "bots/headless_hatman/hhh_pumpkin", "weapons/c_items/pumpkin_axe", "weapons/c_items/c_arrow"], ["models"], 512)


def skeleton(m):
    """Everything of a class model but its shape: bones, hitboxes, attachments and moves.
    A model that a person drops in gets these from js/convert, so this one has to work in the game. All of it stays where it
    is in the file. Only the shape in the middle is cut out, and what points past the cut is moved along"""
    i = m.i
    poses = i(304) + 20 * i(300)
    cut, end = -(-poses // 16) * 16, i(340)  # the list of included models comes right after the shape
    gone = (end - cut) // 16 * 16
    d = bytearray(m.d[:cut] + m.d[cut + gone:])

    def fix(field, base):
        """field holds a place in the file, counted from base"""
        rel = i(field)
        if not rel:
            return
        target = base + rel
        if cut <= target < cut + gone:
            raise ValueError(f"{field} points into the shape")
        new = lambda p: p - gone if p >= cut else p
        struct.pack_into("<i", d, new(field), new(target) - new(base))

    def rows(count, first, size, fields):
        for p in (first + n * size for n in range(count)):
            for field in fields:
                fix(p + field, p)

    each = lambda count, first, size: [first + n * size for n in range(count)]
    rows(i(156), i(160), 216, (0, 168, 176))
    for p in each(i(172), i(176), 12):
        rows(i(p + 4), p + i(p + 8), 68, (32,))
        fix(p, p)
        fix(p + 8, p)
    rows(i(180), i(184), 100, (4, 24, 56, 64, 76, 80))
    for p in each(i(188), i(192), 212):
        rows(i(p + 24), p + i(p + 28), 80, (76,))
        for field in (4, 8, 28, 60, 64, 152, 156, 160, 168, 172):
            fix(p + field, p)
    rows(i(240), i(244), 92, (0,))
    rows(i(284), i(288), 16, (0, 12))
    rows(i(300), i(304), 20, (0,))
    rows(i(336), i(340), 8, (0, 4))
    more = i(400)
    fix(more + 4, 0)
    fix(more + 16, more)
    for field in (308, 312, 340, 348, 364, 400):
        fix(field, 0)
    put = lambda p, v: struct.pack_into("<i", d, p, v)
    for p in (204, 208, 212, 216, 220, 224, 228, 232, 236, 260, 264, 268, 272, 276, 280, 384, 388, more + 20, more + 24, more + 28):
        put(p, 0)  # materials, shapes, faces and the second name
    put(76, len(d))
    return bytes(d)


def write(name, files):
    out = OUT / name
    out.parent.mkdir(parents=True, exist_ok=True)
    head = json.dumps([[f, len(d)] for f, d in files], separators=(",", ":")).encode() + b"\n"
    out.write_bytes(zlib.compress(head + b"".join(d for _, d in files), 9))
    print(f"{out.stat().st_size / 1000:8.0f} KB  {name}")
    return out.stat().st_size


def weapons(folder):
    """One pack for every weapon model, and a list of the weapons: [item number, name, class, slot, model, kind]"""
    models = {}
    listed = json.loads((folder / "weapons.json").read_text())
    # A Demoman and a Soldier hold another Half-Zatoichi
    both = [f"models/workshop_partner/weapons/c_models/c_shogun_katana/c_shogun_katana{end}.mdl" for end in ("", "_soldier")]
    for path in [w["model"] for w in listed] + both:
        if path and path not in models:
            models[path] = f"weapons/{Path(path).stem}.bin"
            write(models[path], pack_model(folder, path, 256, "invun|zombie|gold|australium|festive"))
    rows = [[w["index"], w["name"], w["cls"], w["slot"], w["model"], w["set"]] for w in listed]
    (OUT / "weapons.json").write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n]\n")


def key_values(text):
    """Valve's text format as dictionaries, with every key in small letters"""
    words = re.finditer(r'//[^\n]*|"([^"]*)"|([{}])|([^\s{}"]+)', text)
    stack, key = [{}], None
    for w in words:
        if w[2] == "{":
            stack.append(stack[-1].setdefault(key, {}))
            key = None
        elif w[2] == "}":
            stack.pop()
        elif w[1] is not None or w[3]:
            word = w[1] if w[1] is not None else w[3]
            if key is None:
                key = word.lower()
            elif word.startswith("[$"):  # only for other systems
                continue
            else:
                stack[-1][key] = word
                key = None
    return stack[0]


def merge(old, new):
    for k, v in new.items():
        old[k] = merge(dict(old.get(k) if isinstance(old.get(k), dict) else {}), v) if isinstance(v, dict) else v
    return old


# What the game does with the attributes of a weapon that change how fast it moves in first person
SPEEDS = {"mult_postfiredelay": "fire", "mult_reload_time": "reload", "mult_reload_time_hidden": "reload", "fast_reload": "reload",
          "mult_deploy_time": "draw", "mult_single_wep_deploy_time": "draw", "mult_clipsize": "clip", "wrench_builds_minisentry": "gunslinger", "is_a_sword": "sword",
          "stickybomb_charge_rate": "charge", "grenade_launcher_mortar_mode": "mortar"}
# The model of the hands, and where the site gets them
HANDS = {**{c: f"models/weapons/c_models/c_{c}_arms.mdl" for c in CLASSES}, "gunslinger": "models/weapons/c_models/c_engineer_gunslinger.mdl"}


def first_person(folder):
    """The hands of every class with everything they do, and first-person.json: how the weapons of the site use them.
    FOLDER/scripts has items_game.txt and the decrypted tf_weapon_*.txt files"""
    for name, path in HANDS.items():
        moves = f"models/weapons/c_models/c_{'engineer' if name == 'gunslinger' else name}_animations.mdl"
        write(f"hands/{name}.bin", pack_model(folder, path, 512, "invun|zombie|gold|ice_") + ([(moves, (folder / moves).read_bytes())] if name != "gunslinger" else []))

    game = key_values((folder / "scripts/items_game.txt").read_text("utf-8", "replace"))["items_game"]

    def whole(item):
        out = {}
        for prefab in item.get("prefab", "").split():
            merge(out, whole(game["prefabs"].get(prefab.lower(), {})))
        return merge(out, item)

    speeds, names = {}, {}
    for number, a in game["attributes"].items():
        if a.get("attribute_class") in SPEEDS:
            speeds[number] = SPEEDS[a["attribute_class"]]
            names[a["name"].lower()] = number
    items = {}
    for row in json.loads((OUT / "weapons.json").read_text()):
        item, one = whole(game["items"][str(row[0])]), {}
        if item.get("anim_slot"):
            one["role"] = item["anim_slot"].lower()
        looks = [item.get(k) or {} for k in ("visuals", "visuals_red", "visuals_blu")]
        acts = {a: b.upper() for v in looks for a, b in (v.get("animation_replacement") or {}).items() if not a.startswith("act_mp_")}
        if acts:
            one["acts"] = {a.upper(): b for a, b in acts.items()}
        style = (looks[0].get("styles") or {}).get("0") or {}
        skin = [style.get(f"v_skin_{t}", style.get(f"skin_{t}", look.get("skin", looks[0].get("skin")))) for t, look in (("red", looks[1]), ("blu", looks[2]))]
        if None not in skin:
            one["skin"] = [int(s) for s in skin]
        if item.get("flip_viewmodel") == "1":
            one["flip"] = 1
        if isinstance(item.get("model_player_per_class"), dict):
            one["models"] = {k.replace("demoman", "demo"): v for k, v in item["model_player_per_class"].items()}
        if "1" not in (item.get("attach_to_hands"), item.get("attach_to_hands_vm_only")):
            one["none"] = 1
        slots = {k.replace("demoman", "demo"): v for k, v in (item.get("used_by_classes") or {}).items() if v not in ("0", "1")}
        if slots:
            one["slots"] = slots
        # static_attrs has the number right after the name
        own = {k.lower(): a["value"] if isinstance(a, dict) else a for part in ("static_attrs", "attributes") for k, a in (item.get(part) or {}).items()}
        given = {speeds[names[k]]: float(v) for k, v in own.items() if k in names}
        if given:
            one["speeds"] = given
        items[row[0]] = one
    classes = {}
    for file in sorted((folder / "scripts").glob("tf_weapon_*.txt")):
        d = next(iter(key_values(file.read_text("latin1")).values()))
        numbers = {short: float(d[long].rstrip("f")) for short, long in (("delay", "timefiredelay"), ("idle", "timeidle"), ("empty", "timeidleempty"), ("reload", "timereload"), ("clip", "clip_size")) if d.get(long)}
        classes[file.stem] = {"role": d.get("weapontype", "primary").lower(), **numbers, **({"teams": 1} if d.get("hasteamskins_viewmodel") == "1" else {})}
    lines = lambda d: "{\n" + ",\n".join(f"{json.dumps(str(k))}:{json.dumps(v, separators=(',', ':'))}" for k, v in d.items()) + "\n}"
    (OUT / "first-person.json").write_text(f'{{"items":{lines(items)},\n"classes":{lines(classes)},\n"speeds":{lines(speeds)},\n"names":{lines(names)}}}\n')


def sounds(folder):
    """Sounds in groups of about 200 KB, neighbours together. FOLDER/sounds has a small mp3 for every sound: NAME.wav.mp3,
    made with ffmpeg -vn -map_metadata -1 -ac 1 -ar 22050 -b:a 24k -write_xing 0 -id3v2_version 0"""
    groups, size = [[]], 0
    for file in sorted((folder / "sounds").rglob("*.mp3"), key=lambda p: p.as_posix()):
        if not file.name.endswith((".wav.mp3", ".mp3.mp3")):
            continue
        if size > 200_000:
            groups.append([])
            size = 0
        groups[-1].append((file.relative_to(folder / "sounds").as_posix()[:-4], file.read_bytes()))
        size += file.stat().st_size
    for n, group in enumerate(groups):
        write(f"sounds/{n}.bin", group)
    lists = [[path.removeprefix("sound/") for path, _ in group] for group in groups]
    (OUT / "sounds.json").write_text("[\n" + ",\n".join(json.dumps(l, separators=(",", ":")) for l in lists) + "\n]\n")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    for c in CLASSES:
        path = f"models/player/{c}_animations.mdl"
        write(f"animations/{c}.bin", [(path, pack_animations((folder / path).read_bytes()))])
        write(f"skeletons/{c}.bin", [(f"skeletons/{c}.mdl", skeleton(Mdl((folder / f"models/player/{c}.mdl").read_bytes()))), (f"skeletons/{c}.phy", (folder / f"models/player/{c}.phy").read_bytes())])
        write(f"classes/{c}.bin", pack_model(folder, f"models/player/{c}.mdl", 512, r"zombie|invun|gib|gold|ice_"))
    more = {}
    for c in CLASSES:
        path, taunts = f"models/player/{c}_animations.mdl", f"models/workshop/player/animations/{c}_workshop_animations.mdl"
        more[c] = [write_all(f"animations/{c}_all", path, (folder / path).read_bytes(), path[:-4] + "_all.mdl"), write_all(f"animations/{c}_workshop", taunts, (folder / taunts).read_bytes())]
    (OUT / "animations.json").write_text("{\n" + ",\n".join(f'"{c}":{json.dumps(l, separators=(",", ":"))}' for c, l in more.items()) + "\n}\n")
    # One bone and no moves, for weapons and other things
    write("skeletons/thing.bin", [("skeletons/thing.mdl", skeleton(Mdl((folder / "models/weapons/c_models/c_frying_pan/c_frying_pan.mdl").read_bytes())))])
    eyes = [f"materials/models/player/shared/eye-{e}.vtf" for e in ("iris-blue", "iris-brown", "iris-green", "extra")]
    write("eyes.bin", [(e, picture((folder / e).read_bytes(), 128)) for e in eyes])  # used by models that borrow them
    write("bosses.bin", bosses(folder))
    weapons(folder)
    first_person(folder)
    sounds(folder)
    sound_names(folder)
    sizes = {str(p.relative_to(OUT).with_suffix("")): p.stat().st_size for p in sorted(OUT.rglob("*.bin")) if p.parent.name != "sounds" and p.stem != "sound-names"}
    (OUT / "index.json").write_text(json.dumps({"sizes": sizes}, indent=0, separators=(",", ":")) + "\n")
