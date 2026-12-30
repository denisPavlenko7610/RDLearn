// Runs lessons about data in the same Python as the browser: tables lie next to the program, charts become pictures.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPandas} from '../../../tools/content/pandas-programs.mjs';
import {isRunnerResult} from '../../../packages/runner-protocol/protocol.ts';

const run = await createPandas();

test('a program reads the tables of the lessons and every run starts clean', async () => {
    const source = `import os
import pandas as pd

print(len(pd.read_csv("robots.csv")), pd.get_option("display.max_rows"), os.path.exists("mine.csv"))
pd.set_option("display.max_rows", 5)
pd.DataFrame({"a": [1]}).to_csv("mine.csv")
`;
    await run(source);
    const {outcome, fullStdout, pictures} = await run(source);
    assert.equal(outcome, 'completed');
    assert.equal(fullStdout, '10 60 False\n');
    assert.equal(pictures, undefined);
});

test('charts become pictures with a title, shown or forgotten', async () => {
    const {pictures, fullStdout} = await run(`import matplotlib.pyplot as plt

fig, ax = plt.subplots()
ax.plot([1, 2], [3, 4])
ax.set_title("Дождь")
plt.show()
print(plt.get_fignums())
plt.bar(["а"], [1])
`);
    assert.equal(fullStdout, '[]\n');
    assert.deepEqual(
        pictures.map(({title}) => title),
        ['Дождь', ''],
    );
    assert.equal(Buffer.from(pictures[0].data, 'base64').subarray(1, 4).toString(), 'PNG');
    const result = {id: 'a', status: 'success', stdout: '', stderr: '', diagnostics: [], tests: [], durationMs: 1};
    assert.equal(isRunnerResult({...result, pictures}), true);
    assert.equal(isRunnerResult({...result, pictures: [{data: '"><script>', title: ''}]}), false);
});

test('an error inside pandas shows only the lines of the learner', async () => {
    const {outcome, stderr} = await run('import pandas as pd\n\ntable = pd.read_csv("robots.csv")\ntable["price"]\n');
    assert.equal(outcome, 'runtime-error');
    assert.match(
        stderr,
        /^Traceback.*\n {2}File "main\.py", line 4, in <module>\n {4}table\["price"\]\n.*\nKeyError: 'price'\n$/,
    );
});

test('a warning about the code of the learner names its line', async () => {
    const {stderr} = await run('import warnings\n\nwarnings.warn("осторожно")\n');
    assert.equal(stderr, 'main.py:3: UserWarning: осторожно\n');
});
