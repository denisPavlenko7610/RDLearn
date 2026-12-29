import {hash} from '../git/repository.ts';
import type {FileTree, Image} from './model.ts';

interface Base {
    sizeMb: number;
    command?: string[];
    entrypoint?: string[];
    env?: Record<string, string>;
    users?: string[];
    ports?: number[];
    volumes?: string[];
    tools?: string[];
    files?: Record<string, string>;
    system: 'debian' | 'alpine' | 'empty';
}

const welcomePage = '<h1>Welcome to nginx!</h1>\n';
const helloText = 'Hello from Docker!\nThis message shows that your installation appears to be working correctly.\n';

const nginx = {
    command: ['nginx', '-g', 'daemon off;'],
    ports: [80],
    users: ['nginx'],
    tools: ['curl', 'nginx'],
    files: {
        '/usr/share/nginx/html/index.html': welcomePage,
        '/etc/nginx/conf.d/default.conf': 'server {\n    listen 80;\n    root /usr/share/nginx/html;\n}\n',
    },
};
const node = {command: ['node'], entrypoint: ['docker-entrypoint.sh'], users: ['node'], tools: ['node', 'npm']};
const python = {command: ['python3'], tools: ['python', 'pip']};
const postgres = {
    command: ['postgres'],
    entrypoint: ['docker-entrypoint.sh'],
    env: {PGDATA: '/var/lib/postgresql/18/docker'},
    users: ['postgres'],
    ports: [5432],
    // Since version 18 the whole folder is the volume, not its `data` part.
    volumes: ['/var/lib/postgresql'],
    tools: ['psql', 'pg_isready'],
};
const redis = {
    command: ['redis-server'],
    entrypoint: ['docker-entrypoint.sh'],
    users: ['redis'],
    ports: [6379],
    volumes: ['/data'],
    tools: ['redis-cli'],
};

/** Images everyone can pull. Sizes are those of the unpacked images, rounded. */
const bases: Record<string, Base> = {
    'hello-world:latest': {sizeMb: 0.02, command: ['/hello'], files: {'/hello': helloText}, system: 'empty'},
    'alpine:latest': {sizeMb: 9, command: ['/bin/sh'], system: 'alpine'},
    'alpine:3.23': {sizeMb: 9, command: ['/bin/sh'], system: 'alpine'},
    'ubuntu:latest': {sizeMb: 119, command: ['/bin/bash'], tools: ['bash'], system: 'debian'},
    'ubuntu:26.04': {sizeMb: 119, command: ['/bin/bash'], tools: ['bash'], system: 'debian'},
    'nginx:latest': {...nginx, sizeMb: 228, tools: ['bash', ...nginx.tools], system: 'debian'},
    'nginx:1.29': {...nginx, sizeMb: 228, tools: ['bash', ...nginx.tools], system: 'debian'},
    'nginx:1.29-alpine': {...nginx, sizeMb: 80, system: 'alpine'},
    'node:24': {...node, sizeMb: 1610, tools: ['bash', 'curl', 'git', ...node.tools], system: 'debian'},
    'node:24-slim': {...node, sizeMb: 330, tools: ['bash', ...node.tools], system: 'debian'},
    'node:24-alpine': {...node, sizeMb: 235, system: 'alpine'},
    'python:3.14': {...python, sizeMb: 1620, tools: ['bash', 'curl', 'git', ...python.tools], system: 'debian'},
    'python:3.14-slim': {...python, sizeMb: 180, tools: ['bash', ...python.tools], system: 'debian'},
    'mcr.microsoft.com/dotnet/sdk:10.0': {
        sizeMb: 1260,
        command: ['bash'],
        users: ['app'],
        tools: ['bash', 'curl', 'git', 'dotnet', 'dotnet-sdk'],
        system: 'debian',
    },
    'mcr.microsoft.com/dotnet/aspnet:10.0': {
        sizeMb: 330,
        command: ['bash'],
        env: {ASPNETCORE_HTTP_PORTS: '8080', APP_UID: '1654'},
        users: ['app', '1654'],
        tools: ['bash', 'dotnet'],
        system: 'debian',
    },
    'mcr.microsoft.com/dotnet/aspnet:10.0-alpine': {
        sizeMb: 160,
        command: ['/bin/sh'],
        env: {ASPNETCORE_HTTP_PORTS: '8080', APP_UID: '1654'},
        users: ['app', '1654'],
        tools: ['dotnet'],
        system: 'alpine',
    },
    'postgres:18': {...postgres, sizeMb: 640, tools: ['bash', ...postgres.tools], system: 'debian'},
    'postgres:18-alpine': {...postgres, sizeMb: 400, tools: ['bash', ...postgres.tools], system: 'alpine'},
    'redis:8': {...redis, sizeMb: 200, tools: ['bash', ...redis.tools], system: 'debian'},
    'redis:8-alpine': {...redis, sizeMb: 100, system: 'alpine'},
};

/** Every folder on the way to a file. */
export function growTree(files: Iterable<readonly [string, string | null]>): FileTree {
    const tree: FileTree = new Map([['/', null]]);
    for (const [path, text] of files) {
        const parts = path.split('/').slice(1, -1);
        parts.forEach((_, index) => tree.set(`/${parts.slice(0, index + 1).join('/')}`, null));
        tree.set(path, text);
    }
    return tree;
}

const systemFiles: Record<Base['system'], Record<string, string | null>> = {
    debian: {'/etc/os-release': 'ID=debian\n', '/root': null, '/tmp': null},
    alpine: {'/etc/os-release': 'ID=alpine\n', '/root': null, '/tmp': null},
    empty: {},
};

export function findBase(name: string): Image | undefined {
    if (!Object.hasOwn(bases, name)) return undefined;
    const {sizeMb, command = [], entrypoint = [], env = {}, users = [], ports = [], ...rest} = bases[name];
    const {volumes = [], tools = [], files = {}, system} = rest;
    return {
        id: hash(`base ${name}`),
        layers: [{step: `FROM ${name}`, sizeMb}],
        files: growTree([...Object.entries(systemFiles[system]), ...Object.entries(files)]),
        env: {PATH: '/usr/local/bin:/usr/bin:/bin', ...env},
        workdir: '/',
        entrypoint,
        command,
        user: 'root',
        users: ['root', ...users],
        owners: {},
        ports,
        volumes,
        tools: system === 'empty' ? [] : ['sh', system === 'alpine' ? 'apk' : 'apt-get', ...tools],
    };
}

/** Names of the images that anyone can pull, for the message about a wrong tag. */
export const listBases = () => Object.keys(bases);

/** `nginx` means `nginx:latest`, `docker.io/library/nginx` means `nginx`. */
export function fullName(name: string): string {
    const short = name.replace(/^docker\.io\//, '').replace(/^library\//, '');
    return /:[^/]+$/.test(short) ? short : `${short}:latest`;
}
