"""Bake the extended Field Drive map. Requires numpy, scipy and Pillow.

Usage: python scripts/bake-field-drive-continental.py LAND.zip NE2.tif BASE.fdmap OUTPUT_DIR
LAND.zip: Natural Earth 1:110m land; NE2.tif: Natural Earth II 1:50m shaded relief + water.
BASE.fdmap's original FDM2 state segment is preserved byte-for-byte.
"""
import argparse
import json
import math
import struct
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from scipy.spatial import Delaunay

ROOT = Path(__file__).resolve().parents[1]
HALF_X = 116
HALF_Z = 100
BOARD_OVERHANG = 1
QUANTIZATION = 250
PHI = math.pi / 180.0
N = (math.sin(29.5 * PHI) + math.sin(45.5 * PHI)) / 2.0
C = math.cos(29.5 * PHI) ** 2 + 2 * N * math.sin(29.5 * PHI)
P0 = math.sqrt(C - 2 * N * math.sin(38 * PHI)) / N


def project(coords):
    lon, lat = np.asarray(coords).T
    a = (lon + 96) * PHI * N
    p = np.sqrt(C - 2 * N * np.sin(lat * PHI)) / N
    return np.column_stack([135 * p * np.sin(a), 135 * (p * np.cos(a) - P0)])


def shape_parts(path):
    """Read only polygon coordinate parts from the downloaded Natural Earth shapefile."""
    with zipfile.ZipFile(path) as archive:
        data = archive.read("ne_110m_land.shp")
    i = 100
    while i + 8 < len(data):
        _, words = struct.unpack_from(">2i", data, i)
        contents = data[i + 8:i + 8 + words * 2]
        i += 8 + words * 2
        if struct.unpack_from("<i", contents)[0] != 5:
            continue
        parts, points = struct.unpack_from("<2i", contents, 36)
        starts = list(struct.unpack_from(f"<{parts}i", contents, 44)) + [points]
        shape = np.frombuffer(contents, "<f8", points * 2, 44 + parts * 4).reshape(-1, 2)
        for start, end in zip(starts, starts[1:]):
            coords = shape[start:end]
            if len(coords) < 4:
                continue
            if not (np.min(coords[:, 0]) < -15 and np.max(coords[:, 0]) > -175 and
                    np.min(coords[:, 1]) < 88 and np.max(coords[:, 1]) > -18):
                continue
            area = np.sum(coords[:-1, 0] * coords[1:, 1] - coords[1:, 0] * coords[:-1, 1])
            yield area, project(coords)


def clip(poly, x, z):
    def half(points, dim, edge, sign):
        output = []
        for a, b in zip(points, points[1:] + points[:1]):
            av, bv = (a[dim] - edge) * sign, (b[dim] - edge) * sign
            if av >= 0:
                output.append(a)
            if (av < 0) != (bv < 0):
                t = av / (av - bv)
                output.append([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        return output
    result = poly.tolist()
    for d, q, s in ((0, -x, 1), (0, x, -1), (1, -z, 1), (1, z, -1)):
        if not result:
            break
        result = half(result, d, q, s)
    return result


def bake_mesh(source, base, destination):
    hx, hz = HALF_X + BOARD_OVERHANG, HALF_Z + BOARD_OVERHANG
    raster_scale = 5
    box = Image.new("L", (2 * hx * raster_scale + 1, 2 * hz * raster_scale + 1))
    state = box.copy()
    world = ImageDraw.Draw(box)
    us = ImageDraw.Draw(state)

    def pixels(poly):
        return [tuple(((x + hx) * raster_scale, (z + hz) * raster_scale)) for x, z in poly]
    boundary = []
    for area, region in sorted(shape_parts(source), key=lambda item: item[0]):
        path = clip(region, hx, hz)
        if len(path) < 3:
            continue
        world.polygon(pixels(path), fill=255 if area < 0 else 0)
        for a, b in zip(path, path[1:] + path[:1]):
            count = max(1, int(math.ceil(math.dist(a, b) / 1.4)))
            for step in range(count):
                t = step / count
                boundary.append([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])])

    for ring in json.loads((ROOT / "src/components/experiments/route/atlas-outlines.json").read_text())["rings"]:
        us.polygon(pixels(ring), fill=255)

    land = np.asarray(box) > 0
    inside = np.asarray(state) > 0
    us_depth = distance_transform_edt(inside) / raster_scale
    coast_depth = distance_transform_edt(land) / raster_scale
    max_z, max_x = land.shape

    def query(image, positions):
        ix = np.clip(np.rint((positions[:, 0] + hx) * raster_scale).astype(int), 0, max_x - 1)
        iz = np.clip(np.rint((positions[:, 1] + hz) * raster_scale).astype(int), 0, max_z - 1)
        return image[iz, ix]

    rng = np.random.default_rng(66)
    x, z = np.meshgrid(np.arange(-hx, hx, 1.84), np.arange(-hz, hz, 1.84))
    interior = np.column_stack([x.ravel(), z.ravel()])
    interior += rng.uniform(-0.35, 0.35, interior.shape)
    interior = interior[
        query(land, interior) & (query(us_depth, interior) < 3.2)
        & (query(coast_depth, interior) > .36)
    ]
    points = np.unique(np.rint(np.vstack([boundary, interior]) * QUANTIZATION).astype(int), axis=0)
    points = points[(np.abs(points[:, 0]) <= hx * QUANTIZATION)
                    & (np.abs(points[:, 1]) <= hz * QUANTIZATION)]
    tris = Delaunay(points).simplices
    positions = points[tris] / QUANTIZATION
    centroid = np.mean(positions, axis=1)
    tri_edges = np.linalg.norm(positions - np.roll(positions, -1, axis=1), axis=2)
    valid = query(land, centroid) & (query(us_depth, centroid) < 3.5) & (np.max(tri_edges, axis=1) < 10)
    tris = tris[valid]
    used, compact = np.unique(tris, return_inverse=True)
    points = points[used]
    indices = compact.reshape(-1)
    assert len(points) < 65535 and len(indices) % 3 == 0
    orig = Path(base).read_bytes()
    assert orig[:4] == b"FDM2"
    n, m = struct.unpack_from("<II", orig, 4)
    orig = orig[:12 + 4 * n + 2 * m]
    assert len(orig) == 12 + 4 * n + 2 * m
    output = (orig + b"FDO1" + struct.pack("<II", len(points), len(indices)) +
              np.asarray(points, dtype="<i2").tobytes() + np.asarray(indices, dtype="<u2").tobytes())
    (destination / "continental-relief.fdmap").write_bytes(output)
    unit_tri = points[indices].reshape(-1, 3, 2) / QUANTIZATION
    a = unit_tri[:, 1] - unit_tri[:, 0]
    b = unit_tri[:, 2] - unit_tri[:, 0]
    area = np.sum(np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])) / 2.0
    print("Additional 3D terrain:", len(points), "vertices;", len(indices) // 3,
          "triangles;", round(area, 1), "square atlas units; source extent",
          (points.min(axis=0) / QUANTIZATION).tolist(), (points.max(axis=0) / QUANTIZATION).tolist())
    print("Original state segment bytes:", len(orig), "continental asset bytes:", len(output))


def bake_texture(source, destination):
    im = Image.open(source).convert("RGB")
    w, h = 2456, 2120
    px = (np.arange(w, dtype=np.float32) + .5) / w * (HALF_X * 2) - HALF_X
    pz = (np.arange(h, dtype=np.float32) + .5) / h * (HALF_Z * 2) - HALF_Z
    raw = np.asarray(im)
    data = np.empty((h, w, 3), dtype=np.float32)
    for i in range(0, h, 96):
        X, Z = np.meshgrid(px / 135, pz[i:i+96] / 135)
        rho = np.sqrt(X * X + (Z + P0) ** 2)
        lat = np.arcsin(np.clip((C - (rho * N) ** 2) / (2 * N), -1, 1)) / PHI
        lon = np.arctan2(X, Z + P0) / N / PHI - 96
        ix = ((lon + 180) % 360) / 360 * im.width
        iz = np.clip((90 - lat) / 180 * im.height, 0, im.height - 1.01)
        x, y = ix.astype(int), iz.astype(int)
        a, b = (ix - x)[..., None], (iz - y)[..., None]
        x1 = (x + 1) % im.width
        data[i:i+96] = ((raw[y, x] * (1-a) + raw[y, x1] * a) * (1-b) +
                        (raw[y+1, x] * (1-a) + raw[y+1, x1] * a) * b)
    x, z = np.meshgrid(px, pz)
    water = (data[:,:,2] > data[:,:,0] * 1.045) & (data[:,:,2] > data[:,:,1] * 1.015)
    luma = data.mean(axis=2)[..., None]
    raw = (data - luma) * 1.18 + luma
    grade = raw * np.array([.90, .835, .66], dtype=np.float32) + np.array([7, 8, 8], dtype=np.float32)
    cloud = np.sin(.38 * x + .5 * z) * np.cos(.31 * z - .44 * x) + np.sin(1.65 * x + .7 * z) * .26
    rust = np.exp(-((x + 28) / 21) ** 2 - ((z - 3) / 21) ** 2)
    grade[:,:,0] += rust * 19 + cloud * 5
    grade[:,:,1] += -rust * 9 + cloud * 4
    grade[:,:,2] += -rust * 15 + cloud * 3
    grade[water] = raw[water] * np.array([.62, .73, .86], dtype=np.float32) + np.array([7, 13, 21], dtype=np.float32)
    grade[water] += (cloud[water] * 1.7)[:, None]
    Image.fromarray(np.clip(grade, 0, 255).astype("uint8")).save(
        destination / "continental-surface.webp", quality=86, method=5)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("land")
    parser.add_argument("raster")
    parser.add_argument("base")
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=True)
    bake_mesh(args.land, args.base, args.destination)
    bake_texture(args.raster, args.destination)
