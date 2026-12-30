export type Fixtures = Record<string, unknown>;
type Use = (value: unknown) => Promise<void>;
type FixtureBody = (fixtures: Fixtures, use: Use) => Promise<unknown>;
export type FixtureDefinition = FixtureBody | unknown | [FixtureBody | unknown, {auto?: boolean; option?: boolean}];
type Layer = Record<string, FixtureDefinition>;

/** Playwright reads the names of the fixtures from the text of the function, and so does this. */
function readNames(action: (...args: never[]) => unknown): string[] {
    const text = String(action).replace(/\/\*.*?\*\//gs, '');
    const inside = /^(?:async\s*)?(?:function\s*\w*\s*)?\(\s*(?:\{([^}]*)\}|(\w+))?/.exec(text);
    if (inside?.[2] && action.length)
        throw new Error(`First argument must use the object destructuring pattern: ${inside[2]}`);
    return (inside?.[1] ?? '')
        .split(',')
        .map(name => name.split(/[:=]/)[0].trim())
        .filter(Boolean);
}

const unpack = (definition: FixtureDefinition) =>
    Array.isArray(definition) && definition.length === 2 && typeof definition[1] === 'object' && definition[1] !== null
        ? {body: definition[0] as unknown, isAutomatic: Boolean((definition[1] as {auto?: boolean}).auto)}
        : {body: definition, isAutomatic: false};

/** Makes the fixtures of one test when they are asked for and puts them away in the reverse order. */
export function createFixtures(builtIn: Record<string, () => Promise<unknown>>) {
    let values = new Map<string, Promise<unknown>>();
    let endings: (() => Promise<void>)[] = [];

    /** A layer may build its `page` from the `page` of the layer below. */
    function find(name: string, layers: Layer[]): Promise<unknown> {
        const level = layers.findLastIndex(layer => Object.hasOwn(layer, name));
        const key = `${level} ${name}`;
        const known = values.get(key);
        if (known) return known;
        const value = level < 0 ? findBuiltIn(name) : make(name, layers[level], layers, level);
        values.set(key, value);
        return value;
    }
    function findBuiltIn(name: string): Promise<unknown> {
        if (!Object.hasOwn(builtIn, name)) return Promise.reject(new Error(`Test has unknown parameter "${name}".`));
        return builtIn[name]();
    }
    async function make(name: string, layer: Layer, layers: Layer[], level: number): Promise<unknown> {
        const {body} = unpack(layer[name]);
        if (typeof body !== 'function') return body;
        const names = readNames(body as FixtureBody);
        const given: Fixtures = {};
        for (const other of names) given[other] = await find(other, other === name ? layers.slice(0, level) : layers);
        return new Promise((resolve, reject) => {
            let release = () => {};
            const work = (body as FixtureBody)(given, value => {
                resolve(value);
                return new Promise<void>(done => (release = done));
            });
            work.catch(reject);
            endings.push(async () => {
                release();
                await work;
            });
        });
    }

    return {
        async call(action: (fixtures: Fixtures, info: object) => unknown, layers: Layer[], info: object) {
            const given: Fixtures = {};
            for (const name of readNames(action)) given[name] = await find(name, layers);
            return action(given, info);
        },
        async setUpAutomatic(layers: Layer[]) {
            for (const layer of layers)
                for (const [name, definition] of Object.entries(layer))
                    if (unpack(definition).isAutomatic) await find(name, layers);
        },
        async tearDown() {
            const last = endings.reverse();
            endings = [];
            values = new Map();
            for (const end of last) await end();
        },
    };
}
