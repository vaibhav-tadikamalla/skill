// PreToolUse for Read and Bash: acts before code is printed in bulk. Any doubt or fault: the call runs unchanged.
// Read of a whole text file over 300 lines: shows the first 150 and says so.
// Bash that only prints code, over 300 lines in total: stopped once, with the sizes. The next such command always runs.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const MAX = 300, SHOW = 150;
function lines(file) {
    const s = statSync(file);
    if (!s.isFile() || s.size > 5_000_000)
        return 0;
    const b = readFileSync(file);
    return b.includes(0) ? 0 : b.toString("latin1").split("\n").length - 1;
}
/** Lines a command prints with cat and sed -n. 0 when it does anything but look at files. */
export function printed(command, cwd) {
    const none = { total: 0, files: [] };
    if (/[<>`]|\$\(/.test(command))
        return none;
    let total = 0, dir = cwd;
    const files = new Set();
    for (const part of command.split(/;(?![^']*p')|&&|\n/).map((s) => s.trim()).filter(Boolean)) {
        if (!/^(cd|cat|sed -n|grep|head|tail|wc|ls|echo) ?/.test(part))
            return none;
        const words = part.match(/'[^']*'|"[^"]*"|\S+/g)?.map((w) => w.replace(/^(['"])(.*)\1$/, "$2")) ?? [];
        if (words[0] === "cd") {
            dir = resolve(dir, words[1] ?? ".");
            continue;
        }
        if (part.includes("|"))
            continue;
        if (words[0] === "cat")
            for (const f of words.slice(1).filter((w) => !w.startsWith("-"))) {
                const n = lines(resolve(dir, f));
                total += n;
                if (n)
                    files.add(`${f} ${n}`);
            }
        if (words[0] === "sed")
            for (const f of words.slice(3)) {
                const n = lines(resolve(dir, f));
                if (n)
                    files.add(`${f} ${n}`);
                for (const r of words[2].matchAll(/(\d+),(\d+|\$)p/g))
                    total += Math.max(0, Math.min(r[2] === "$" ? n : +r[2], n) - +r[1] + 1);
            }
    }
    return { total, files: [...files] };
}
function decide(e) {
    const input = e.tool_input ?? {}, cwd = e.cwd ?? process.cwd();
    if (e.tool_name === "Read") {
        if (input.limit !== undefined || input.offset !== undefined || input.pages !== undefined)
            return;
        const n = lines(resolve(cwd, String(input.file_path)));
        if (n <= MAX)
            return;
        return { updatedInput: { ...input, limit: SHOW }, additionalContext: `Only lines 1-${SHOW} of ${n} are shown. Find the part you need with grep -n, then Read with offset and limit.` };
    }
    if (e.tool_name !== "Bash" || typeof input.command !== "string")
        return;
    const memo = join(tmpdir(), `lean-output-${createHash("sha256").update(e.session_id ?? "").digest("hex").slice(0, 16)}`);
    if (existsSync(memo)) {
        rmSync(memo);
        return;
    }
    const { total, files } = printed(input.command, cwd);
    if (total <= MAX)
        return;
    writeFileSync(memo, "", { flag: "wx" });
    return { permissionDecision: "deny", permissionDecisionReason: `Not run: it prints ${total} lines (${files.join(", ")} lines long). Take only the functions you need, with grep -n and shorter sed ranges. If you do need all of it, send the same command again: it will run.` };
}
if (import.meta.main !== false)
    try {
        const out = /^off$/i.test(process.env.LEAN_OUTPUT ?? "") ? undefined : decide(JSON.parse(readFileSync(0, "utf8")));
        if (out)
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", ...out } }));
    }
    catch { /* the call runs unchanged */ }
