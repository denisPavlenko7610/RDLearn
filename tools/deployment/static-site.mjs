// Turns apps/web/dist into a site that Cloudflare Pages can serve without ASP.NET (ADR-012).
import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {findPack, packsMetaName} from '../../apps/web/src/learning/content/exercise-packs.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const webDist = path.join(root, 'apps/web/dist');
export const staticSite = path.join(root, 'dist/static-site');
const siteWorker = path.join(root, 'tools/deployment/pages/site-worker.js');

/** Pages without generated HTML of their own; must match the list in Program.cs. */
export const clientRoutes = [
    '/start',
    '/practice',
    '/playground',
    '/progress',
    '/bookmarks',
    '/review',
    '/settings',
    '/projects',
    '/search',
    '/about',
    '/privacy',
    '/licenses',
    '/whats-new',
];

/** /support exists only when the build carries a Donatello address. */
function supportRoutes(source) {
    const file = path.join(source, 'support.json');
    if (!existsSync(file)) return [];
    return JSON.parse(readFileSync(file, 'utf8')).url ? ['/support'] : [];
}

/** The same content paths as in ASP.NET, answered with the prebuilt JSON. */
const redirects = `/api/v1/courses /content/courses.json 200
/api/v1/articles /content/articles.json 200
/api/v1/exercises /content/exercises.json 200
/api/v1/courses/:id /content/courses/:id.json 200
/api/v1/articles/:slug /content/articles/:slug.json 200
/api/v1/lessons/:course/:lesson /content/lessons/:course/:lesson.json 200
/directions/fullstack-dotnet /directions/backend-dotnet 301
/practice/* /playground 200
/check/* /playground 200
`;

/** Every pack holds about ten exercises now and may hold a hundred: the number of files does not grow with the courses. */
const packCount = 256;

function readJson(file) {
    return JSON.parse(readFileSync(file, 'utf8'));
}

/** Thousands of small files become a few hundred, because Cloudflare Pages takes 20 000 in all. */
function packExercises(target) {
    const directory = path.join(target, 'content', 'exercises');
    if (!existsSync(directory)) return;
    const packs = new Map();
    for (const name of readdirSync(directory).sort()) {
        const exercise = readJson(path.join(directory, name));
        const pack = findPack(exercise.id, packCount);
        packs.set(pack, {...packs.get(pack), [exercise.id]: exercise});
    }
    rmSync(directory, {recursive: true});
    mkdirSync(directory);
    for (const [pack, exercises] of packs)
        writeFileSync(path.join(directory, `${pack}.json`), JSON.stringify(exercises));
}

const plainNotFound = '<!doctype html><title>404</title><p>Not found</p>\n';

export function buildStaticSite(source = webDist, target = staticSite) {
    const shellPath = path.join(source, 'index.html');
    if (!existsSync(shellPath)) {
        throw new Error('Build apps/web first: its index.html is missing.');
    }
    const mark = html =>
        process.env.VITE_E2E
            ? html
            : html.replace('</title>', `</title><meta name="${packsMetaName}" content="${packCount}" />`);
    const shell = mark(readFileSync(shellPath, 'utf8'));
    rmSync(target, {recursive: true, force: true});
    cpSync(source, target, {recursive: true});
    // Browser tests replace the answer about one exercise, so their build keeps an address for each.
    if (!process.env.VITE_E2E) packExercises(target);
    writeFileSync(path.join(target, 'index.html'), shell);

    // Pages answers /learn with learn.html, but redirects it to /learn/ when only learn/index.html exists.
    for (const entry of readdirSync(target, {
        recursive: true,
        withFileTypes: true,
    })) {
        if (!entry.isFile() || entry.name !== 'index.html') continue;
        if (path.resolve(entry.parentPath) === path.resolve(target)) continue;
        const file = path.join(entry.parentPath, entry.name);
        writeFileSync(`${entry.parentPath}.html`, mark(readFileSync(file, 'utf8')));
        rmSync(file);
    }

    for (const route of [...clientRoutes, ...supportRoutes(source)]) {
        writeFileSync(path.join(target, `${route}.html`), shell);
    }

    // The visit counter (ADR-019) and the free quota of Firestore (ADR-037). Every other address stays a free static request.
    cpSync(siteWorker, path.join(target, '_worker.js'));
    writeFileSync(
        path.join(target, '_routes.json'),
        JSON.stringify({version: 1, include: ['/api/v1/visits', '/api/v1/cloud-usage'], exclude: []}),
    );

    // A root 404.html also turns off the Pages fallback that answers unknown paths with 200.
    writeFileSync(path.join(target, '404.html'), shell);
    for (const directory of ['api', 'assets', 'content']) {
        mkdirSync(path.join(target, directory), {recursive: true});
        writeFileSync(path.join(target, directory, '404.html'), plainNotFound);
    }
    writeFileSync(
        path.join(target, '_redirects'),
        redirects + (process.env.VITE_E2E ? '/api/v1/exercises/:id /content/exercises/:id.json 200\n' : ''),
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    buildStaticSite();
    console.log(`Static site: ${path.relative(root, staticSite)}`);
}
