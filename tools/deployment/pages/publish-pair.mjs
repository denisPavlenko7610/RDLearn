import {deepStrictEqual} from "node:assert";
import {spawnSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {branch, manifestName, sites, validateReleasePair} from "./release.mjs";

export async function publishPair(commit, manifests, {project, deploy, verify, rollback}) {
    validateReleasePair(manifests, commit);
    const previous = await Promise.all(sites.map(async (site) => {
        const current = await project(site);
        if (current.production_branch !== branch || `https://${current.subdomain}` !== site.origin) {
            throw new Error(`Unexpected production branch or origin for ${site.project}.`);
        }
        if (current.source &&
            current.source.config?.deployments_enabled !== false &&
            current.source.config?.production_deployments_enabled !== false) {
            throw new Error(`Disable Cloudflare's automatic production deployments for ${site.project} before publishing from CI.`);
        }
        if (!current.canonical_deployment?.id) {
            throw new Error(`No previous production deployment to restore for ${site.project}.`);
        }
        console.log(`${site.project} previous deployment: ${current.canonical_deployment.id}`);
        return current.canonical_deployment.id;
    }));

    let attempted = 0;
    try {
        for (const [index, site] of sites.entries()) {
            attempted++;
            await deploy(site, commit);
            await verify(site, manifests[index]);
        }
        await verify(sites[0], manifests[0]);
    } catch (error) {
        const failedRollbacks = [];
        for (let index = attempted - 1; index >= 0; index--) {
            const site = sites[index];
            try {
                const {canonical_deployment: current} = await project(site);
                if (current?.id !== previous[index]) {
                    if (current?.deployment_trigger?.metadata?.commit_hash !== commit) {
                        throw new Error(`Production changed outside this release for ${site.project}.`);
                    }
                    await rollback(site, previous[index]);
                    console.log(`${site.project} restored to ${previous[index]}`);
                }
            } catch (rollbackError) {
                failedRollbacks.push(new Error(`Restore ${site.project} to ${previous[index]} in Cloudflare Pages.`, {cause: rollbackError}));
            }
        }
        if (failedRollbacks.length) throw new AggregateError([error, ...failedRollbacks], "Pages release and rollback failed.");
        throw error;
    }
}

async function verifyPublished(site, expected) {
    let lastError;
    for (let attempt = 0; attempt < 12; attempt++) {
        try {
            const url = new URL(manifestName, site.origin);
            url.searchParams.set("release", expected.commit);
            const response = await fetch(url, {cache: "no-store", signal: AbortSignal.timeout(8_000)});
            if (!response.ok) throw new Error(`Manifest returned HTTP ${response.status}.`);
            deepStrictEqual(await response.json(), expected);
            return;
        } catch (error) {
            lastError = error;
            await delay(5_000);
        }
    }
    throw new Error(`Production manifest did not match at ${site.origin}.`, {cause: lastError});
}

if (import.meta.main) {
    const {CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token, GITHUB_SHA: commit} = process.env;
    if (!account || !token) throw new Error("Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to GitHub Actions repository secrets.");

    async function api(site, suffix = "", method = "GET") {
        const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/pages/projects/${site.project}${suffix}`;
        const response = await fetch(url, {
            method,
            headers: {Authorization: `Bearer ${token}`},
            signal: AbortSignal.timeout(20_000),
        });
        const body = await response.json();
        if (!response.ok || !body.success) {
            throw new Error(`Cloudflare ${method} failed for ${site.project} (HTTP ${response.status}, codes ${body.errors?.map(({code}) => code).join(", ") ?? "unknown"}).`);
        }
        return body.result;
    }

    const manifests = await Promise.all(sites.map(async ({directory}) =>
        JSON.parse(await readFile(path.join(directory, manifestName), "utf8")),
    ));
    await publishPair(commit, manifests, {
        project: api,
        deploy(site, sha) {
            const result = spawnSync("npx", [
                "--yes", "wrangler@4.177.0", "pages", "deploy", site.directory,
                "--project-name", site.project, "--branch", branch, "--commit-hash", sha, "--commit-dirty=false",
            ], {stdio: "inherit", timeout: 180_000});
            if (result.error) throw result.error;
            if (result.status !== 0) throw new Error(`Wrangler upload failed for ${site.project}.`);
        },
        verify: verifyPublished,
        rollback: (site, id) => api(site, `/deployments/${encodeURIComponent(id)}/rollback`, "POST"),
    });
}