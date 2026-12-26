import assert from "node:assert/strict";
import test from "node:test";
import {publishPair} from "./publish-pair.mjs";
import {sites} from "./release.mjs";

const commit = "a".repeat(40);
const manifests = sites.map(({component}) => ({
    component,
    commit,
    protocol: "rdlearn-runner-v2",
    contentVersion: "b".repeat(64),
}));

function cloud() {
    const calls = [];
    const live = new Map(sites.map((site) => [site.project, {
        production_branch: "master",
        subdomain: new URL(site.origin).hostname,
        source: {config: {production_deployments_enabled: false}},
        canonical_deployment: {id: `old-${site.component}`},
    }]));
    const operations = {
        project: async ({project}) => live.get(project),
        deploy: async ({project, component}, sha) => {
            calls.push(`deploy:${component}`);
            live.get(project).canonical_deployment = {
                id: `new-${component}`,
                deployment_trigger: {metadata: {commit_hash: sha}},
            };
        },
        verify: async ({component}) => {
            calls.push(`verify:${component}`);
        },
        rollback: async ({project}, id) => {
            calls.push(`rollback:${id}`);
            live.get(project).canonical_deployment = {id};
        },
    };
    return {calls, live, operations};
}

test("publishes one verified commit and checks both live manifests", async () => {
    const {calls, operations} = cloud();
    await publishPair(commit, manifests, operations);
    assert.deepEqual(calls, ["deploy:runner", "verify:runner", "deploy:web", "verify:web", "verify:runner"]);
});

test("refuses mixed artifacts and an enabled automatic production deploy", async () => {
    const {calls, live, operations} = cloud();
    await assert.rejects(publishPair(commit, [manifests[0], {
        ...manifests[1],
        commit: "c".repeat(40)
    }], operations), /matching/);
    live.get("rdlearn").source.config.production_deployments_enabled = true;
    await assert.rejects(publishPair(commit, manifests, operations), /automatic production deployments/);
    assert.deepEqual(calls, []);
});

test("restores the runner if web upload fails before promotion", async () => {
    const {calls, operations} = cloud();
    const deploy = operations.deploy;
    operations.deploy = async (site, sha) => {
        if (site.component === "web") throw new Error("upload failed");
        await deploy(site, sha);
    };
    await assert.rejects(publishPair(commit, manifests, operations), /upload failed/);
    assert.deepEqual(calls, ["deploy:runner", "verify:runner", "rollback:old-runner"]);
});

test("restores both deployments when the new web manifest cannot be verified", async () => {
    const {calls, operations} = cloud();
    operations.verify = async ({component}) => {
        if (component === "web") throw new Error("wrong manifest");
    };
    await assert.rejects(publishPair(commit, manifests, operations), /wrong manifest/);
    assert.deepEqual(calls, ["deploy:runner", "deploy:web", "rollback:old-web", "rollback:old-runner"]);
});