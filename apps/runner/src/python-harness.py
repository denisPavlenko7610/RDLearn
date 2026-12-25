import builtins
import io
import sys
import traceback


class OutputLimit(BaseException):
    pass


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


def run_program(source, stdin):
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
                result["message"] = "Программа напечатала слишком много и остановлена."
            except BaseException as error:
                # The first frame is this file; the learner needs only their own lines.
                result["outcome"] = "runtime-error"
                lines = traceback.format_exception(type(error), error, error.__traceback__.tb_next)
                result["message"] = "".join(lines)
    finally:
        sys.stdin, sys.stdout, sys.stderr = saved[:3]
        # A program may replace print or input; the next run must get the real ones.
        # Restored in place: the builtins must not disappear even for a moment.
        namespace.update(saved[3])
        for name in [name for name in namespace if name not in saved[3]]:
            del namespace[name]
    result["stdout"] = "".join(out.parts)
    result["stderr"] = "".join(err.parts)
    return result
