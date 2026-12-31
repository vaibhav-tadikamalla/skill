// Decides which lines of a long output can be left out. Pure functions, no I/O.
// Rule: when unsure, keep. A line may go only if at least MIN_REPEAT lines have the same shape and nothing about it stands out.
const MIN_CHARS = 4000; // shorter output is never touched
const MIN_SAVED = 2000; // characters; a smaller saving is not worth a note and a possible extra call
const MIN_RATIO = 0.3;
const MIN_REPEAT = 5;
const EDGE = 5; // lines kept at the start and at the end
const NEAR = 2; // lines kept around an important line
const MIN_GAP = 3; // shorter gaps stay, the note would cost as much
const ANSI = /\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
const IMPORTANT = /err(?:or|no)?\b|errors?|warn|fail|fatal|panic|exception|traceback|critical|abort|denied|refus|reject|invalid|missing|not found|cannot|can't|could not|couldn't|unable|undefined|unresolved|unexpected|mismatch|conflict|deprecat|vulnerab|timed? ?out|skip|killed|segfault|unreachable|expired|leak|not ok|✗|✘|×|❌|⚠/i;
const LOCATION = /[\w)\]-]\.[A-Za-z]\w{0,5}[:(]\d+|^\s*File "|^\s+at |^\s*-->/;
const PASSED = /^\s*(?:✓|✔|√|ok \d+|PASS\b)|(?:\bPASSED\b|\.\.\. ok$)/;
const VALUE = /"[^"]*"|'[^']*'|[^\s=,;()[\]{}<>|"']*[\d/_.:\\@#%+-][^\s=,;()[\]{}<>|"']*/g;
/** Text with every number, path, id and quoted part masked, plus the masked values in order. */
export function shape(line) {
    if (PASSED.test(line))
        return { key: "passed", values: [] };
    const values = [];
    const key = line.replace(VALUE, (v) => (values.push(v), "\u0000"));
    return { key, values };
}
const num = (v) => {
    const m = /^[^\d-]*(-?\d+(?:\.\d+)?)\D*$/.exec(v);
    return m ? Number(m[1]) : null;
};
/** Members of one shape whose values stand out: a rare value where one value is usual, or a number far from the rest. */
function outliers(group) {
    const out = new Set();
    const slots = group[0].values.length;
    for (let s = 0; s < slots; s++) {
        const count = new Map();
        for (const g of group)
            count.set(g.values[s], (count.get(g.values[s]) ?? 0) + 1);
        if (count.size === 1)
            continue;
        const usual = Math.max(...count.values()) >= group.length / 2;
        const numbers = group.map((g) => num(g.values[s]));
        const sorted = numbers.filter((n) => n !== null).sort((a, b) => a - b);
        const median = sorted[sorted.length >> 1] ?? 0;
        // A counter grows evenly, so its largest value stays near twice the median. Ten times is not a counter.
        group.forEach((g, i) => {
            const n = numbers[i] ?? null;
            if (usual && count.get(g.values[s]) < MIN_REPEAT)
                out.add(g.index);
            if (n === null ? sorted.length > group.length / 2 : (n < 0 && median >= 0) || Math.abs(n) > 10 * Math.max(1, Math.abs(median)))
                out.add(g.index);
        });
    }
    return out;
}
/** True when at least half of the words, and two or more, are the same word in nine of ten lines. */
function sameFrame(group) {
    const words = group[0].values.length;
    let fixed = 0;
    for (let s = 0; s < words; s++) {
        const count = new Map();
        for (const g of group)
            count.set(g.values[s], (count.get(g.values[s]) ?? 0) + 1);
        if (Math.max(...count.values()) >= group.length * 0.9)
            fixed++;
    }
    return fixed >= 2 && fixed * 2 >= words;
}
/** JSON, or one JSON object per line: every value may matter. */
function isData(raw) {
    const s = raw.trimStart();
    if (s[0] === "{")
        return true;
    if (s[0] !== "[")
        return false;
    try {
        JSON.parse(s);
        return true;
    }
    catch {
        return false;
    }
}
/** Returns null when the text should stay as it is. */
export function trim(raw) {
    if (raw.length < MIN_CHARS)
        return null;
    const lines = raw.split("\n").map((l) => l.replace(ANSI, "").replace(/\r$/, ""));
    if (isData(raw))
        return null;
    const keep = new Array(lines.length).fill(false);
    const groups = new Map();
    lines.forEach((line, index) => {
        if (index < EDGE || index >= lines.length - EDGE)
            keep[index] = true;
        if (!line.trim())
            return;
        const { key, values } = shape(line);
        const failed = key === "passed" ? false : IMPORTANT.test(line);
        if (failed || LOCATION.test(line)) {
            for (let i = Math.max(0, index - NEAR); i <= Math.min(lines.length - 1, index + NEAR); i++)
                keep[i] = true;
        }
        const id = `${values.length}\u0001${key}`;
        const g = groups.get(id);
        if (g)
            g.push({ index, values });
        else
            groups.set(id, [{ index, values }]);
    });
    // Second chance for lines that differ by a plain word: "indexed alerts words=4", "indexed backups words=4".
    const frames = new Map();
    for (const [id, g] of groups) {
        if (g.length >= MIN_REPEAT)
            continue;
        groups.delete(id);
        for (const { index } of g) {
            const values = lines[index].trim().split(/\s+/);
            const frame = `${values.length}\u0001${values[0]}`;
            const f = frames.get(frame);
            if (f)
                f.push({ index, values });
            else
                frames.set(frame, [{ index, values }]);
        }
    }
    for (const f of frames.values()) {
        if (f.length < MIN_REPEAT || !sameFrame(f))
            for (const m of f)
                keep[m.index] = true;
        else
            groups.set(`frame ${f[0].index}`, f);
    }
    for (const g of groups.values()) {
        keep[g[0].index] = true; // one example of every shape stays visible
        for (const i of outliers(g))
            keep[i] = true;
    }
    const out = [];
    let dropped = 0;
    for (let i = 0; i < lines.length;) {
        if (keep[i]) {
            out.push(lines[i++]);
            continue;
        }
        let j = i;
        while (j < lines.length && !keep[j])
            j++;
        if (j - i < MIN_GAP)
            out.push(...lines.slice(i, j));
        else {
            out.push(`[lines ${i + 1}-${j} left out: repeats of shown lines]`);
            dropped += j - i;
        }
        i = j;
    }
    const text = out.join("\n");
    const saved = raw.length - text.length;
    return dropped && saved >= MIN_SAVED && saved >= raw.length * MIN_RATIO ? { text, dropped } : null;
}
const READERS = /(?:^|[|;&(\n])\s*(?:sudo\s+|command\s+|\w+=\S*\s+)*(?:cat|bat|less|more|head|tail|sed|awk|grep|egrep|rg|ag|jq|yq|cut|sort|uniq|wc|diff|xxd|od|strings|base64|echo|printf|git\s+(?:-\S+\s+)*(?:diff|show|blame|cat-file|grep|log|status))\b/;
/** Claude asked for exactly this text, or already cut it, so it is left alone. */
export const readsOnPurpose = (command) => READERS.test(command);
