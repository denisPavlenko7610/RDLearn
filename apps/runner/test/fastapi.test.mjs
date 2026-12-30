// Runs lessons of FastAPI in the same Python as the browser: requests go to the application without a network.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFastApi} from '../../../tools/content/fastapi-programs.mjs';
import {findGroups} from '../../../packages/python-kit/groups.ts';

const execute = await createFastApi();
const run = (source, requests = '') => execute(source, {requests});

const app = `from fastapi import FastAPI

app = FastAPI()
seen = []


@app.get("/hello")
def hello(name: str):
    seen.append(name)
    return {"name": name, "count": len(seen)}
`;

test('requests are answered and errors point at the line of the learner', async () => {
    const {outcome, fullStdout} = await run(
        `${app}

@app.get("/broken")
def broken():
    return 1 / 0
`,
        'GET /hello?name=Мира\n\nGET /hello\n\nGET /broken',
    );
    assert.equal(outcome, 'completed');
    assert.match(fullStdout, /^GET \/hello\?name=Мира\n200 OK\n\{"name":"Мира","count":1\}\n\nGET \/hello\n422 /);
    assert.match(fullStdout, /ERROR: ZeroDivisionError: division by zero \(main\.py, строка 15\)\n$/);
});

test('programs do not see each other', async () => {
    const request = 'GET /hello?name=a';
    assert.equal((await run(app, request)).fullStdout, (await run(app, request)).fullStdout);
    const settings =
        'import os\nprint(os.environ.get("CITY"))\nos.environ["CITY"] = "A"\nopen("note.txt", "w").close()\n';
    await run(settings);
    assert.equal(
        (await run(settings.replace('os.environ["CITY"]', 'print(os.listdir()); os.environ["CITY"]'))).fullStdout,
        "None\n['main.py']\n",
    );
});

test('a value of an answer, cookies and forms work in the next request', async () => {
    const source = `from typing import Annotated
from fastapi import Cookie, FastAPI, Form, Header, Response

app = FastAPI()


@app.post("/login")
def login(name: Annotated[str, Form()], response: Response):
    response.set_cookie("sid", "7")
    return {"token": name * 40}


@app.get("/me")
def me(sid: Annotated[str, Cookie()], x_token: Annotated[str, Header()]):
    return [sid, len(x_token)]
`;
    const {fullStdout} = await run(
        source,
        'POST /login\nContent-Type: application/x-www-form-urlencoded\nname=ab\n\nGET /me\nX-Token: {{token}}',
    );
    assert.match(fullStdout, /\{"token":"abababababab…"\}/);
    assert.match(fullStdout, /\["7",80\]\n$/);
});

test('files, a database and pytest', async () => {
    const source = `# store.py
from sqlalchemy import create_engine, text

engine = create_engine("sqlite:///store.db")


def count() -> int:
    with engine.connect() as connection:
        return connection.scalar(text("SELECT 40 + 2"))


# test_store.py
from store import count


def test_count():
    assert count() == 42


def test_wrong():
    assert count() == 41
`;
    const {outcome, fullStdout} = await run(source);
    assert.equal(outcome, 'completed');
    assert.match(fullStdout, /assert 42 == 41/);
    assert.match(fullStdout, /1 failed, 1 passed\n$/);
});

test('mistakes of a program are explained', async () => {
    const broken = await run('from fastapi import FastAPI\napp = FastAPI(\n');
    assert.equal(broken.outcome, 'compile-error');
    assert.equal(broken.diagnostics[0].line, 2);
    assert.match((await run('print(1)\n', 'GET /')).stderr, /нет переменной app/);
    const endless = await run('while True:\n    print("шум")\n');
    assert.equal(endless.outcome, 'runtime-error');
    assert.match(endless.stderr, /слишком много/);
});

test('timers keep their order even when the program was busy', async () => {
    const source = `import asyncio
import time


async def ring(name, seconds):
    await asyncio.sleep(seconds)
    print(name)


async def main():
    first = asyncio.gather(ring("b", 0.02), ring("a", 0.01))
    await asyncio.sleep(0)
    time.sleep(0.05)
    await first


asyncio.run(main())
`;
    assert.equal((await run(source)).fullStdout, 'a\nb\n');
});

test('a program downloads only the packages that it names', () => {
    assert.deepEqual(findGroups('from fastapi import FastAPI'), ['web']);
    assert.deepEqual(findGroups('from sqlalchemy import text\n\n\ndef test_a():\n    pass'), [
        'web',
        'database',
        'testing',
    ]);
});
