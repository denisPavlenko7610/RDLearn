// Deletes cloud copies nobody has opened for a year. How to run it: Docs/17_DEPLOYMENT.md.
import path from 'node:path';
import {createInterface} from 'node:readline/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createGoogleClient, readServiceAccount, serviceAccountToken} from './google-client.mjs';

/** Never less than twelve calendar months, leap years included. */
export const inactiveMs = 366 * 24 * 60 * 60 * 1000;
/** One learner costs one of the 20 000 free deletions a day; the learners need the rest. */
export const maxPerRun = 5_000;
const sampleSize = 100;
const parallel = 5;

/**
 * A visit is written to the copy at most once in 30 days, so the last sign of life of the account counts as well.
 * An account without a copy is what an interrupted run leaves behind.
 */
export async function findInactive(client, now = Date.now()) {
    const cutoff = now - inactiveMs;
    const copies = new Map();
    for await (const {uid, lastSeenAt} of client.listCopies()) copies.set(uid, lastSeenAt);
    const active = new Set();
    const leftovers = [];
    for await (const {uid, activeAt} of client.listAccounts()) {
        if (activeAt === null || activeAt >= cutoff) active.add(uid);
        else if (!copies.has(uid)) leftovers.push(uid);
    }

    const undated = [...copies.values()].filter(lastSeenAt => lastSeenAt === null).length;
    const inactive = [...copies]
        .filter(([uid, lastSeenAt]) => lastSeenAt !== null && lastSeenAt < cutoff && !active.has(uid))
        .sort(([, left], [, right]) => left - right)
        .map(([uid]) => uid);
    return {cutoff, total: copies.size, undated, copies: inactive, leftovers};
}

/** Every copy read counts against the daily quota, so the size is estimated from a sample. */
export async function estimateBytes(client, uids) {
    const step = Math.max(1, uids.length / sampleSize);
    const sample = Array.from({length: Math.min(uids.length, sampleSize)}, (_, index) => uids[Math.floor(index * step)]);
    const sizes = await client.snapshotSizes(sample);
    if (sizes.length === 0) return 0;
    return Math.round((sizes.reduce((sum, size) => sum + size, 0) / sizes.length) * uids.length);
}

async function cleanOne(client, uid, cutoff, result) {
    const isBack = async () => {
        const account = await client.readAccount(uid);
        return account !== null && (account.activeAt === null || account.activeAt >= cutoff);
    };
    if (await isBack()) return void (result.kept += 1);
    const copy = await client.readCopy(uid);
    if (copy) {
        const inactive = copy.lastSeenAt !== null && copy.lastSeenAt < cutoff;
        if (!inactive || !(await client.deleteCopy(uid, copy.updateTime))) return void (result.kept += 1);
        result.copies += 1;
        // The learner may have opened the site while the copy was being deleted: their device uploads it again.
        if (await isBack()) return void (result.kept += 1);
    }
    await client.deleteAccount(uid);
    result.accounts += 1;
}

/** Safe to interrupt and repeat: a copy goes first, and its account is found again without it. */
export async function deleteInactive(client, uids, cutoff, result = {copies: 0, accounts: 0, kept: 0}) {
    const queue = uids.values();
    let failed = false;
    const worker = async () => {
        for (const uid of queue) {
            if (failed) return;
            try {
                await cleanOne(client, uid, cutoff, result);
            } catch (error) {
                failed = true;
                throw error;
            }
        }
    };
    const workers = await Promise.allSettled(Array.from({length: parallel}, worker));
    const failure = workers.find(({status}) => status === 'rejected');
    if (failure) throw failure.reason;
    return result;
}

/** Prints numbers only, never learner IDs. */
export async function run({args, client, ask, print, now = Date.now(), limit = maxPerRun}) {
    const remove = args.includes('--delete');
    if (args.some(arg => arg !== '--delete')) throw new Error('Известен только флаг --delete.');

    const found = await findInactive(client, now);
    const megabytes = (await estimateBytes(client, found.copies)) / 1024 / 1024;
    print(`Всего копий: ${found.total}`);
    print(`Без посещений больше года: ${found.copies.length}, примерно ${megabytes.toFixed(1)} МБ`);
    print(`Без даты посещения, не удаляются: ${found.undated}`);
    print(`Старые учётные записи без копии: ${found.leftovers.length}`);

    // Unfinished deletions go first.
    const queue = [...found.leftovers, ...found.copies].slice(0, limit);
    if (!remove || queue.length === 0) return null;

    print(`За этот запуск будет удалено учеников: ${queue.length}. Отменить удаление нельзя.`);
    const answer = await ask('Введи это число, чтобы удалить: ');
    if (answer.trim() !== String(queue.length)) {
        print('Число не совпало, ничего не удалено.');
        return null;
    }
    const result = {copies: 0, accounts: 0, kept: 0};
    try {
        await deleteInactive(client, queue, found.cutoff, result);
    } finally {
        print(`Удалено копий: ${result.copies}, учётных записей: ${result.accounts}. Вернулись, оставлены: ${result.kept}`);
    }
    return result;
}

async function connect() {
    const {FIRESTORE_EMULATOR_HOST: firestore, FIREBASE_AUTH_EMULATOR_HOST: auth, GCLOUD_PROJECT} = process.env;
    if (firestore || auth) {
        // With only one of them the other half of the run would reach the real project.
        if (!firestore || !auth) throw new Error('Для эмулятора нужны оба: Firestore и Auth.');
        return createGoogleClient({
            projectId: GCLOUD_PROJECT,
            getToken: () => 'owner',
            firestoreOrigin: `http://${firestore}`,
            authOrigin: `http://${auth}/identitytoolkit.googleapis.com`,
        });
    }
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const key = await readServiceAccount(process.env.GOOGLE_APPLICATION_CREDENTIALS, root);
    console.log(`Проект: ${key.project_id}`);
    return createGoogleClient({projectId: key.project_id, getToken: serviceAccountToken(key)});
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const terminal = createInterface({input: process.stdin, output: process.stdout});
    try {
        await run({
            args: process.argv.slice(2),
            client: await connect(),
            ask: question => terminal.question(question),
            print: console.log,
        });
    } catch (error) {
        console.error(error instanceof Error ? error.message : 'Неизвестная ошибка');
        process.exitCode = 1;
    } finally {
        terminal.close();
    }
}
