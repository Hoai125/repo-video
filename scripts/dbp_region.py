"""Cut the Indochina region out of Natural Earth (public domain) for the Điện Biên Phủ film.

usage: python3 scripts/dbp_region.py <ne_50m_admin_0_countries.geojson> <ne_50m_rivers_lake_centerlines.geojson>

Writes src/dbp/region.json: country outlines and rivers as SVG path data in km, origin at the
French command post in Điện Biên Phủ (x east, y north), same frame as the valley map.
Islands too small to see at these zooms are dropped (normal cartographic generalisation).
"""
import json
import math
import sys
from pathlib import Path

from shapely.geometry import box, shape
from shapely import transform as _transform


def transform(fn, g):
    return _transform(g, lambda a: __import__("numpy").column_stack(fn(a[:, 0], a[:, 1])))

ROOT = Path(__file__).resolve().parents[1]
LON0, LAT0 = 103.0156, 21.3869
KX = 111.32 * math.cos(math.radians(LAT0))
KY = 110.57
BBOX = box(84.0, -2.0, 126.0, 34.0)
COUNTRIES = {"VNM": "Việt Nam", "LAO": "Lào", "KHM": "Campuchia", "THA": "Thái Lan", "CHN": "Trung Quốc", "MMR": "Myanmar", "IND": "Ấn Độ", "BGD": "Bangladesh", "MYS": "Malaysia", "BTN": "Bhutan", "NPL": "Nepal", "IDN": "Indonesia", "PHL": "Philippines", "TWN": "Đài Loan", "BRN": "Brunei", "SGP": "Singapore"}
RIVERS = {"Red", "Black", "Mekong", "Da", "Song Da", "Hong", "Ma", "Nam Ou", "Lô", "Lo"}
MIN_ISLAND_KM2 = 150.0


def to_km(x, y, z=None):
    return ((x - LON0) * KX, (y - LAT0) * KY)


def path_d(geom) -> str:
    parts = []
    polys = getattr(geom, "geoms", [geom])
    for g in polys:
        if g.geom_type == "Polygon":
            rings = [g.exterior, *g.interiors]
            for r in rings:
                pts = list(r.coords)
                parts.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z")
        elif g.geom_type == "LineString":
            pts = list(g.coords)
            parts.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts))
    return " ".join(parts)


def main() -> None:
    countries = json.loads(Path(sys.argv[1]).read_text())
    rivers = json.loads(Path(sys.argv[2]).read_text())
    out = {"countries": [], "rivers": []}
    for f in countries["features"]:
        code = f["properties"].get("ADM0_A3")
        if code not in COUNTRIES:
            continue
        g = shape(f["geometry"]).intersection(BBOX)
        if g.is_empty:
            continue
        g = transform(to_km, g)
        keep = [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area >= MIN_ISLAND_KM2]
        if not keep:
            continue
        from shapely.geometry import MultiPolygon

        g = MultiPolygon(keep).simplify(0.8, preserve_topology=True)
        out["countries"].append({"code": code, "name": COUNTRIES[code], "d": path_d(g)})
        print(f"{code}: {len(keep)} polygons kept")
    seen = set()
    for f in rivers["features"]:
        name = f["properties"].get("name") or ""
        geom = f["geometry"]
        if not geom or not geom.get("coordinates"):
            continue
        g = shape(geom).intersection(BBOX)
        if g.is_empty:
            continue
        seen.add(name)
        if name not in RIVERS:
            continue
        g = transform(to_km, g).simplify(0.6)
        out["rivers"].append({"name": name, "d": path_d(g)})
    print("rivers in box:", sorted(seen))
    print("rivers kept:", [r["name"] for r in out["rivers"]])
    (ROOT / "src/dbp/region.json").write_text(json.dumps(out, ensure_ascii=False))
    print("bytes", (ROOT / "src/dbp/region.json").stat().st_size)


if __name__ == "__main__":
    main()
