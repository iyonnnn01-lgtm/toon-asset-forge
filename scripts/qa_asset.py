#!/usr/bin/env python3
"""Automated 4-View WebGL2 Render + Pixel/Geometry QA for any standalone `.js` asset module.

Usage:
  python3 scripts/qa_asset.py path/to/asset.js --id prop-shoe-v1 --out output/qa
  python3 scripts/qa_asset.py --all --out output/qa
"""
import argparse, base64, functools, json, shutil, sys, threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import cv2
import numpy as np
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
RT = ROOT / "runtime"

def decode_data_url(data_url: str) -> bytes:
    return base64.b64decode(data_url.split(",", 1)[1])

def analyze_hero_image(png_bytes: bytes) -> dict:
    arr = np.frombuffer(png_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        return {"error": "Failed to decode rendered PNG"}
    small = cv2.resize(img, (512, 384))
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
    edges = cv2.Canny(gray, 60, 150) > 0
    dark = gray < 48
    return {
        "dark_frac": round(float(dark.mean()), 4),
        "edge_density": round(float(edges.mean()), 4),
        "mean_sat": round(float(hsv[..., 1].mean() / 255.0), 4),
        "mean_luma": round(float(gray.mean() / 255.0), 4),
        "luma_std": round(float(gray.std() / 255.0), 4),
    }

def evaluate_checks(asset_id: str, inspect_info: dict, px: dict, console_errors: list) -> dict:
    checks = []
    kind = (inspect_info.get("meta") or {}).get("kind", "prop")

    def add_chk(cid, status, val, threshold, msg):
        checks.append({"id": cid, "status": status, "value": val, "threshold": threshold, "message": msg})

    add_chk("console_errors", "FAIL" if console_errors else "PASS", len(console_errors), "0",
            f"Console/WebGL errors: {console_errors[0]}" if console_errors else "Zero console/WebGL errors.")

    dc = inspect_info.get("drawCalls", 0)
    mc = inspect_info.get("meshCount", 0)
    add_chk("webgl_geometry", "FAIL" if (dc <= 0 or mc <= 0) else "PASS",
            {"meshes": mc, "drawCalls": dc, "triangles": inspect_info.get("triangleCount", 0)},
            "meshes>0, drawCalls>0",
            "Mesh or draw calls missing." if (dc <= 0 or mc <= 0) else f"Rendered {mc} meshes ({inspect_info.get('triangleCount',0)} tris).")

    nt = inspect_info.get("nonToonCount", 0)
    add_chk("toon_compliance", "FAIL" if nt > 0 else "PASS", nt, "0 non-toon",
            f"Found {nt} non-toon PBR material(s)." if nt > 0 else "All materials are MeshToonMaterial / Basic.")

    if kind != "set":
        min_y = abs(float(inspect_info.get("minY", 0.0)))
        if min_y > 0.03:
            add_chk("grounding_y0", "FAIL", inspect_info.get("minY"), "|minY|<=0.03m",
                    f"Prop floats or sinks at minY={inspect_info.get('minY')}m. Call normalize(g, ...).")
        elif min_y > 0.015:
            add_chk("grounding_y0", "WARN", inspect_info.get("minY"), "|minY|<=0.015m",
                    f"Minor grounding offset minY={inspect_info.get('minY')}m.")
        else:
            add_chk("grounding_y0", "PASS", inspect_info.get("minY"), "|minY|<=0.015m", "Grounded cleanly at y=0.")

    lstd = px.get("luma_std", 0.0)
    add_chk("non_blank", "FAIL" if lstd < 0.04 else "PASS", lstd, ">=0.04",
            "Rendered image looks blank or flat." if lstd < 0.04 else f"Healthy contrast (luma_std={lstd}).")

    ed = px.get("edge_density", 0.0)
    if ed < 0.008:
        add_chk("ink_outlines", "FAIL", ed, "0.008..0.28", f"Ink outlines missing or too faint (edge_density={ed}).")
    elif ed > 0.28:
        add_chk("ink_outlines", "FAIL", ed, "0.008..0.28", f"Excessive edge noise / z-fighting (edge_density={ed}).")
    else:
        add_chk("ink_outlines", "PASS", ed, "0.008..0.28", f"Crisp ink outline density ({ed}).")

    df = px.get("dark_frac", 0.0)
    add_chk("brightness_floor", "FAIL" if df > 0.35 else "PASS", df, "<=0.35",
            f"Too muddy/dark (dark_frac={df})." if df > 0.35 else f"Clean bright toon floor (dark_frac={df}).")

    fails = [c for c in checks if c["status"] == "FAIL"]
    warns = [c for c in checks if c["status"] == "WARN"]
    score = max(0, min(100, 100 - len(fails) * 25 - len(warns) * 5))
    verdict = "PASS" if not fails else "FAIL"
    return {
        "ok": verdict == "PASS",
        "verdict": verdict,
        "score": score,
        "id": asset_id,
        "kind": kind,
        "auditedAt": datetime.now(timezone.utc).isoformat(),
        "checks": checks,
        "failures": [c["id"] for c in fails],
        "warnings": [c["id"] for c in warns],
        "inspect": inspect_info,
        "pixels": px,
    }

def audit_files(file_specs, out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    staged_map = {f"/staged/{i}.js": Path(fp).resolve() for i, (fp, _) in enumerate(file_specs)}

    class Handler(SimpleHTTPRequestHandler):
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
        def translate_path(self, path):
            clean = path.split("?", 1)[0].split("#", 1)[0]
            if clean in staged_map:
                return str(staged_map[clean])
            return super().translate_path(path)
        def log_message(self, *args):
            pass

    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(RT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    results = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ])
            page = browser.new_page(viewport={"width": 1024, "height": 768})
            errs = []
            page.on("pageerror", lambda e: errs.append(str(e)))
            page.on("console", lambda m: m.type == "error" and errs.append(m.text))

            page.goto(f"http://127.0.0.1:{srv.server_port}/asset-preview.html?headless=1")
            page.wait_for_function("window.__ready", timeout=30000)

            for i, (fp, custom_id) in enumerate(file_specs):
                errs.clear()
                src_path = Path(fp).resolve()
                info = page.evaluate("u => window.__loadAsset(u)", f"/staged/{i}.js")
                slug = custom_id or (info.get("meta") or {}).get("id") or src_path.stem
                four_url = page.evaluate("() => window.__renderFourView(1280, 960)")
                hero_url = page.evaluate("() => window.__renderHero(1024, 768)")

                four_bytes = decode_data_url(four_url)
                hero_bytes = decode_data_url(hero_url)
                px = analyze_hero_image(hero_bytes)
                report = evaluate_checks(slug, info, px, list(errs))

                (out_dir / f"{slug}.4views.png").write_bytes(four_bytes)
                (out_dir / f"{slug}.png").write_bytes(hero_bytes)
                (out_dir / f"{slug}.qa.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
                shutil.copyfile(src_path, out_dir / f"{slug}.js")

                meta_out = {
                    "id": slug,
                    "kind": report["kind"],
                    "label": (info.get("meta") or {}).get("label", slug),
                    "anchors": (info.get("meta") or {}).get("anchors", {}),
                    "animatedParts": (info.get("meta") or {}).get("animatedParts", []),
                    "boundsMeters": info.get("boundsMeters"),
                    "triangleCount": info.get("triangleCount"),
                    "qaVerdict": report["verdict"],
                    "qaScore": report["score"],
                    "publishedAt": report["auditedAt"],
                    "files": {
                        "moduleJs": f"{slug}.js",
                        "preview4View": f"{slug}.4views.png",
                        "previewHero": f"{slug}.png",
                        "qaReport": f"{slug}.qa.json",
                    },
                }
                (out_dir / f"{slug}.meta.json").write_text(json.dumps(meta_out, indent=2) + "\n", encoding="utf-8")
                results.append(report)

            browser.close()
    finally:
        srv.shutdown()

    return results

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("asset_file", nargs="?", help="Path to standalone .js asset module")
    ap.add_argument("--id", help="Override asset ID / slug")
    ap.add_argument("--all", action="store_true", help="Audit all built-in runtime/assets/*.js files")
    ap.add_argument("--out", default="output/qa", help="Output directory")
    args = ap.parse_args()

    if args.all:
        specs = [(str(p), None) for p in sorted((RT / "assets").glob("*.js"))]
    elif args.asset_file:
        specs = [(args.asset_file, args.id)]
    else:
        ap.error("Provide an asset_file or --all")

    results = audit_files(specs, Path(args.out))
    passed = sum(1 for r in results if r["ok"])
    summary = {
        "ok": passed == len(results),
        "verdict": "PASS" if passed == len(results) else "FAIL",
        "total": len(results),
        "passed": passed,
        "failed": len(results) - passed,
        "results": [
            {"id": r["id"], "kind": r["kind"], "verdict": r["verdict"], "score": r["score"], "failures": r["failures"]}
            for r in results
        ],
    }
    if args.all:
        (Path(args.out) / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(summary, indent=2))
    else:
        print(json.dumps(results[0], indent=2))
    sys.exit(0 if summary["ok"] else 1)

if __name__ == "__main__":
    main()
