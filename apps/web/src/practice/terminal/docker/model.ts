import type {TerminalPage} from '../computer.ts';

export type FileTree = Map<string, string | null>;

/** How a program inside an image behaves; an exercise describes the programs of its own images. */
export interface DockerProgram {
    /** The whole line that starts it: `node server.js`. */
    command: string;
    /** The port it listens on inside the container. */
    port?: number;
    /** Listens only on 127.0.0.1, so nothing outside the container reaches it. */
    local?: true;
    pages?: TerminalPage[];
    /** What it prints at the start; `$NAME` is a variable of the container. */
    log?: string;
    /** Variables without which it ends with code 1. */
    env?: string[];
    /** A file it has to read. */
    needs?: string;
    /** `db:5432` or `$DB_HOST:5432`: another container it must reach at the start. */
    connects?: string;
    /** Files it makes at the start unless they are there. */
    writes?: Record<string, string>;
    /** It is a task and not a server: it ends with this code. */
    exits?: number;
    memoryMb?: number;
}

export interface DockerSetup {
    programs?: DockerProgram[];
    /** Registries that already know the learner. */
    accounts?: string[];
}

export interface Layer {
    /** The instruction that made it. */
    step: string;
    sizeMb: number;
}

export interface Image {
    id: string;
    layers: Layer[];
    files: FileTree;
    env: Record<string, string>;
    workdir: string;
    entrypoint: string[];
    command: string[];
    user: string;
    users: string[];
    /** Folders and files that belong to someone other than root. */
    owners: Record<string, string>;
    ports: number[];
    volumes: string[];
    /** Programs beside the usual ones: `node`, `npm`, `curl`, `bash`. */
    tools: string[];
    health?: string;
}

export type ContainerStatus = 'created' | 'running' | 'exited' | 'restarting' | 'paused';

export interface Mount {
    /** The name of a volume or a folder of the computer. */
    source: string;
    target: string;
    kind: 'volume' | 'bind';
    readOnly: boolean;
}

export interface ContainerOptions {
    env: Record<string, string>;
    ports: {host: number; inside: number}[];
    mounts: Mount[];
    networks: string[];
    /** Other names in the network: the name of a compose service. */
    aliases: string[];
    restart: string;
    memoryMb?: number;
    user?: string;
    workdir?: string;
    entrypoint?: string[];
    command?: string[];
    health?: string;
    autoRemove: boolean;
    labels: Record<string, string>;
}

export interface Container extends ContainerOptions {
    id: string;
    name: string;
    imageName: string;
    image: Image;
    files: FileTree;
    status: ContainerStatus;
    code: number;
    log: string;
    outOfMemory?: true;
    /** A database fills its folder at the first start and refuses everyone until the command ends. */
    warming?: true;
    /** What Redis had on the disk before the changes it still keeps in memory; `null` for no file. */
    lastSaved?: string | null;
    /** Started with `-t`, so a lonely shell waits instead of ending. */
    terminal: boolean;
}

export interface Volume {
    files: FileTree;
    labels: Record<string, string>;
}

export interface DockerState {
    /** `menu:1` to an image; several names may lead to one image. */
    images: Map<string, Image>;
    containers: Container[];
    volumes: Map<string, Volume>;
    networks: Map<string, {labels: Record<string, string>}>;
    /** Results of build steps by everything they depend on. */
    cache: Map<string, Image>;
    /** Steps that the last build took from the cache and did again. */
    lastBuild: {cached: string[]; done: string[]};
    /** What others can pull. */
    registry: Map<string, Image>;
    accounts: Set<string>;
    counter: number;
    /** Names of the containers that were removed. */
    removed: string[];
}

export const builtInNetworks = ['bridge', 'host', 'none'];

export const createDockerState = (accounts: readonly string[] = []): DockerState => ({
    images: new Map(),
    containers: [],
    volumes: new Map(),
    networks: new Map(builtInNetworks.map(name => [name, {labels: {}}])),
    cache: new Map(),
    lastBuild: {cached: [], done: []},
    registry: new Map(),
    accounts: new Set(accounts),
    counter: 0,
    removed: [],
});

export const sizeOf = (image: Image) => image.layers.reduce((sum, layer) => sum + layer.sizeMb, 0);
