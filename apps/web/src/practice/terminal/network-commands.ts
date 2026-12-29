import {fail, need, option, type Call, type Command} from './command.ts';
import type {GuestHost, LiveService, TerminalHost, TerminalPage} from './computer.ts';
import {writeFile} from './computer.ts';
import {findPublished} from './docker/container.ts';

const reasons: Record<number, string> = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    301: 'Moved Permanently',
    302: 'Found',
    304: 'Not Modified',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    409: 'Conflict',
    422: 'Unprocessable Content',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
};

const certificateProblems = {
    expired: 'certificate has expired',
    'wrong-host': 'certificate was issued for another host',
    'self-signed': 'self-signed certificate',
};

function findHost(call: Call, name: string): TerminalHost | GuestHost {
    const {guest} = call.state;
    if (guest) return guest.findHost(name) ?? fail(call, 'network', `Could not resolve host: ${name}`, 6);
    const local = name === 'localhost' || name === '127.0.0.1';
    const host = call.state.setup.hosts?.find(
        item => item.name === (local ? 'localhost' : name) || item.address === name,
    );
    if (local) return host ?? {name: 'localhost', address: '127.0.0.1'};
    if (!host) fail(call, 'network', `Could not resolve host: ${name}`, 6);
    return host;
}

/** JSON is compared by its meaning, so spaces and the order of fields do not matter. */
export function isSameBody(left: string, right: string): boolean {
    const normal = (text: string) => {
        try {
            const sort = (_: string, value: unknown) =>
                value && typeof value === 'object' && !Array.isArray(value)
                    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
                    : value;
            return JSON.stringify(JSON.parse(text), sort);
        } catch {
            return text.trim();
        }
    };
    return normal(left) === normal(right);
}

export const hasHeaders = (actual: Record<string, string>, wanted: Record<string, string> = {}) =>
    Object.entries(wanted).every(([name, value]) => actual[name.toLowerCase()] === value);

/** Behind this port stands a container and not a page of the exercise. */
const isLive = (service: object): service is LiveService => 'onAnswer' in service;

interface Request {
    method: string;
    headers: Record<string, string>;
    body: string;
}

/** Sends one pretend request and remembers it: a goal may ask for what reached the host. */
function send(call: Call, address: string, {method, headers, body}: Request): {url: string; page: TerminalPage} {
    const {state} = call;
    const parsed = /^(?:(https?):\/\/)?([^/:?]+)(?::(\d+))?([/?].*)?$/i.exec(address);
    if (!parsed) fail(call, 'unsupported', `unsupported address: ${address}`);
    const secure = parsed[1]?.toLowerCase() === 'https';
    const host = findHost(call, parsed[2]);
    const standardPort = secure ? 443 : 80;
    const port = Number(parsed[3] ?? standardPort);
    const path = (parsed[4] ?? '/').replace(/^\?/, '/?');
    const where = `Failed to connect to ${parsed[2]} port ${port}`;
    if (host.down) fail(call, 'network', `${where}: Connection timed out`, 28);
    const published = host.name === 'localhost' && !state.guest ? findPublished(state, port) : undefined;
    const service = published ?? host.services?.find(item => item.port === port);
    const listens = published || host.name !== 'localhost' || state.processes.some(process => process.port === port);
    const live = service && isLive(service) ? service : undefined;
    if (live?.isDeaf) fail(call, 'network', 'Recv failure: Connection reset by peer', 56);
    if (!service || !listens) fail(call, 'network', `${where}: Connection refused`, 7);
    if (secure && !service.certificate) fail(call, 'network', `${parsed[2]}:${port} does not speak HTTPS`, 35);
    if (!secure && service.certificate) fail(call, 'network', `${parsed[2]}:${port} speaks only HTTPS`, 52);
    if (service.certificate && service.certificate !== 'valid') {
        fail(call, 'network', `SSL certificate problem: ${certificateProblems[service.certificate]}`, 60);
    }
    // HEAD asks for the same page without its body.
    const wanted = method === 'HEAD' ? 'GET' : method;
    const samePath = service.pages.filter(page => page.path === path);
    const page = samePath.find(
        item =>
            (item.method ?? 'GET') === wanted &&
            !state.answered.has(item) &&
            hasHeaders(headers, item.headers) &&
            (item.sent === undefined || isSameBody(item.sent, body)),
    ) ?? {
        path,
        status: samePath.length && samePath.every(item => (item.method ?? 'GET') !== wanted) ? 405 : 404,
        body:
            samePath.length && samePath.every(item => (item.method ?? 'GET') !== wanted)
                ? 'Method Not Allowed'
                : 'Not Found',
    };
    if (page.once) state.answered.add(page);
    live?.onAnswer?.(method, path, page, body);
    const url = `${secure ? 'https' : 'http'}://${host.name}${port === standardPort ? '' : `:${port}`}${path}`;
    state.requests.push({method, url, headers, body, status: page.status});
    if (page.lost) fail(call, 'network', 'Operation timed out: the request was sent, but no answer came', 28);
    return {url, page};
}

export const networkCommands: Command[] = [
    {
        names: ['nslookup', 'resolve-dnsname'],
        usage: 'nslookup <host>',
        run: call => {
            need(call, 1);
            const host = findHost(call, call.values[0]);
            return `Name:    ${host.name}\nAddress: ${host.address}\n`;
        },
    },
    {
        names: ['ping', 'test-connection'],
        usage: 'ping <host>',
        run: call => {
            need(call, 1);
            const host = findHost(call, call.values[0]);
            if (host.down) fail(call, 'network', `${host.name} (${host.address}): Request timed out`);
            return `Reply from ${host.name} (${host.address}): time=12 ms\n`;
        },
    },
    {
        names: ['curl'],
        usage: 'curl [-i] [-L] [-f] [-X method] [-H "Name: value"] [-d body] <url>',
        flags: ['-i', '-I', '-L', '-f', '-s'],
        options: ['-X', '-H', '-d', '--request', '--header', '--data'],
        run: call => {
            need(call, 1);
            const body = option(call, '-d', '--data');
            const headers: Record<string, string> = {};
            for (const line of [...(call.options.get('-H') ?? []), ...(call.options.get('--header') ?? [])]) {
                const match = /^([\w-]+):\s*(.*)$/.exec(line);
                if (!match) fail(call, 'usage', `a header is written as "Name: value", got "${line}"`);
                headers[match[1].toLowerCase()] = match[2];
            }
            if (body !== undefined) headers['content-type'] ??= 'application/x-www-form-urlencoded';
            const onlyHeaders = call.flags.has('-I');
            const method =
                option(call, '-X', '--request')?.toUpperCase() ??
                (onlyHeaders ? 'HEAD' : body === undefined ? 'GET' : 'POST');
            let answer = send(call, call.values[0], {method, headers, body: body ?? ''});
            let output = '';
            for (let hops = 0; ; hops++) {
                const {status, responseHeaders = {}} = answer.page;
                if (call.flags.has('-i') || onlyHeaders) {
                    output += `HTTP/1.1 ${status} ${reasons[status] ?? ''}`.trimEnd() + '\n';
                    output +=
                        Object.entries(responseHeaders)
                            .map(([name, value]) => `${name}: ${value}\n`)
                            .join('') + '\n';
                }
                const location = Object.entries(responseHeaders).find(
                    ([name]) => name.toLowerCase() === 'location',
                )?.[1];
                if (!call.flags.has('-L') || status < 300 || status > 399 || !location) break;
                if (hops === 5) fail(call, 'network', 'Too many redirects', 47);
                const next = location.startsWith('/') ? new URL(location, answer.url).href : location;
                answer = send(call, next, {method: method === 'HEAD' ? 'HEAD' : 'GET', headers, body: ''});
            }
            if (call.flags.has('-f') && answer.page.status >= 400) {
                fail(call, 'network', `The requested URL returned error: ${answer.page.status}`, 22);
            }
            return onlyHeaders || !answer.page.body ? output : output + answer.page.body.replace(/\n?$/, '\n');
        },
    },
    {
        names: ['wget'],
        usage: 'wget -qO- <url>',
        raw: true,
        run: call => {
            const address = call.values.find((item, index) => !item.startsWith('-') && call.values[index - 1] !== '-O');
            if (!address) fail(call, 'usage', 'missing URL');
            const {page, url} = send(call, address, {
                method: call.values.includes('--spider') ? 'HEAD' : 'GET',
                headers: {},
                body: '',
            });
            if (page.status >= 400)
                fail(
                    call,
                    'network',
                    `server returned error: HTTP/1.1 ${page.status} ${reasons[page.status] ?? ''}`,
                    8,
                );
            if (call.values.includes('--spider')) return '';
            const body = page.body.replace(/\n?$/, '\n');
            if (call.values.some(item => /^-q?O-$/.test(item))) return body;
            const named = call.values[call.values.indexOf('-O') + 1];
            writeFile(
                call.state,
                'wget',
                call.values.includes('-O') ? named : new URL(url).pathname.split('/').at(-1) || 'index.html',
                body,
            );
            return '';
        },
    },
    {
        names: ['invoke-webrequest', 'invoke-restmethod'],
        usage: 'Invoke-RestMethod [-Method Get] [-Body text] [-ContentType type] <url>',
        flags: ['-uri'],
        options: ['-method', '-body', '-contenttype'],
        run: call => {
            need(call, 1);
            const type = option(call, '-contenttype');
            const {page} = send(call, call.values[0], {
                method: (option(call, '-method') ?? 'get').toUpperCase(),
                headers: type === undefined ? {} : {'content-type': type},
                body: option(call, '-body') ?? '',
            });
            if (page.status >= 400) {
                fail(
                    call,
                    'network',
                    `Response status code does not indicate success: ${page.status} (${reasons[page.status] ?? ''})`,
                );
            }
            return page.body && page.body.replace(/\n?$/, '\n');
        },
    },
];
