"""Runs a web application of a lesson without a network: requests come as text and the answers are printed.

The runner of the browser and the checks of the content share this file. The text of a conversation is the same as in
the lessons of ASP.NET Core (src/RDLearn.Runner.Wasm/Web/WebLessons.cs).
"""

import asyncio
import contextvars
import http
import importlib.util
import inspect
import io
import json
import logging
import os
import re
import shutil
import sys
import time
import traceback
import types
from contextlib import contextmanager
from urllib.parse import quote, unquote

HOME = "/home/pyodide/lesson"


class _Clock:
    """Time of the event loop. Only waiting moves it, so a slow computer never changes the order of timers."""

    now = 0.0
    wait = staticmethod(time.sleep)

    @classmethod
    def sleep(cls, seconds):
        cls.wait(seconds)
        cls.now += seconds


class _Selector:
    """There are no sockets here: waiting is only for the next timer."""

    def select(self, timeout):
        if timeout:
            _Clock.sleep(timeout)
        return []

    def close(self):
        pass


class LessonLoop(asyncio.BaseEventLoop):
    """A usual event loop. The loop of Pyodide cannot wait for a coroutine from a plain function."""

    def __init__(self):
        super().__init__()
        self._selector = _Selector()

    def time(self):
        return _Clock.now

    def _process_events(self, events):
        pass

    def _write_to_self(self):
        pass


@contextmanager
def _outside_of_loop():
    running = asyncio._get_running_loop()
    asyncio._set_running_loop(None)
    try:
        yield
    finally:
        asyncio._set_running_loop(running)


def run_async(main, **options):
    if asyncio._get_running_loop() is not None and isinstance(asyncio._get_running_loop(), LessonLoop):
        main.close()
        raise RuntimeError("asyncio.run() cannot be called from a running event loop")
    with _outside_of_loop(), asyncio.Runner(loop_factory=LessonLoop) as runner:
        return runner.run(main)


async def _call_here(function, *arguments, **options):
    """A browser gives Python no threads, so a plain function runs in the same one, in its own context."""
    return contextvars.copy_context().run(function, *arguments)


class _Portal:
    """Lets the test client call the application from plain code."""

    def __init__(self, loop):
        self.loop = loop

    def call(self, function, *arguments):
        async def run():
            result = function(*arguments)
            return await result if inspect.isawaitable(result) else result

        with _outside_of_loop():
            return self.loop.run_until_complete(run())

    def start_task_soon(self, function, *arguments, name=None):
        import concurrent.futures

        future = concurrent.futures.Future()

        async def run():
            try:
                future.set_result(await function(*arguments))
            except BaseException as error:
                future.set_exception(error)

        task = self.loop.create_task(run())
        task.add_done_callback(lambda _: None)
        waited = future.result

        def result(timeout=None):
            if not future.done():
                with _outside_of_loop():
                    self.loop.run_until_complete(asyncio.wait([task]))
            return waited()

        future.result = result
        return future

    def wrap_async_context_manager(self, manager):
        @contextmanager
        def wrapped():
            value = self.call(manager.__aenter__)
            try:
                yield value
            except BaseException as error:
                if not self.call(manager.__aexit__, type(error), error, error.__traceback__):
                    raise
            else:
                self.call(manager.__aexit__, None, None, None)

        return wrapped()


@contextmanager
def _open_portal(*arguments, **options):
    loop = LessonLoop()
    try:
        yield _Portal(loop)
    finally:
        with _outside_of_loop():
            loop.run_until_complete(loop.shutdown_asyncgens())
        loop.close()


def prepare():
    """Replaces what needs threads. Called once, after the packages are in place."""
    import anyio.from_thread
    import anyio.to_thread

    time.sleep = _Clock.sleep
    asyncio.run = run_async
    asyncio.new_event_loop = asyncio.events.new_event_loop = LessonLoop
    anyio.to_thread.run_sync = _call_here
    anyio.from_thread.start_blocking_portal = _open_portal
    os.makedirs(HOME, exist_ok=True)


def _hide_colors():
    """pytest wants pygments for colors, a megabyte that a lesson does not show."""
    parts = {
        "pygments": "",
        "pygments.formatters": "",
        "pygments.formatters.terminal": "TerminalFormatter",
        "pygments.lexer": "Lexer",
        "pygments.lexers": "",
        "pygments.lexers.diff": "DiffLexer",
        "pygments.lexers.python": "PythonLexer",
    }
    for name, item in parts.items():
        module = sys.modules.setdefault(name, types.ModuleType(name))
        if item:
            setattr(module, item, type(item, (), {}))


# ---- The conversation ----

METHODS = "GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS|WS"
REQUEST = re.compile(
    rf"^(?P<method>{METHODS}) (?P<url>/.*)\n?(?P<headers>(?:[\w-]+: .*\n?)*)(?P<body>(?:(?!(?:{METHODS}) /|#).*\n?)*)",
    re.MULTILINE,
)
SHOWN = {
    "location",
    "set-cookie",
    "retry-after",
    "www-authenticate",
    "allow",
    "etag",
    "cache-control",
    "access-control-allow-origin",
    "access-control-allow-methods",
    "content-disposition",
}
STREAM_TYPES = (b"text/event-stream", b"application/jsonl")
COMMON_TYPES = {"application/json", "text/plain"}


def _shorten(text):
    """Tokens are long: the first characters are enough to recognize one."""
    return re.sub(r"([\w-]{12})[\w.+/=%-]{38,}", r"\1…", text)


def _name(header):
    names = {"www-authenticate": "WWW-Authenticate", "etag": "ETag"}
    return names.get(header, "-".join(part.capitalize() for part in header.split("-")))


class Conversation:
    def __init__(self, app, explain):
        self.app = app
        self.explain = explain
        self.cookies = {}
        self.values = {}
        self.count = 0
        self.state = {}

    async def run(self, requests):
        async with self.lifespan():
            for request in REQUEST.finditer(requests.replace("\r\n", "\n")):
                await self.send(request)

    def lifespan(self):
        app, state = self.app, self.state

        class Lifespan:
            async def __aenter__(self):
                self.inbox, self.outbox = asyncio.Queue(), asyncio.Queue()
                scope = {"type": "lifespan", "asgi": {"version": "3.0", "spec_version": "2.0"}, "state": state}
                self.task = asyncio.create_task(app(scope, self.inbox.get, self.outbox.put))
                await self.turn("startup")

            async def turn(self, name):
                await self.inbox.put({"type": f"lifespan.{name}"})
                answer = asyncio.create_task(self.outbox.get())
                await asyncio.wait([answer, self.task], return_when=asyncio.FIRST_COMPLETED)
                if not answer.done():
                    answer.cancel()
                    # An application without a lifespan may refuse this scope; the server goes on without it.
                    if self.task.exception() and name == "shutdown":
                        raise self.task.exception()
                    return
                if answer.result()["type"].endswith(".failed"):
                    self.task.cancel()
                    await asyncio.wait([self.task])
                    raise SystemExit(f"Приложение не запустилось.\n{answer.result().get('message', '')}".strip())

            async def __aexit__(self, *error):
                if not self.task.done():
                    await self.turn("shutdown")
                    await asyncio.wait([self.task])

        return Lifespan()

    def fill(self, text):
        return re.sub(r"\{\{(\w+)\}\}", lambda match: str(self.values.get(match[1], match[0])), text)

    async def send(self, request):
        method, url = request["method"], self.fill(request["url"])
        body = self.fill(request["body"].strip()).encode()
        headers = [(b"host", b"localhost")]
        for line in filter(None, request["headers"].split("\n")):
            name, value = line.split(":", 1)
            headers.append((name.lower().encode(), self.fill(value.strip()).encode()))
        if self.cookies:
            headers.append((b"cookie", "; ".join(f"{name}={value}" for name, value in self.cookies.items()).encode()))
        names = {name for name, _ in headers}
        if (b"content-type", b"application/x-www-form-urlencoded") in headers:
            body = quote(body, safe="=&+%").encode()
        if body and method != "WS":
            headers.append((b"content-length", str(len(body)).encode()))
            if b"content-type" not in names:
                headers.append((b"content-type", b"application/json" if body[:1] in b'{["' else b"text/plain"))
        # A browser encodes letters of other alphabets, a request in a lesson is written as people read it.
        path, _, query = re.sub(r"[^\x21-\x7e]+", lambda letters: quote(letters[0]), url).partition("?")
        scope = {
            "type": "http",
            "asgi": {"version": "3.0", "spec_version": "2.3"},
            "http_version": "1.1",
            "method": method,
            "scheme": "http",
            "path": unquote(path),
            "raw_path": path.encode(),
            "query_string": query.encode(),
            "root_path": "",
            "headers": headers,
            "client": ("127.0.0.1", 50000 + self.count),
            "server": ("localhost", 8000),
            "state": self.state.copy(),
        }
        if self.count:
            print()
        self.count += 1
        print(f"{method} {url}")
        if method == "WS":
            await self.talk({**scope, "type": "websocket", "scheme": "ws", "subprotocols": []}, body.decode())
        else:
            await self.ask(scope, body)

    async def ask(self, scope, body):
        parts, started, is_live, finished = [], False, False, asyncio.Event()

        async def receive():
            nonlocal body
            if body is None:
                await finished.wait()
                return {"type": "http.disconnect"}
            message = {"type": "http.request", "body": body, "more_body": False}
            body = None
            return message

        async def send(message):
            nonlocal started, is_live
            if message["type"] == "http.response.start":
                started = True
                self.head(message)
                is_live = dict(message.get("headers", [])).get(b"content-type", b"").startswith(STREAM_TYPES)
                return
            if is_live:
                # Events are seen one by one, between the words that the program prints; the empty line after one is left out.
                if message.get("body"):
                    print(message["body"].decode().rstrip("\n"))
                if not message.get("more_body", False):
                    finished.set()
                return
            parts.append(message.get("body", b""))
            if message.get("more_body", False):
                return
            text = b"".join(parts).decode("utf-8", "replace")
            if text and scope["method"] != "HEAD":
                self.remember(text)
                print(_shorten(text).rstrip("\n"))
            finished.set()

        try:
            await self.app(scope, receive, send)
        except Exception as error:
            # uvicorn writes the same into its log and answers with 500.
            if not started:
                print("500 Internal Server Error")
            print(f"ERROR: {self.explain(error)}")

    def head(self, message):
        status = message["status"]
        try:
            phrase = http.HTTPStatus(status).phrase
        except ValueError:
            phrase = ""
        phrase = {413: "Payload Too Large", 422: "Unprocessable Entity"}.get(status, phrase)
        print(f"{status} {phrase}".rstrip())
        for raw_name, raw_value in message.get("headers", []):
            name, value = raw_name.decode().lower(), raw_value.decode("latin-1")
            if name == "set-cookie":
                self.keep_cookie(value)
            if name == "content-type":
                is_shown = value.split(";")[0] not in COMMON_TYPES
            else:
                is_shown = name in SHOWN or (name.startswith("x-") and name != "x-accel-buffering")
            if is_shown:
                print(f"{_name(name)}: {_shorten(value)}")

    def keep_cookie(self, header):
        pair, *options = header.split(";")
        name, value = pair.split("=", 1)
        if any(option.strip().lower() == "max-age=0" for option in options):
            self.cookies.pop(name, None)
        else:
            self.cookies[name] = value

    def remember(self, text):
        """Texts and numbers of a JSON answer can stand in the next requests as {{name}}."""
        try:
            answer = json.loads(text)
        except ValueError:
            return
        if isinstance(answer, dict):
            self.values |= {name: value for name, value in answer.items() if isinstance(value, (str, int, float))}

    async def talk(self, scope, lines):
        """Every line of the body is a message from the page. Messages of the server are printed as they come."""
        messages = [{"type": "websocket.connect"}]
        messages += [{"type": "websocket.receive", "text": line} for line in lines.split("\n") if line]
        messages.append({"type": "websocket.disconnect", "code": 1000, "reason": ""})
        is_closed = False

        async def receive():
            # The page speaks when the server has nothing else to do.
            await asyncio.sleep(0.01)
            message = {"type": "websocket.disconnect", "code": 1006} if is_closed else messages.pop(0)
            if message["type"] == "websocket.receive":
                print(f"→ {message['text']}")
            elif message["type"] == "websocket.disconnect" and not is_closed:
                print("связь закрыта страницей")
            return message

        async def send(message):
            nonlocal is_closed
            if message["type"] == "websocket.accept":
                print("101 Switching Protocols")
            elif message["type"] == "websocket.send":
                text = message.get("text")
                print("←", text if text is not None else message["bytes"])
            elif message["type"] == "websocket.close" and not is_closed:
                is_closed = True
                print(f"связь закрыта сервером, код {message.get('code', 1000)}")

        try:
            await self.app(scope, receive, send)
        except Exception as error:
            print(f"ERROR: {self.explain(error)}")


# ---- The program ----


def split_files(source):
    """`# shop/routes.py` at the start of a line begins the next file; a program without such lines is main.py."""
    parts = re.split(r"^# ([\w/]+\.(?:py|toml|env|txt|html|json|csv))[ \t]*$\n?", source, flags=re.MULTILINE)
    if len(parts) == 1 or parts[0].strip():
        return {"main.py": source}, {"main.py": 0}
    files, starts, line = {}, {}, parts[0].count("\n")
    for name, text in zip(parts[1::2], parts[2::2]):
        line += 1
        files[name] = text
        starts[name] = line
        line += text.count("\n")
    return files, starts


class Program:
    def __init__(self, source):
        self.files, self.starts = split_files(source)
        shutil.rmtree(HOME, ignore_errors=True)
        for name, text in self.files.items():
            path = os.path.join(HOME, name)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as file:
                file.write(text)

    def place(self, path, line):
        """Where the line stands in the text of the lesson, or nothing for the code of a package."""
        name = os.path.relpath(path, HOME) if path.startswith(HOME) else path
        return (name, line + self.starts[name]) if name in self.starts else None

    def explain(self, error):
        """The last own line and the error itself: the frames of the packages say nothing to a learner."""
        own = [frame for frame in traceback.extract_tb(error.__traceback__) if self.place(frame.filename, frame.lineno)]
        text = "".join(traceback.format_exception_only(error)).strip()
        if not own:
            return text
        name, line = self.place(own[-1].filename, own[-1].lineno)
        return f"{text} ({name}, строка {line})"

    def trace(self, error):
        lines = ["Traceback (most recent call last):\n"]
        seen = set()
        while error is not None and id(error) not in seen:
            seen.add(id(error))
            for frame in traceback.extract_tb(error.__traceback__):
                place = self.place(frame.filename, frame.lineno)
                if place:
                    lines.append(f'  File "{place[0]}", line {place[1]}, in {frame.name}\n    {frame.line}\n')
            lines += traceback.format_exception_only(error)
            error = error.__cause__
            if error is not None:
                lines.append("\nПричина:\n")
        return "".join(lines)

    def compile(self):
        for name, text in self.files.items():
            if not name.endswith(".py"):
                continue
            try:
                compile(text, name, "exec")
            except SyntaxError as error:
                return {
                    "line": (error.lineno or 1) + self.starts[name],
                    "column": error.offset or 1,
                    "message": f"{type(error).__name__}: {error.msg}" + (f" ({name})" if len(self.files) > 1 else ""),
                }
        return None

    def run(self, requests):
        main = next(iter(self.files)) if "main.py" not in self.files else "main.py"
        path = os.path.join(HOME, main)
        is_test = not requests.strip() and any(re.search(r"^(?:async )?def test_", text, re.M) for text in self.files.values())
        if is_test:
            return self.test()
        module = types.ModuleType("__main__")
        module.__file__ = path
        sys.modules["__main__"] = module
        exec(compile(self.files[main], path, "exec"), module.__dict__)
        app = getattr(module, "app", None)
        if not requests.strip():
            return None
        if not callable(app):
            raise SystemExit("Запросы некому отдать: в программе нет переменной app с приложением.")
        run_async(Conversation(app, self.explain).run(requests))

    def test(self):
        _hide_colors()
        import pytest

        names = [name for name, text in self.files.items() if re.search(r"^(?:async )?def test_", text, re.M)]
        out, sys.stdout = sys.stdout, io.StringIO()
        try:
            with _outside_of_loop():
                code = pytest.main(["-q", "--no-header", "-p", "no:cacheprovider", "-p", "no:logging", "--rootdir", HOME, *names])
        finally:
            text, sys.stdout = sys.stdout.getvalue(), out
        # The time is different on every run.
        text = re.sub(r" in \d+(?:\.\d+)?s(?: \([\d:]+\))?", "", text).replace(HOME + "/", "")
        print(text.strip())
        if code not in (0, 1):
            raise SystemExit("Тесты не запустились.")


def run_program(source, requests, output):
    """Returns the same fields as python-harness.py. `output` makes a stream that keeps the text."""
    out, err = output(), output()
    result = {"outcome": "completed", "line": 0, "column": 0, "message": ""}
    program = Program(source)
    saved = sys.stdout, sys.stderr, sys.path[:], set(sys.modules), sys.modules.get("__main__"), dict(os.environ)
    problem = program.compile()
    if problem:
        return {**result, **problem, "outcome": "compile-error", "stdout": "", "stderr": ""}
    folder = os.getcwd()
    sys.stdout, sys.stderr = out, err
    sys.path.insert(0, HOME)
    sys.dont_write_bytecode = True
    importlib.invalidate_caches()
    os.chdir(HOME)
    handlers = logging.root.handlers[:]
    logging.root.handlers[:] = []
    level = logging.root.level
    try:
        program.run(requests)
    except SystemExit as error:
        if error.code not in (None, 0):
            result["outcome"] = "runtime-error"
            result["message"] = str(error.code)
    except Exception as error:
        result["outcome"] = "runtime-error"
        result["message"] = program.trace(error)
    except BaseException as error:
        result["outcome"] = "runtime-error"
        result["message"] = getattr(error, "lesson_message", None) or program.trace(error)
    finally:
        sys.stdout, sys.stderr, sys.path[:] = saved[:3]
        logging.root.handlers[:] = handlers
        logging.root.setLevel(level)
        os.environ.clear()
        os.environ.update(saved[5])
        os.chdir(folder)
        for name in set(sys.modules) - saved[3]:
            place = getattr(sys.modules[name], "__file__", None) or ""
            if place.startswith(HOME):
                del sys.modules[name]
        sys.modules["__main__"] = saved[4]
    result["stdout"] = out.text()
    result["stderr"] = err.text()
    return result
