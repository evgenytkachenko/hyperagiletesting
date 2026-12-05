"""Reproducible offline archive for the public challenge."""
from io import BytesIO
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
output = root / "public/companion-assets/break-green-build.zip"
paths = {
    "README.md": "workshops/break-green-build/README.md",
    "LICENSE": "workshops/break-green-build/LICENSE",
    **{f"workshops/break-green-build/{name}": f"workshops/break-green-build/{name}"
       for name in ("challenge.mjs", "challenge.test.mjs", "run.mjs")},
    **{f"workshops/ci-evidence-gate/{name}": f"workshops/ci-evidence-gate/{name}"
       for name in ("gate.mjs", "demo.mjs")},
}
buffer = BytesIO()
with ZipFile(buffer, "w") as archive:
    for name, source in sorted(paths.items()):
        info = ZipInfo("break-green-build/" + name, (2026, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        archive.writestr(info, (root / source).read_bytes())
data = buffer.getvalue()
if sys.argv[1:] == ["--check"]:
    if not output.exists() or output.read_bytes() != data:
        sys.exit("Stale archive: run python3 scripts/package-break-green-build.py")
elif len(sys.argv) == 1:
    output.write_bytes(data)
else:
    sys.exit("usage: python3 scripts/package-break-green-build.py [--check]")
