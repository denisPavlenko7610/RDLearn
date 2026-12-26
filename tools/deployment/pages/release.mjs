export const branch = "master";
export const manifestName = "release.json";
export const sites = [
    {
        component: "runner",
        project: "rdlearn-runner",
        directory: "apps/runner/dist",
        origin: "https://rdlearn-runner.pages.dev"
    },
    {component: "web", project: "rdlearn", directory: "dist/static-site", origin: "https://rdlearn.pages.dev"},
];

export function validateReleasePair(manifests, commit) {
    if (!/^[a-f0-9]{40}$/.test(commit ?? "")) {
        throw new Error("A full Git commit SHA is required.");
    }
    const [runner, web] = manifests;
    if (
        runner?.component !== "runner" ||
        web?.component !== "web" ||
        runner.commit !== commit ||
        web.commit !== commit ||
        typeof web.protocol !== "string" ||
        !web.protocol ||
        runner.protocol !== web.protocol ||
        !/^[a-f0-9]{64}$/.test(web.contentVersion ?? "") ||
        runner.contentVersion !== web.contentVersion
    ) {
        throw new Error("Release manifests do not identify a matching web and runner pair for this commit.");
    }
}