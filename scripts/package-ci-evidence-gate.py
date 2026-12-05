"""Build or validate the exact files shipped in the offline eval workshop."""
from io import BytesIO
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
folder = root / "workshops/ci-evidence-gate"
zip_path = root / "public/companion-assets/ci-evidence-gate.zip"
buffer = BytesIO()
with ZipFile(buffer, "w") as archive:
    for name in ("LICENSE", "README.md", "demo.mjs", "example-policy.json", "example-evidence.json", "gate.mjs", "gate.test.mjs", "run.mjs", "workflow-example.yml"):
        entry = ZipInfo("ci-evidence-gate-workshop/" + name, (2026, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, (folder / name).read_bytes())
content = buffer.getvalue()
if sys.argv[1:] == ["--check"]:
    if zip_path.read_bytes() != content:
        sys.exit("Stale download: run python3 scripts/package-ci-evidence-gate.py")
elif len(sys.argv) == 1:
    zip_path.write_bytes(content)
else:
    sys.exit("usage: python3 scripts/package-ci-evidence-gate.py [--check]")
