"""Copy the static site and assemble the two media files from their tracked parts."""
from hashlib import sha256
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys

root = Path.cwd()
destination = Path(sys.argv[1])
destination.mkdir(parents=True, exist_ok=False)
transport = root / "pages-media-chunks"

for raw_path in subprocess.check_output(["git", "ls-files", "-z"]).split(b"\0"):
    if not raw_path:
        continue
    path = Path(os.fsdecode(raw_path))
    if path.parts[0] in {".github", "pages-media-chunks"}:
        continue
    target = destination / path
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / path, target)

for file in json.loads((transport / "manifest.json").read_text(encoding="utf-8")):
    target = destination / file["target"]
    target.parent.mkdir(parents=True, exist_ok=True)
    digest = sha256()
    with target.open("wb") as output:
        for part in file["parts"]:
            data = (transport / part).read_bytes()
            digest.update(data)
            output.write(data)
    if digest.hexdigest() != file["sha256"] or target.stat().st_size != file["size"]:
        raise RuntimeError(f"Media checksum failed: {file['target']}")
    print(f"Verified {file['target']} ({file['size']:,} bytes)")

if not (destination / "index.html").is_file():
    raise RuntimeError("Missing portfolio homepage")
