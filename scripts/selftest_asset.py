#!/usr/bin/env python3
"""Offline contract + anti-PBR + secret-leak check for standalone bruhtester/toon-asset-forge .js modules."""
import json, re, sys
from pathlib import Path

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/selftest_asset.py <path/to/asset.js>", file=sys.stderr)
        sys.exit(1)
    p = Path(sys.argv[1])
    if not p.is_file():
        print(json.dumps({"ok": False, "errors": [f"File not found: {p}"]}, indent=2))
        sys.exit(1)

    code = p.read_text(encoding="utf-8")
    errors = []
    warnings = []

    if not re.search(r"export\s+const\s+ASSET_META\b", code):
        errors.append("Missing `export const ASSET_META = { id, kind, label, anchors }`")
    if not re.search(r"export\s+(async\s+)?function\s+createAsset\b|export\s+const\s+createAsset\b", code):
        errors.append("Missing `export function createAsset(kit, o = {})`")

    if re.search(r"^\s*import\s+.+from\s+['\"]", code, re.M):
        errors.append("External `import ... from` detected. Use injected `kit` parameter (`const { THREE, mat, tex, add, ... } = kit;`) for 100% portability.")

    for forbidden in ("MeshStandardMaterial", "MeshPhysicalMaterial", "MeshPhongMaterial", "MeshLambertMaterial"):
        if forbidden in code:
            errors.append(f"Forbidden PBR/legacy material `{forbidden}` detected. Use `kit.mat(...)` (MeshToonMaterial) instead.")

    if "mat(" not in code and "props." not in code:
        warnings.append("No `mat(...)` call detected; ensure surfaces use `kit.mat(...)` toon materials.")

    if "normalize(" not in code and "kind: 'set'" not in code and 'kind: "set"' not in code:
        warnings.append("`normalize(g, ...)` not detected — make sure prop stands cleanly on y=0.")

    if re.search(r"ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-ant-[A-Za-z0-9_-]{20,}", code):
        errors.append("SECURITY VIOLATION: Hardcoded secret token detected inside asset.js!")

    if code.count("{") != code.count("}"):
        errors.append(f"Unbalanced curly braces: {{={code.count('{')} vs }}={code.count('}')}")
    if code.count("(") != code.count(")"):
        errors.append(f"Unbalanced parentheses: (={code.count('(')} vs )={code.count(')')}")

    out = {"ok": len(errors) == 0, "file": str(p), "errors": errors, "warnings": warnings}
    print(json.dumps(out, indent=2))
    sys.exit(0 if out["ok"] else 1)

if __name__ == "__main__":
    main()
