"""Write the Next.js site's data: one JSON file per page.

    uv run python scripts/export_web.py out/            # every page
    uv run python scripts/export_web.py out/ --quick    # what moves intraday: tape, digest, screen, landing

A quick run reuses the slower pages (macro, rotation) already in `out/` for the landing page, so the folder should
start as a copy of the currently published data (web-data.yml does that).
"""

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import web_export as W  # noqa: E402


def write(out: Path, name: str, payload) -> None:
    path = out / f"{name}.json"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False))
    tmp.replace(path)
    print(f"  {name + '.json':16} {path.stat().st_size / 1024:7.1f} KB")


def read(out: Path, name: str):
    try:
        return json.loads((out / f"{name}.json").read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        return None


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    quick = "--quick" in sys.argv
    out = Path(args[0] if args else "web-data")
    out.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    print(f"Exporting {'quick' if quick else 'full'} site data to {out}/")

    inp = W.Inputs()
    written = []
    write(out, "tape", W.build_tape(inp))
    digest = W.build_digest(inp)
    write(out, "digest", digest)
    written += ["tape", "digest"]

    macro = read(out, "macro")
    if not quick:
        macro = W.build_macro(inp) or macro
        if macro:
            write(out, "macro", macro)
            written.append("macro")
        write(out, "rotation", W.build_rotation(inp))
        written.append("rotation")

    screen = W.build_screen(inp)
    write(out, "screen", screen)
    write(out, "landing", W.build_landing(digest, macro, screen))
    written += ["screen", "landing"]

    previous = (read(out, "meta") or {}).get("pages", [])
    write(out, "meta", W.meta(inp, sorted(set(previous) | set(written))))
    print(f"Done in {time.time() - t0:.1f}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
