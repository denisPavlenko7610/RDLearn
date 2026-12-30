# asyncio for lessons: the browser has no event loop of its own for Python, and nobody wants to wait for sleep().
# Time jumps to the next event, so the order and the measured seconds are the usual ones, and the answer comes at once.
import contextlib
import time


@contextlib.contextmanager
def lesson_loop(source):
    if "asyncio" not in source:
        yield
        return
    import asyncio
    from asyncio import base_events, events

    skipped = 0.0
    clocks = {name: getattr(time, name) for name in ("time", "monotonic", "perf_counter")}

    class Selector:
        def select(self, timeout):
            nonlocal skipped
            if timeout is None:
                raise RuntimeError("Все задачи ждут друг друга, и разбудить их некому: программа не закончилась бы никогда.")
            skipped += timeout
            return []

        def close(self):
            pass

    class LessonLoop(base_events.BaseEventLoop):
        def __init__(self):
            super().__init__()
            self._selector = Selector()

        def time(self):
            return clocks["monotonic"]() + skipped

        def _process_events(self, event_list):
            pass

        def _write_to_self(self):
            pass

        def run_in_executor(self, executor, func, *args):
            """There are no threads here, so the work is done in its turn."""
            future = self.create_future()

            def work():
                if future.cancelled():
                    return
                try:
                    future.set_result(func(*args))
                except BaseException as error:
                    future.set_exception(error)

            self.call_soon(work)
            return future

    running, new_loop = events._get_running_loop(), events.new_event_loop
    events._set_running_loop(None)
    events.new_event_loop = asyncio.new_event_loop = LessonLoop
    for name, clock in clocks.items():
        setattr(time, name, lambda clock=clock: clock() + skipped)
    try:
        yield
    finally:
        for name, clock in clocks.items():
            setattr(time, name, clock)
        events.new_event_loop = asyncio.new_event_loop = new_loop
        events._set_running_loop(running)
