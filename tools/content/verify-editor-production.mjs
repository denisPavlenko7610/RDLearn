import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const webRoot = path.join(root, 'apps', 'web');
const edgePath =
    process.env.RDLEARN_EDGE_PATH ??
    path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe');
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-cf078-'));
const previewPort = await getFreePort();
const browserPort = await getFreePort();
let previewProcess;
let browserProcess;
let pageConnection;
let previewOutput = '';
let browserOutput = '';
const browserErrors = [];
// Absent from the starter code, so finding it proves that the typed text arrived.
const typedMarker = 'qzxj';

async function getFreePort() {
    const server = net.createServer();
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    await new Promise((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
    return address.port;
}

async function waitForHttp(url, child, name, getOutput) {
    const started = Date.now();
    while (Date.now() - started < 30_000) {
        if (child.exitCode !== null && child.exitCode !== 0) {
            throw new Error(name + ' exited: ' + child.exitCode + '\n' + getOutput());
        }
        try {
            const response = await fetch(url);
            if (response.ok) return;
        } catch {
            // Wait for the preview server to become available.
        }
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw new Error('Timed out waiting for ' + name + '\n' + getOutput());
}

async function waitForPageWebSocket() {
    const started = Date.now();
    while (Date.now() - started < 30_000) {
        try {
            const response = await fetch('http://127.0.0.1:' + browserPort + '/json/list');
            const targets = await response.json();
            const page = targets.find(target => target.type === 'page');
            if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
        } catch {
            // Edge is still starting.
        }
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw new Error('Timed out waiting for the Edge DevTools page.\n' + browserOutput);
}

async function connect(url) {
    return new Promise((resolve, reject) => {
        const socket = new WebSocket(url);
        const pending = new Map();
        let nextId = 0;
        const timeout = setTimeout(() => reject(new Error('Could not connect to Edge DevTools WebSocket')), 10_000);

        socket.addEventListener(
            'open',
            () => {
                clearTimeout(timeout);
                resolve({
                    socket,
                    command(method, params = {}) {
                        const id = ++nextId;
                        return new Promise((commandResolve, commandReject) => {
                            const commandTimeout = setTimeout(() => {
                                pending.delete(id);
                                commandReject(new Error('DevTools command timed out: ' + method));
                            }, 10_000);
                            pending.set(id, {
                                resolve: value => {
                                    clearTimeout(commandTimeout);
                                    commandResolve(value);
                                },
                                reject: error => {
                                    clearTimeout(commandTimeout);
                                    commandReject(error);
                                },
                            });
                            socket.send(JSON.stringify({id, method, params}));
                        });
                    },
                });
            },
            {once: true},
        );
        socket.addEventListener('error', () => reject(new Error('Could not connect to Edge DevTools WebSocket')), {
            once: true,
        });
        socket.addEventListener('message', event => {
            let message;
            try {
                message = JSON.parse(String(event.data));
            } catch {
                return;
            }
            if (message.method === 'Runtime.exceptionThrown') {
                browserErrors.push(message.params.exceptionDetails.text ?? 'Uncaught browser exception');
            }
            if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
                browserErrors.push(message.params.args.map(argument => argument.value ?? argument.description).join(' '));
            }
            const request = pending.get(message.id);
            if (!request) return;
            pending.delete(message.id);
            if (message.error) request.reject(new Error(message.error.message));
            else request.resolve(message.result);
        });
    });
}

async function evaluate(expression) {
    const result = await pageConnection.command('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text ?? 'Browser evaluation failed.');
    return result.result?.value;
}

async function waitForEvaluation(expression, predicate, name) {
    const deadline = Date.now() + 30_000;
    let value;
    while (Date.now() < deadline) {
        value = await evaluate(expression);
        if (predicate(value)) return value;
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    throw new Error('Timed out waiting for ' + name + ': ' + JSON.stringify(value));
}

try {
    if (!existsSync(edgePath)) throw new Error('Microsoft Edge not found at ' + edgePath + '; set RDLEARN_EDGE_PATH.');

    const viteEntry = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
    previewProcess = spawn(
        process.execPath,
        [viteEntry, 'preview', '--host', '127.0.0.1', '--port', String(previewPort), '--strictPort'],
        {cwd: webRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']},
    );
    previewProcess.stdout.setEncoding('utf8').on('data', chunk => (previewOutput += chunk));
    previewProcess.stderr.setEncoding('utf8').on('data', chunk => (previewOutput += chunk));
    const appUrl = 'http://127.0.0.1:' + previewPort;
    await waitForHttp(appUrl, previewProcess, 'Vite preview', () => previewOutput.slice(-2_000));

    browserProcess = spawn(
        edgePath,
        [
            '--headless=new',
            '--disable-gpu',
            '--disable-background-networking',
            '--no-first-run',
            '--remote-allow-origins=*',
            '--remote-debugging-port=' + browserPort,
            '--user-data-dir=' + path.join(temporaryRoot, 'edge-profile'),
            'about:blank',
        ],
        {windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']},
    );
    browserProcess.stdout.setEncoding('utf8').on('data', chunk => (browserOutput += chunk));
    browserProcess.stderr.setEncoding('utf8').on('data', chunk => (browserOutput += chunk));
    pageConnection = await connect(await waitForPageWebSocket());
    await pageConnection.command('Page.enable');
    await pageConnection.command('Runtime.enable');
    await pageConnection.command('DOM.enable');

    // On a slow device the first page is left while it still creates the database. The browser then freezes that page,
    // and without openProgressDatabase the next one waits for the draft forever.
    await pageConnection.command('Emulation.setCPUThrottlingRate', {rate: 10});
    await pageConnection.command('Page.navigate', {url: appUrl + '/'});
    await waitForEvaluation(
        'document.readyState === "complete" && document.querySelector("#root")?.children.length > 0',
        Boolean,
        'home page',
    );
    const home = await evaluate(`(() => ({
        hasApp: Boolean(document.querySelector('#root')?.children.length),
        editorResources: performance.getEntriesByType('resource')
            .map(resource => resource.name)
            .filter(name => /CodeEditor|monaco|editor\\.api/i.test(name)),
    }))()`);

    await pageConnection.command('Page.navigate', {url: appUrl + '/playground'});
    await pageConnection.command('Emulation.setCPUThrottlingRate', {rate: 1});
    const playground = await waitForEvaluation(
        `(() => {
            const editor = document.querySelector('.monaco-editor');
            const tokens = editor?.querySelectorAll('.view-lines span[class*="mtk"]').length ?? 0;
            const textareas = [...(editor?.querySelectorAll('textarea') ?? [])].map(input => ({
                className: input.className,
                ariaLabel: input.getAttribute('aria-label'),
                role: input.getAttribute('role'),
                readOnly: input.readOnly,
            }));
            return {
                ready: Boolean(editor && document.querySelector('#runner-stdin')),
                editor: Boolean(editor),
                editorClasses: editor?.className ?? null,
                editorReadOnly: editor?.getAttribute('aria-readonly') ?? null,
                tokenCount: tokens,
                inputLabel: document.querySelector('label[for="runner-stdin"]')?.textContent?.trim() ?? null,
                editorLabel: editor?.querySelector('[aria-label]')?.getAttribute('aria-label') ?? null,
                textareas,
            };
        })()`,
        value => value?.ready && value.tokenCount > 0,
        'Monaco editor, C# tokens, and stdin field',
    );
    const databaseInfo = await evaluate(
        'indexedDB.databases ? indexedDB.databases().then(databases => databases.map(database => ({name: database.name, version: database.version}))) : "unsupported"',
    );
    // The editor is read-only until the saved draft loads and silently drops earlier key presses.
    // The stdin field uses the same flag; two frames let the editor apply it.
    await waitForEvaluation('document.querySelector("#runner-stdin")?.disabled === false', Boolean, 'loaded draft');
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
    const documentResult = await pageConnection.command('DOM.getDocument', {depth: -1});
    const inputArea = await pageConnection.command('DOM.querySelector', {
        nodeId: documentResult.root.nodeId,
        selector: '.monaco-editor .view-lines',
    });
    if (!inputArea.nodeId) throw new Error('Monaco view lines were not found.');
    const viewBounds = await evaluate(`(() => {
        const bounds = document.querySelector('.monaco-editor .view-lines').getBoundingClientRect();
        return {x: bounds.x + Math.min(bounds.width / 2, 80), y: bounds.y + 12};
    })()`);
    await pageConnection.command('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: viewBounds.x,
        y: viewBounds.y,
        button: 'left',
        clickCount: 1,
    });
    await pageConnection.command('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: viewBounds.x,
        y: viewBounds.y,
        button: 'left',
        clickCount: 1,
    });
    const focusState = await evaluate(`(() => ({
        activeTag: document.activeElement?.tagName ?? null,
        activeClass: document.activeElement?.className ?? null,
        activeReadOnly: document.activeElement?.readOnly ?? null,
    }))()`);
    for (const key of typedMarker) {
        const event = {key, code: 'Key' + key.toUpperCase(), windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0)};
        await pageConnection.command('Input.dispatchKeyEvent', {...event, type: 'keyDown'});
        await pageConnection.command('Input.dispatchKeyEvent', {...event, type: 'char', text: key, unmodifiedText: key});
        await pageConnection.command('Input.dispatchKeyEvent', {...event, type: 'keyUp'});
    }
    const editable = await waitForEvaluation(
        `document.querySelector('.monaco-editor .view-lines')?.textContent?.includes('${typedMarker}')`,
        Boolean,
        'Monaco text editing',
    );

    const draftSaved = await waitForEvaluation(
        `new Promise((resolve, reject) => {
            const opening = indexedDB.open('rdlearn-progress');
            opening.onerror = () => reject(opening.error);
            opening.onsuccess = () => {
                const database = opening.result;
                const reading = database.transaction('drafts').objectStore('drafts').getAll();
                reading.onerror = () => reject(reading.error);
                reading.onsuccess = () => {
                    database.close();
                    resolve(reading.result.some(draft => draft.source.includes('${typedMarker}')));
                };
            };
        })`,
        Boolean,
        'playground draft saved locally',
    );
    const previousTimeOrigin = await evaluate('performance.timeOrigin');
    await pageConnection.command('Page.navigate', {url: appUrl + '/playground'});
    const draftRestored = await waitForEvaluation(
        `performance.timeOrigin !== ${previousTimeOrigin} && document.querySelector('.monaco-editor .view-lines')?.textContent?.includes('${typedMarker}')`,
        Boolean,
        'playground draft restored after reload',
    );

    const report = {home, playground, databaseInfo, browserErrors, focusState, editable, draftSaved, draftRestored};
    console.log(JSON.stringify(report, null, 2));
    if (
        !home.hasApp ||
        home.editorResources.length > 0 ||
        !playground.editor ||
        playground.tokenCount === 0 ||
        !playground.editorLabel ||
        !editable ||
        !draftSaved ||
        !draftRestored
    ) {
        process.exitCode = 1;
    }
} catch (error) {
    console.error(error instanceof Error ? error.stack : String(error));
    process.exitCode = 1;
} finally {
    try {
        pageConnection?.socket.close();
    } catch {
        // Already closed.
    }
    for (const child of [browserProcess, previewProcess]) {
        if (!child || child.exitCode !== null) continue;
        child.kill();
        await Promise.race([
            new Promise(resolve => child.once('exit', resolve)),
            new Promise(resolve => setTimeout(resolve, 5_000)),
        ]);
    }
    await rm(temporaryRoot, {recursive: true, force: true, maxRetries: 8, retryDelay: 250});
}