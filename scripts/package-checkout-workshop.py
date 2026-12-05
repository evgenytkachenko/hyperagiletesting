"""Create a reproducible offline workshop from an explicit public file list."""
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZIP_STORED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
output = root / "public/companion-assets/checkout-v27-workshop.zip"
files = [
    ("README.md", "workshops/checkout-v27/README.md"),
    ("LICENSE", "tools-src/rollout/LICENSE"),
    *[(f"workshops/checkout-v27/{name}", f"workshops/checkout-v27/{name}")
      for name in ("case.mjs", "case.test.mjs", "replay.mjs")],
    ("tools-src/rollout/engine.mjs", "tools-src/rollout/engine.mjs"),
    ("tools-src/rollout/fixtures/hidden-cohort.json", "tools-src/rollout/fixtures/hidden-cohort.json"),
    *[(f"templates/{name}.md", f"public/companion-assets/{name}.md")
      for name in ("validation-plan", "release-decision", "production-follow-up")],
]
payload = {name: (root / path).read_bytes() for name, path in files}
for name, data in json.load(sys.stdin).items():
    payload[f"evidence/checkout-v27-authored-{name}.json"] = (
        json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    ).encode()
buffer = BytesIO()
with ZipFile(buffer, "w") as archive:
    for name, content in sorted(payload.items()):
        info = ZipInfo("checkout-v27-workshop/" + name, (2026, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        info.compress_type = ZIP_STORED
        archive.writestr(info, content)
data = buffer.getvalue()
if sys.argv[1:] == ["--check"]:
    if not output.exists() or output.read_bytes() != data:
        sys.exit("Stale workshop archive: run node scripts/build-checkout-workshop.mjs")
elif len(sys.argv) == 1:
    output.write_bytes(data)
else:
    sys.exit("usage: node scripts/build-checkout-workshop.mjs [--check]")
