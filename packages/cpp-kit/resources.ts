/** Files of the compiler's disk: a folder is an object, a file is its bytes. */
export type Tree = {[name: string]: Tree | Uint8Array};

/** Packs the disk into one file: the length of the list, the list of paths with sizes, the bytes. */
export function packTree(tree: Tree): Uint8Array {
    const files: {path: string; data: Uint8Array}[] = [];
    const visit = (folder: Tree, prefix: string) => {
        for (const [name, entry] of Object.entries(folder)) {
            if (entry instanceof Uint8Array) files.push({path: prefix + name, data: entry});
            else visit(entry, `${prefix}${name}/`);
        }
    };
    visit(tree, '');
    const list = new TextEncoder().encode(JSON.stringify(files.map(({path, data}) => [path, data.length])));
    const packed = new Uint8Array(4 + list.length + files.reduce((total, {data}) => total + data.length, 0));
    new DataView(packed.buffer).setUint32(0, list.length);
    packed.set(list, 4);
    let offset = 4 + list.length;
    for (const {data} of files) {
        packed.set(data, offset);
        offset += data.length;
    }
    return packed;
}

export function unpackTree(packed: Uint8Array): Tree {
    const length = new DataView(packed.buffer, packed.byteOffset).getUint32(0);
    const list = JSON.parse(new TextDecoder().decode(packed.subarray(4, 4 + length))) as [string, number][];
    const root: Tree = {};
    let offset = 4 + length;
    for (const [path, size] of list) {
        const names = path.split('/');
        const file = names.pop() as string;
        let folder = root;
        for (const name of names) folder = (folder[name] ??= {}) as Tree;
        folder[file] = packed.subarray(offset, offset + size);
        offset += size;
    }
    return root;
}
