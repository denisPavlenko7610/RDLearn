/** Texts by lines: what changed between two of them and how two changes come together. */

export const splitLines = (text: string) => (text ? text.replace(/\n$/, '').split('\n') : []);
export const joinText = (lines: readonly string[]) => lines.map(line => line + '\n').join('');

/** For every line of `before` its place in `after`, or -1 when the line is gone. */
export function matchLines(before: readonly string[], after: readonly string[]): number[] {
    const longest = Array.from({length: before.length + 1}, () => new Array<number>(after.length + 1).fill(0));
    for (let i = before.length - 1; i >= 0; i--)
        for (let j = after.length - 1; j >= 0; j--)
            longest[i][j] =
                before[i] === after[j] ? longest[i + 1][j + 1] + 1 : Math.max(longest[i + 1][j], longest[i][j + 1]);
    const places = new Array<number>(before.length).fill(-1);
    for (let i = 0, j = 0; i < before.length && j < after.length;) {
        if (before[i] === after[j]) places[i++] = j++;
        else if (longest[i + 1][j] >= longest[i][j + 1]) i++;
        else j++;
    }
    return places;
}

const contextLines = 3;

/** The parts of a unified diff that start with `@@`. */
export function diffText(before: string, after: string): string {
    const old = splitLines(before);
    const now = splitLines(after);
    const places = matchLines(old, now);
    const rows: {sign: ' ' | '-' | '+'; text: string; old: number; now: number}[] = [];
    let j = 0;
    old.forEach((text, i) => {
        if (places[i] < 0) {
            rows.push({sign: '-', text, old: i, now: j});
            return;
        }
        while (j < places[i]) rows.push({sign: '+', text: now[j], old: i, now: j++});
        rows.push({sign: ' ', text, old: i, now: j++});
    });
    while (j < now.length) rows.push({sign: '+', text: now[j], old: old.length, now: j++});

    const near = rows.map((_, index) =>
        rows.slice(Math.max(index - contextLines, 0), index + contextLines + 1).some(row => row.sign !== ' '),
    );
    let output = '';
    for (let start = 0; start < rows.length; start++) {
        if (!near[start]) continue;
        let end = start;
        while (near[end]) end++;
        const part = rows.slice(start, end);
        const count = (sign: '-' | '+') => part.filter(row => row.sign !== sign).length;
        const range = (first: number, length: number) =>
            length === 1 ? `${first + 1}` : `${length ? first + 1 : first},${length}`;
        output += `@@ -${range(part[0].old, count('+'))} +${range(part[0].now, count('-'))} @@\n`;
        output += part.map(row => `${row.sign}${row.text}\n`).join('');
        start = end;
    }
    return output;
}

export function countChanges(before: string, after: string): {added: number; removed: number} {
    const kept = matchLines(splitLines(before), splitLines(after)).filter(place => place >= 0).length;
    return {added: splitLines(after).length - kept, removed: splitLines(before).length - kept};
}

/** Puts two changes of one text together. Where both touched the same place, both versions stay between marks. */
export function mergeTexts(base: string, ours: string, theirs: string, names: {ours: string; theirs: string}) {
    const [old, left, right] = [base, ours, theirs].map(splitLines);
    const toLeft = matchLines(old, left);
    const toRight = matchLines(old, right);
    const output: string[] = [];
    let conflicts = 0;
    let i = 0;
    let l = 0;
    let r = 0;
    while (i < old.length || l < left.length || r < right.length) {
        let next = i;
        while (next < old.length && (toLeft[next] < 0 || toRight[next] < 0)) next++;
        const parts = [
            old.slice(i, next),
            left.slice(l, next < old.length ? toLeft[next] : undefined),
            right.slice(r, next < old.length ? toRight[next] : undefined),
        ];
        const [was, mine, other] = parts.map(part => part.join('\n') + part.length);
        if (mine === other || other === was) output.push(...parts[1]);
        else if (mine === was) output.push(...parts[2]);
        else {
            conflicts++;
            output.push(`<<<<<<< ${names.ours}`, ...parts[1], '=======', ...parts[2], `>>>>>>> ${names.theirs}`);
        }
        if (next === old.length) break;
        output.push(old[next]);
        i = next + 1;
        l = toLeft[next] + 1;
        r = toRight[next] + 1;
    }
    return {text: joinText(output), conflicts};
}
