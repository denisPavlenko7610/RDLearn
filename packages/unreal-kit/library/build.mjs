// Compiles the bodies of the engine model into library/engine.o.gz: node packages/unreal-kit/library/build.mjs
// Run it after a change in engine/. It takes a minute, so the result stays in the repository; a test compares the versions.
import {writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {compileArguments} from '../../cpp-kit/arguments.ts';
import {runTool} from '../../cpp-kit/clang.ts';
import {openToolkit} from '../../cpp-kit/toolkit.ts';
import {engineVersion, readEngine} from '../toolkit.ts';

const {clang} = await openToolkit();
const engine = await readEngine();
const sources = Object.keys(engine).filter(name => name.endsWith('.cpp'));
const objects = {};
for (const name of sources) {
    const args = [...compileArguments('cpp', {checked: false}), '-Os', '-emit-obj', '-x', 'c++', name, '-o', `${name}.o`];
    const {files, log} = await runTool(clang, args, engine);
    if (!files) throw new Error(log);
    objects[`${name}.o`] = files[`${name}.o`];
    console.log(name, objects[`${name}.o`].length);
}
const {files, log} = await runTool(clang, ['wasm-ld', '-m', 'wasm32', '-r', ...Object.keys(objects), '-o', 'engine.o'], objects);
if (!files) throw new Error(log);
const packed = gzipSync(files['engine.o'], {level: 9});
packed[9] = 255; // The mark of the operating system would differ between computers.
await writeFile(new URL('engine.o.gz', import.meta.url), packed);
await writeFile(new URL('version.txt', import.meta.url), `${await engineVersion()}\n`);
console.log('engine.o.gz', packed.length);
