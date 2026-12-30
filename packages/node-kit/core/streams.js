import {Buffer} from 'buffer';
import stream from 'readable-stream/lib/stream.js';
import {append, files, getContent, open, promises} from './files.js';
import {host} from './host.js';

export {stream};
const {Readable, Writable} = stream;

/** Reads a file in pieces, so a big one never lies in memory as a whole. */
class ReadStream extends Readable {
    constructor(name, options) {
        const {
            encoding,
            start = 0,
            end = Infinity,
            highWaterMark = 64 * 1024,
        } = typeof options === 'string' ? {encoding: options} : (options ?? {});
        super({highWaterMark, encoding});
        this.path = name;
        this.bytesRead = 0;
        this.position = start;
        this.last = end;
    }
    _construct(done) {
        host.poll(() => {
            try {
                this.place = open(this.path);
            } catch (error) {
                return done(error);
            }
            done();
            this.emit('open', 3);
            this.emit('ready');
        });
    }
    _read(size) {
        host.poll(() => {
            if (this.destroyed) return;
            const content = getContent(this.place) ?? Buffer.alloc(0);
            const chunk = content.subarray(this.position, Math.min(this.position + size, this.last + 1));
            this.position += chunk.length;
            this.bytesRead += chunk.length;
            this.push(chunk.length ? Buffer.from(chunk) : null);
        });
    }
}

class WriteStream extends Writable {
    constructor(name, options) {
        const {flags = 'w', highWaterMark = 64 * 1024} = typeof options === 'string' ? {} : (options ?? {});
        super({highWaterMark, decodeStrings: true});
        this.path = name;
        this.flags = flags;
        this.bytesWritten = 0;
    }
    _construct(done) {
        host.poll(() => {
            try {
                this.place = open(this.path, this.flags);
            } catch (error) {
                return done(error);
            }
            done();
            this.emit('open', 3);
            this.emit('ready');
        });
    }
    _write(chunk, encoding, done) {
        host.poll(() => {
            append(this.place, chunk);
            this.bytesWritten += chunk.length;
            done();
        });
    }
}
files.ReadStream = ReadStream;
files.WriteStream = WriteStream;
files.createReadStream = (name, options) => new ReadStream(name, options);
files.createWriteStream = (name, options) => new WriteStream(name, options);

class FileHandle {
    constructor(name, flags) {
        this.fd = 3;
        this.name = name;
        this.place = open(name, flags);
    }
    readFile(options) {
        return promises.readFile(this.place, options);
    }
    writeFile(content) {
        return promises.writeFile(this.place, content);
    }
    appendFile(content) {
        return promises.appendFile(this.place, content);
    }
    stat() {
        return promises.stat(this.place);
    }
    createReadStream(options) {
        return new ReadStream(this.place, options);
    }
    createWriteStream(options) {
        return new WriteStream(this.place, options);
    }
    readLines() {
        return createInterface({input: this.createReadStream()});
    }
    async close() {}
    async [Symbol.asyncDispose]() {}
}
promises.open = async (name, flags = 'r') => {
    await new Promise(resolve => host.poll(resolve));
    return new FileHandle(name, flags);
};

/** `node:readline` over a stream: a line at a time, by an event or by a loop. */
export class Interface extends stream.Readable {
    constructor({input}) {
        super({objectMode: true, read() {}});
        this.input = input;
        let rest = '';
        const give = line => (this.listenerCount('line') ? this.emit('line', line) : this.push(line));
        input.setEncoding?.('utf8');
        input.on('data', chunk => {
            const lines = (rest + chunk).split(/\r?\n/);
            rest = lines.pop();
            lines.forEach(give);
        });
        input.on('end', () => {
            if (rest) give(rest);
            this.close();
        });
        input.on('error', error => this.destroy(error));
    }
    /** The event `close` comes from the stream itself, when all the lines are read. */
    close() {
        if (this.isClosed) return;
        this.isClosed = true;
        this.push(null);
        if (this.listenerCount('line')) this.resume();
    }
}
export const createInterface = options => new Interface(options.input ? options : {input: options});
