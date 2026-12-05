"""Build or validate the exact files shipped in the offline eval workshop."""
from io import BytesIO
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
folder = root / "workshops/team-rehearsal"
zip_path = root / "public/companion-assets/team-rehearsal.zip"
buffer = BytesIO()
with ZipFile(buffer, "w") as archive:
    for name in ("LICENSE", "README.md", "scenario.mjs", "scenario.test.mjs", "team-decision.md"):
        entry = ZipInfo("team-rehearsal-workshop/" + name, (2026, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, (folder / name).read_bytes())
content = buffer.getvalue()
if sys.argv[1:] == ["--check"]:
    if zip_path.read_bytes() != content:
        sys.exit("Stale download: run python3 scripts/package-team-rehearsal.py")
elif len(sys.argv) == 1:
    zip_path.write_bytes(content)
else:
    sys.exit("usage: python3 scripts/package-team-rehearsal.py [--check]")
