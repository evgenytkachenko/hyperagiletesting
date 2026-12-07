"""Package the reviewed, self-contained inbox CI exercise reproducibly."""
from io import BytesIO
from pathlib import Path
import json
import subprocess
import sys
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
source = root / "workshops/inbox-release-gate"
target = root / "public/companion-assets/inbox-release-gate.zip"
if sys.argv[1:] not in ([], ["--check"]):
    sys.exit("Usage: python3 scripts/package-inbox-release-gate.py [--check]")
raw = subprocess.check_output(["node", "--input-type=module", "-e", """
import {fixtureFiles} from './workshops/inbox-release-gate/fixtures.mjs';
console.log(JSON.stringify(fixtureFiles()));
"""], cwd=root)
variants = json.loads(raw)
policy = variants["corrected"]["policy"]
if any(entry["policy"] != policy for entry in variants.values()):
    sys.exit("The lab does not use the same policy in every variant.")
for name, data in {"policy": policy, **{name: files["evidence"] for name, files in variants.items()}}.items():
    if json.loads((source / f"{name}.json").read_text()) != data:
        sys.exit(f"{name}.json has drifted from the lab.")

buffer = BytesIO()
with ZipFile(buffer, "w") as archive:
    for name in ("LICENSE", "README.md", "gate.mjs", "run.mjs", "gate.test.mjs", "policy.json",
                 "incident.json", "corrected.json", "unverified.json", "workflow-example.yml"):
        entry = ZipInfo("inbox-release-gate/" + name, (2026, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, (source / name).read_bytes())
if sys.argv[1:] == ["--check"]:
    if target.read_bytes() != buffer.getvalue():
        sys.exit("Stale download: run python3 scripts/package-inbox-release-gate.py")
else:
    target.write_bytes(buffer.getvalue())
