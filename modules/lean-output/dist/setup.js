// Opt-in: shortens each skill's description in the start-up skill list. Every skill stays available.
// Usage: node setup.js on|off|status. Changes one key in the user's settings.json and can put the old value back.
import { existsSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const KEY = "skillListingMaxDescChars";
const VALUE = 400; // 150 saves more but Claude then misses skills whose "Use when" part comes late (docs/ITERATIONS.md)
const dir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const file = join(dir, "settings.json");
const memo = join(dir, "lean-output-setup.json"); // the value that was there before
function save(settings) {
    const target = existsSync(file) ? realpathSync(file) : file; // a linked settings file stays a link
    const mode = existsSync(target) ? statSync(target).mode & 0o777 : 0o600;
    const temp = `${target}.lean-${process.pid}`;
    writeFileSync(temp, `${JSON.stringify(settings, null, 2)}\n`, { mode });
    renameSync(temp, target);
}
function main(action) {
    let settings = {};
    if (existsSync(file)) {
        try {
            settings = JSON.parse(readFileSync(file, "utf8"));
        }
        catch {
            settings = null;
        }
        if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
            process.exitCode = 1;
            return `${file} is not valid JSON, so nothing was changed. Fix it, or add "${KEY}": ${VALUE} yourself.`;
        }
    }
    const now = settings[KEY];
    if (action === "on") {
        if (now === VALUE)
            return `Already on: ${KEY} is ${VALUE}.`;
        if (typeof now === "number" && now < VALUE)
            return `Your ${KEY} is ${now}, already shorter than ${VALUE}. Nothing changed.`;
        writeFileSync(memo, JSON.stringify({ before: now ?? null }), { mode: 0o600 });
        save({ ...settings, [KEY]: VALUE });
        return `On: ${KEY} is now ${VALUE} in ${file}${now === undefined ? "" : ` (was ${String(now)})`}. New sessions start with a shorter skill list. All skills stay listed, but Claude may miss a few with very long descriptions; typing their name always works. Undo: /lean-output:setup off`;
    }
    if (action === "off") {
        if (!existsSync(memo) || now !== VALUE)
            return `Nothing to undo: ${KEY} was not set by lean-output.`;
        const before = JSON.parse(readFileSync(memo, "utf8")).before;
        const { [KEY]: _, ...rest } = settings;
        save(before === null ? rest : { ...rest, [KEY]: before });
        rmSync(memo);
        return `Off: ${KEY} is ${before === null ? "removed" : `back to ${String(before)}`} in ${file}.`;
    }
    return `${KEY} is ${now === undefined ? "not set (Claude Code's default is 1536)" : String(now)} in ${file}. Use "on" or "off" to change it.`;
}
try {
    console.log(main(process.argv[2]));
}
catch (e) {
    console.log(`Nothing was changed: ${e instanceof Error ? e.message : String(e)}`);
    process.exitCode = 1;
}
