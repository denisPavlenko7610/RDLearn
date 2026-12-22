export function stripStorySections(markdown: string, storySectionHeading: string): string {
    const result: string[] = [];
    let storyHeadingLevel: number | undefined;
    let fenceCharacter: string | undefined;
    let fenceLength = 0;
    const escapedHeading = storySectionHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const storyHeadingPattern = new RegExp(`^ {0,3}(#{1,6})\\s+${escapedHeading}\\s*#*\\s*$`);

    for (const line of markdown.split(/\r?\n/)) {
        const fence = line.match(/^\s*(`{3,}|~{3,})/);
        const wasInsideFence = fenceCharacter !== undefined;

        if (fence && !fenceCharacter) {
            fenceCharacter = fence[1][0];
            fenceLength = fence[1].length;
        } else if (fence && fenceCharacter === fence[1][0] && fence[1].length >= fenceLength) {
            fenceCharacter = undefined;
            fenceLength = 0;
        }

        if (wasInsideFence || fenceCharacter !== undefined) {
            if (storyHeadingLevel === undefined) result.push(line);
            continue;
        }

        const storyHeading = line.match(storyHeadingPattern);
        const heading = line.match(/^ {0,3}(#{1,6})(?:\s+|$)/);

        if (storyHeadingLevel !== undefined && heading && heading[1].length <= storyHeadingLevel) {
            storyHeadingLevel = undefined;
        }

        if (storyHeadingLevel === undefined && storyHeading) {
            storyHeadingLevel = storyHeading[1].length;
            continue;
        }

        if (storyHeadingLevel === undefined) result.push(line);
    }

    return result.join('\n');
}
