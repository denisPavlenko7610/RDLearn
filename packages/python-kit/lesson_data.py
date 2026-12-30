"""Runs a program with NumPy, pandas and Matplotlib: tables lie next to it as files, charts become pictures.

The runner of the browser and the checks of the content share this file.
"""

import base64
import io
import logging
import os
import shutil
import sys
import traceback
import warnings
from pathlib import Path

HOME = Path("/home/pyodide/lesson")
MAX_PICTURES = 8
# A picture is sharp on a phone too, but a huge figure must not fill the memory.
PICTURE_WIDTH = 1280

_files = {}
_pictures = []


def prepare(files):
    import pandas

    _files.update(files)
    os.environ["MPLBACKEND"] = "module://lesson_charts"
    os.environ["MPLCONFIGDIR"] = "/tmp/matplotlib"
    # It reports every rare font that the kit leaves out.
    logging.getLogger("matplotlib").setLevel(logging.ERROR)
    # The first table takes the longest, so a lesson does not wait for it.
    str(pandas.DataFrame({"a": [1.5], "b": ["x"]}).groupby("b").mean())


def run_program(source, stdin, run):
    """`run` is run_program of python-harness.py."""
    shutil.rmtree(HOME, ignore_errors=True)
    HOME.mkdir(parents=True)
    for name, text in {**_files, "main.py": source}.items():
        (HOME / name).write_text(text, encoding="utf-8")
    folder = os.getcwd()
    os.chdir(HOME)
    _reset()
    _pictures.clear()
    try:
        with warnings.catch_warnings():
            warnings.showwarning = _show_warning
            result = run(source, stdin, _describe)
            # Notebooks show a chart without plt.show() too.
            keep_charts()
    finally:
        os.chdir(folder)
    return {**result, "pictures": _pictures[:]}


def _reset():
    """Settings of one program must not reach the next one."""
    import linecache

    import numpy
    import pandas

    linecache.clearcache()
    numpy.random.seed(None)
    numpy.set_printoptions(edgeitems=3, threshold=1000, precision=8, suppress=False, linewidth=75, formatter=None, sign="-")
    with warnings.catch_warnings():
        # Pandas warns about its own outdated settings.
        warnings.simplefilter("ignore")
        for group in ("display", "mode", "future", "styler"):
            pandas.reset_option(rf"^{group}\.")
    if "matplotlib" in sys.modules:
        import matplotlib
        from matplotlib import pyplot

        pyplot.close("all")
        matplotlib.rcdefaults()


def keep_charts():
    """Turns the open figures into pictures: a lesson has no windows for them."""
    pyplot = sys.modules.get("matplotlib.pyplot")
    if not pyplot:
        return
    for number in pyplot.get_fignums():
        figure = pyplot.figure(number)
        if len(_pictures) < MAX_PICTURES and (figure.axes or figure.texts):
            data = io.BytesIO()
            # Like a notebook: long labels stay inside the picture.
            dpi = min(200, PICTURE_WIDTH / figure.get_figwidth())
            figure.savefig(data, format="png", dpi=dpi, bbox_inches="tight")
            titles = [figure.get_suptitle(), *(axes.get_title() for axes in figure.axes)]
            text = ", ".join(title.replace("\n", " ") for title in titles if title)
            _pictures.append({"data": base64.b64encode(data.getvalue()).decode(), "title": text})
    pyplot.close("all")


def _is_own(frame):
    return frame.filename == "main.py"


def _describe(error):
    """Only the lines of the learner: an error inside pandas passes a dozen of its own functions."""
    summary = traceback.TracebackException.from_exception(error)
    part = summary
    while part:
        part.stack = traceback.StackSummary.from_list([frame for frame in part.stack if _is_own(frame)])
        reason = part.__cause__ or part.__context__
        if reason and not any(map(_is_own, reason.stack)):
            # What happened between the functions of a library explains nothing.
            part.__cause__ = part.__context__ = reason = None
        part = reason
    return "".join(summary.format())


def _show_warning(message, category, filename, lineno, file=None, line=None):
    place = f"main.py:{lineno}: " if filename == "main.py" else ""
    print(f"{place}{category.__name__}: {str(message).strip()}", file=sys.stderr)
