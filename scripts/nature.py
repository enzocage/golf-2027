"""Rebuild Marea's four selected CC0 collections from verified source archives.

Usage: python scripts/nature.py /path/to/zip-folder
Requires Python 3, numpy and Pillow. Never executes supplied scene scripts.
"""
import base64
import hashlib
import io
import json
from pathlib import Path
import struct
import sys
import zipfile

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "public" / "nature"
SOURCES = {
    "kenney": ("nature-kit", "fa7974a0d342bfe63c38664ba9f8ec1a4aab8ea25f099bdc56870e33588c4d9d"),
    "quaternius": ("low-poly-nature-pack-1", "92daf8b532f60ac0fb53371144d0f8e9ec2f82a2fa408effdf1a64cb8fbaee09"),
    "sjolle": ("low-poly-nature-pack-0", "a0edae65fc1b29fceb9d2b9d29821d9600ffffdc58b5a57474733bdd15246997"),
    "fabinho": ("low-poly-nature-group", "66b7f9d60f6f0d8788f8459bcdf106479d492004a6c7bef9236da5fbef673f75"),
}


def linear(rgb):
    return np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)


def palette(image, uv):
    # The source textures are flat palettes. Transfer their swatches to
    # vertices so the game needs no external images or paths from OBJ files.
    a = np.array(Image.open(io.BytesIO(image)).convert("RGB"))
    h, w, _ = a.shape
    x, y = ((np.asarray(uv) % 1) * (w, h)).astype(int).T
    return linear(a[y, x] / 255.0)


def gltf(z, name, kenney):
    path = ("Models/GLTF format/" + name + ".glb" if kenney
            else "squareishdesignassets/gltf/" + name + ".gltf")
    raw = z.read(path)
    if kenney:
        size = struct.unpack_from("<I", raw, 12)[0]
        d = json.loads(raw[20:20+size])
        buf = raw[28+size:]
    else:
        d = json.loads(raw)
        buf = base64.b64decode(d["buffers"][0]["uri"].split(",")[1])

    def view(index):
        v = d["bufferViews"][index]
        start = v.get("byteOffset", 0)
        return buf[start:start+v["byteLength"]]

    def attr(index):
        a = d["accessors"][index]
        dtype = {5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]]
        return np.frombuffer(view(a["bufferView"]), dtype, offset=a.get("byteOffset", 0)).reshape(a["count"], -1)

    for node in d["nodes"]:
        if "mesh" not in node:
            continue
        x, y, zc, w = node.get("rotation", [0, 0, 0, 1])
        vec = np.array([x, y, zc])
        for pr in d["meshes"][node["mesh"]]["primitives"]:
            ix = attr(pr["indices"]).ravel()
            ids = pr["attributes"]
            p = attr(ids["POSITION"])[ix] * node.get("scale", [1, 1, 1])
            p += 2 * np.cross(vec, np.cross(vec, p) + w*p)
            p += node.get("translation", [0, 0, 0])
            mat = d["materials"][pr["material"]]["pbrMetallicRoughness"]
            if kenney:
                rgb = linear(np.array(mat["baseColorFactor"][:3]))
                c = np.tile(rgb, (len(p), 1))
            else:
                c = palette(view(d["images"][0]["bufferView"]), attr(ids["TEXCOORD_0"])[ix])
            yield p, c


def obj(z, name, fabinho):
    if fabinho:
        path = "LowPolyNatureGroup/Object/LPNG1-Bush_01.obj"
        image = z.read("LowPolyNatureGroup/Texture/ColorMapSlom.png")
    else:
        path = "Ultimate Nature Pack - Jun 2019/OBJ/" + name + ".obj"
        mats = {}
        for line in z.read(path[:-4]+".mtl").decode().splitlines():
            if line.startswith("newmtl "):
                key = line[7:]
            if line.startswith("Kd "):
                mats[key] = list(map(float, line.split()[1:]))
    v, vt, p, colors = [], [], [], []
    selected = True
    for line in z.read(path).decode().splitlines():
        if line.startswith("o ") and fabinho:
            selected = line[2:].split("_")[0] == name
        if line.startswith("v "):
            v.append(list(map(float, line.split()[1:4])))
        if line.startswith("vt "):
            u, t = map(float, line.split()[1:3])
            vt.append([u, 1-t])
        if line.startswith("usemtl ") and not fabinho:
            color = mats[line[7:]]
        if line.startswith("f ") and selected:
            face = [ref.split("/") for ref in line.split()[1:]]
            for i in range(1, len(face)-1):
                for f in [face[0], face[i], face[i+1]]:
                    p.append(v[int(f[0])-1])
                    colors.append(vt[int(f[1])-1] if fabinho else color)
    yield np.array(p), palette(image, colors) if fabinho else np.array(colors)


def encode(source, archive, names):
    d = {"asset": {"version": "2.0", "generator": "Marea • CC0 selection"},
         "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [],
         "accessors": [], "bufferViews": []}
    buf = bytearray()

    def attr(data, code, kind, **metadata):
        raw = data.tobytes()
        idx = len(d["accessors"])
        d["bufferViews"].append({"buffer": 0, "byteOffset": len(buf), "byteLength": len(raw)})
        d["accessors"].append(dict(bufferView=idx, componentType=code, count=len(data), type=kind, **metadata))
        buf.extend(raw)
        buf.extend(bytes(-len(buf) % 4))
        return idx

    for name in sorted(names):
        parts = (gltf(archive, name, source == "kenney") if source in ("kenney", "sjolle")
                 else obj(archive, name, source == "fabinho"))
        pos, rgb = (np.concatenate(items, axis=0) for items in zip(*parts))
        assert np.isfinite(pos).all() and len(pos) and len(pos) % 3 == 0
        # Ground and centre, then equalise the longest extent for previews.
        low, high = pos.min(axis=0), pos.max(axis=0)
        pos -= [(low[0]+high[0])/2, low[1], (low[2]+high[2])/2]
        pos /= (high-low).max()
        together, ix = np.unique(np.column_stack([pos, rgb]), axis=0, return_inverse=True)
        assert len(together) < 65536
        p = together[:, :3].astype("<f4")
        colors = np.round(together[:, 3:6].clip(0, 1)*255).astype("u1")
        rgba = np.column_stack([colors, np.full(len(p), 255, dtype="u1")])
        xyz = attr(p, 5126, "VEC3", min=p.min(axis=0).tolist(), max=p.max(axis=0).tolist())
        col = attr(rgba, 5121, "VEC4", normalized=True)
        indices = attr(ix.astype("<u2").ravel(), 5123, "SCALAR")
        d["scenes"][0]["nodes"].append(len(d["nodes"]))
        d["nodes"].append({"name": name, "mesh": len(d["meshes"])})
        d["meshes"].append({"name": name, "primitives": [
            {"attributes": {"POSITION": xyz, "COLOR_0": col}, "indices": indices}]})
    d["buffers"] = [{"byteLength": len(buf)}]
    meta = json.dumps(d, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    header = struct.pack("<4sIII4s", b"glTF", 2, 28+len(meta)+len(buf), len(meta), b"JSON")
    (OUT / (source + ".glb")).write_bytes(header + meta + struct.pack("<I4s", len(buf), b"BIN\0") + buf)
    print(source, len(names), "models,", len(buf), "bytes")


if __name__ == "__main__":
    catalog = json.loads((OUT / "catalog.json").read_text())
    for source, (slug, digest) in SOURCES.items():
        path = Path(sys.argv[1]) / (slug+".zip")
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"{path} differs from the verified CC0 archive")
        with zipfile.ZipFile(path) as archive:
            names = {row["model"] for row in catalog if row["source"] == source}
            encode(source, archive, names)
