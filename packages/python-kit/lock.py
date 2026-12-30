"""Chooses the wheels of the packages: python3 packages/python-kit/lock.py

Writes wheels.json and the licenses of the packages, which travel with the site.

Needs pip, PyPI and npm ci. Run it to take newer versions, then run npm run test:content.
"""

import hashlib
import io
import json
import subprocess
import sys
import zipfile
from pathlib import Path
from urllib.request import urlopen

# Every runtime gets whole sets of packages: groups of one runtime do not repeat each other.
RUNTIMES = [
    {
        "web": ["fastapi", "pydantic-settings", "python-multipart", "pyjwt", "httpx2", "httpx2-jsfetch"],
        "database": ["sqlalchemy"],
        "testing": ["pytest"],
    },
    {
        "data": ["numpy", "python-dateutil", "tzdata"],
        "charts": ["contourpy", "cycler", "pyparsing", "packaging"],
    },
]
# PyPI has no wheels of these for the browser. Pyodide builds them itself for its own version.
BUILT_BY_PYODIDE = {"pandas": "data", "matplotlib": "charts", "pillow": "charts", "kiwisolver": "charts"}
# The command line of httpx2, colors and the network of a real computer are of no use in a lesson.
SKIPPED = {"pygments", "httpcore2", "truststore", "certifi", "h11", "colorama"}
PLATFORM = ["--platform", "pyemscripten_2026_0_wasm32", "--platform", "any", "--python-version", "3.14"]

kit = Path(__file__).parent
wheels = []
for groups in RUNTIMES:
    known = set()
    for group, names in groups.items():
        report = subprocess.run(
            [sys.executable, "-m", "pip", "install", "--dry-run", "--quiet", "--ignore-installed", "--report", "-"]
            + ["--target", "/tmp/none", "--only-binary=:all:", *PLATFORM, *names],
            check=True,
            capture_output=True,
            text=True,
        ).stdout
        for item in json.loads(report)["install"]:
            name = item["metadata"]["name"].lower().replace("_", "-")
            if name in SKIPPED or name in known:
                continue
            known.add(name)
            info = item["download_info"]
            url = info["url"]
            wheels.append({"file": url.rsplit("/", 1)[1], "url": url, "sha256": info["archive_info"]["hashes"]["sha256"], "group": group})

lock = json.loads((kit.parents[1] / "node_modules/pyodide/pyodide-lock.json").read_text())
release = json.loads((kit.parents[1] / "node_modules/pyodide/package.json").read_text())["version"]
for name, group in BUILT_BY_PYODIDE.items():
    file, sha256 = lock["packages"][name]["file_name"], lock["packages"][name]["sha256"]
    url = f"https://cdn.jsdelivr.net/pyodide/v{release}/full/{file}"
    wheels.append({"file": file, "url": url, "sha256": sha256, "group": group})
(kit / "wheels.json").write_text(json.dumps(wheels, indent=4) + "\n", encoding="utf-8")

sections = []
for wheel in {wheel["file"]: wheel for wheel in wheels}.values():
    # The build keeps its wheels here.
    saved = kit.parents[1] / "obj/python-kit/wheels" / wheel["file"]
    if saved.exists():
        data = saved.read_bytes()
    else:
        with urlopen(wheel["url"]) as answer:
            data = answer.read()
    if hashlib.sha256(data).hexdigest() != wheel["sha256"]:
        raise SystemExit(f"{wheel['file']} has another content")
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        names = [name for name in archive.namelist() if ".dist-info/" in name]
        texts = [archive.read(name).decode().strip() for name in names if "LICEN" in name.rsplit("/", 1)[1].upper()]
        fields = [line for line in archive.read(next(n for n in names if n.endswith("/METADATA"))).decode().split("\n\n")[0].split("\n")]
        kind = next((line.split(": ", 1)[1] for line in fields if line.startswith(("License-Expression: ", "License: "))), "")
    title = " ".join(wheel["file"].split("-")[:2])
    sections.append("\n\n".join([f"{title} ({kind})" if kind else title, *(texts or [f"No license file in the package. {kind}".strip()])]))
licenses = kit.parents[1] / "licenses/python-packages.txt"
licenses.write_text(("\n\n" + "-" * 80 + "\n\n").join(sections) + "\n", encoding="utf-8")
print(*[wheel["file"] for wheel in wheels], sep="\n")
