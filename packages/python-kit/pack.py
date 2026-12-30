"""Turns wheels into one archive with compiled modules. Runs in Pyodide: the bytecode must fit the browser's Python."""

import io
import py_compile
import re
import tempfile
import zipfile
from pathlib import Path

# What a lesson never opens: tests, sources in C, windows and rare fonts. Half of NumPy and Matplotlib is like that.
EXTRA = re.compile(
    r"""(^|/)(tests|conftest\.py)(/|$) | \.(pyi|pyx|pxd|pxi|typed|exe|a|lib|h|c|js|css|tpl)$ | /\.agents/
    | ^numpy/(f2py|_core/(include|lib)|random/_examples|_pyinstaller)/ | ^PIL/_(webp|imagingcms|avif|imagingtk)\b
    | /mpl-data/(images|sample_data|kpsewhich\.lua) | /mpl-data/fonts/(afm|pdfcorefonts)/ | /web_backend/
    | /mpl-data/fonts/ttf/(STIX|DejaVuSerif|DejaVuSans-BoldOblique|DejaVuSansMono-|cm|LICENSE_STIX)""",
    re.VERBOSE,
)


def pack(wheels, keeps_text):
    """`keeps_text` is for pytest: it needs its asserts. Others lose their documentation, a third of the size."""
    folder = Path(tempfile.mkdtemp())
    for wheel in wheels:
        with zipfile.ZipFile(io.BytesIO(wheel.tobytes() if hasattr(wheel, "tobytes") else bytes(wheel))) as archive:
            archive.extractall(folder)
    result = io.BytesIO()
    with zipfile.ZipFile(result, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(folder.rglob("*")):
            name = path.relative_to(folder).as_posix()
            is_info = ".dist-info/" in name
            if path.is_dir() or EXTRA.search(name):
                continue
            if is_info and path.name not in {"METADATA", "entry_points.txt"}:
                continue
            data = path.read_bytes()
            # anyio reads its own text to import parts of itself on demand.
            if path.suffix == ".py" and name != "anyio/__init__.py":
                name += "c"
                target = path.with_suffix(".pyc")
                # Without the source next to it a compiled file is imported by its own name.
                py_compile.compile(
                    str(path),
                    str(target),
                    dfile=name[:-1],
                    doraise=True,
                    optimize=0 if keeps_text else 2,
                    invalidation_mode=py_compile.PycInvalidationMode.UNCHECKED_HASH,
                )
                data = target.read_bytes()
            archive.writestr(zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)), data, zipfile.ZIP_DEFLATED)
    return result.getvalue()
