import builtins
import importlib
import io
import os
import sys
import tempfile
import traceback


class OutputLimit(BaseException):
    lesson_message = "Программа напечатала слишком много и остановлена."


class Output(io.TextIOBase):
    def __init__(self):
        self.parts = []
        self.length = 0
        self.lines = 0

    def writable(self):
        return True

    def write(self, text):
        self.length += len(text)
        self.lines += text.count("\n")
        if self.length > max_length or self.lines > max_lines:
            raise OutputLimit
        self.parts.append(text)
        return len(text)

    def text(self):
        return "".join(self.parts)


def describe_error(error):
    # The first frame is this file; the learner needs only their own lines.
    return "".join(traceback.format_exception(type(error), error, error.__traceback__.tb_next))


def run_program(source, stdin, describe=describe_error):
    out, err = Output(), Output()
    result = {"outcome": "completed", "line": 0, "column": 0, "message": ""}
    namespace = builtins.__dict__
    saved = sys.stdin, sys.stdout, sys.stderr, dict(namespace)
    sys.stdin, sys.stdout, sys.stderr = io.StringIO(stdin), out, err
    try:
        try:
            code = compile(source, "main.py", "exec")
        except (SyntaxError, ValueError) as error:
            result.update(
                outcome="compile-error",
                line=getattr(error, "lineno", None) or 1,
                column=getattr(error, "offset", None) or 1,
                message=f"{type(error).__name__}: {getattr(error, 'msg', error)}",
            )
        else:
            try:
                exec(code, {"__name__": "__main__"})
            except SystemExit as error:
                if error.code not in (None, 0):
                    result["outcome"] = "runtime-error"
                    result["message"] = f"SystemExit: {error.code}"
            except OutputLimit:
                result["outcome"] = "runtime-error"
                result["message"] = OutputLimit.lesson_message
            except BaseException as error:
                result["outcome"] = "runtime-error"
                result["message"] = describe(error)
    finally:
        sys.stdin, sys.stdout, sys.stderr = saved[:3]
        # A program may replace print or input; the next run must get the real ones.
        # Restored in place: the builtins must not disappear even for a moment.
        namespace.update(saved[3])
        for name in [name for name in namespace if name not in saved[3]]:
            del namespace[name]
    result["stdout"] = out.text()
    result["stderr"] = err.text()
    return result


def forget_modules(folder):
    """The learner's own modules, and logging, whose loggers would keep their handlers and levels."""
    for name, module in list(sys.modules.items()):
        origin = getattr(module, "__file__", None) or ""
        if name.partition(".")[0] == "logging" or os.path.abspath(origin).startswith(folder + os.sep):
            del sys.modules[name]


def run_in_new_folder(source, stdin):
    """Files and modules of one run must not appear in the next one: the same program gives the same answer again."""
    before, path = os.getcwd(), list(sys.path)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        os.chdir(folder)
        importlib.invalidate_caches()
        try:
            with lesson_loop(source):
                return run_program(source, stdin)
        finally:
            forget_modules(os.getcwd())
            os.chdir(before)
            sys.path[:] = path


def run_web_program(source, requests):
    """A program of packages/python-kit: it may have an application and requests to it."""
    import lesson_server

    return lesson_server.run_program(source, requests, Output)


def run_data_program(source, stdin):
    """A program with NumPy, pandas and Matplotlib of packages/python-kit: it may draw charts."""
    import lesson_data

    return lesson_data.run_program(source, stdin, run_program)
