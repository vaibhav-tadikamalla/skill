"""commander.js: a new option rule, with types, docs and tests."""
from real_common import *
PROMPT = """This is the commander.js library. Add `Option.requires(names)`, the opposite of `Option.conflicts(names)`:

    new Option('--cert <file>').requires('key')
    new Option('--sign').requires(['cert', 'key'])

Rules:
1. Names are option attribute names, as for `conflicts()`. Calling it more than once adds names. It returns the option.
2. The check runs in every place where conflicts are checked, after the missing-mandatory check and after the conflict check, so help still works.
3. An option counts as used when it has a value that is not its default. A value from the environment, from `implies()` or from code counts as used. An option turned off with its `--no-` form needs nothing.
4. The needed option can be on the same command or on any parent command. It is there when its value is not `undefined` and not `false`; a default value counts.
5. The error text is `error: option '--cert <file>' requires option '--key <file>'`, or `error: environment variable 'CERT' requires option ...` when the value came from the environment. The first missing name in the order given is reported. The error code is `commander.missingRequiredOption`.
6. A name that no command in the chain knows throws a normal `Error` that contains the name, when the option is used.

Add the TypeScript type and a type test, add it to the "more configuration" options part of Readme.md, and add tests. `npm test` must pass."""
def setup(root): project(root, "commander.js"); git_init(root)
def solve(root):
    sub(root, "lib/option.js", "    this.conflictsWith = [];\n", "    this.conflictsWith = [];\n    this.requiresNames = [];\n")
    sub(root, "lib/option.js", "    this.conflictsWith = this.conflictsWith.concat(names);\n    return this;\n  }\n", "    this.conflictsWith = this.conflictsWith.concat(names);\n    return this;\n  }\n\n  /**\n   * Add option name(s) that must be there when this option is used.\n   *\n   * @param {(string | string[])} names\n   * @return {Option}\n   */\n\n  requires(names) {\n    this.requiresNames = this.requiresNames.concat(names);\n    return this;\n  }\n")
    f = "lib/command.js"
    sub(root, f, "      cmd._checkForConflictingLocalOptions();\n    });\n", """      cmd._checkForConflictingLocalOptions();
    });
    this._getCommandAndAncestors().forEach((cmd) => {
      cmd._checkForRequiredOptions();
    });
  }

  /**
   * Display an error message if an option is used without the options it requires.
   *
   * @private
   */
  _checkForRequiredOptions() {
    this.options.forEach((option) => {
      if (option.negate || option.requiresNames.length === 0) return;
      const key = option.attributeName();
      const value = this.getOptionValue(key);
      const source = this.getOptionValueSource(key);
      if (value === undefined || value === false || source === 'default')
        return;
      option.requiresNames.forEach((name) => {
        const owners = this._getCommandAndAncestors().filter((cmd) =>
          cmd.options.some((o) => o.attributeName() === name),
        );
        if (owners.length === 0)
          throw new Error(`unknown option name '${name}' in requires()`);
        const there = owners.some((cmd) => {
          const v = cmd.getOptionValue(name);
          return v !== undefined && v !== false;
        });
        if (there) return;
        const all = owners[0].options.filter((o) => o.attributeName() === name);
        const needed = all.find((o) => !o.negate) ?? all[0];
        const who =
          source === 'env'
            ? `environment variable '${option.envVar}'`
            : `option '${option.flags}'`;
        this.error(`error: ${who} requires option '${needed.flags}'`, {
          code: 'commander.missingRequiredOption',
        });
      });
    });
""")
    sub(root, "typings/index.d.ts", "  conflicts(names: string | string[]): this;\n", "  conflicts(names: string | string[]): this;\n\n  /**\n   * Add option name(s) that must be there when this option is used.\n   */\n  requires(names: string | string[]): this;\n")
    sub(root, "typings/index.test-d.ts", "expectType<commander.Option>(baseOption.conflicts(['a', 'b']));\n", "expectType<commander.Option>(baseOption.conflicts(['a', 'b']));\nexpectType<commander.Option>(baseOption.requires('a'));\nexpectType<commander.Option>(baseOption.requires(['a', 'b']));\n")
    sub(root, "Readme.md", "  .addOption(new Option('--disable-server', 'disables the server').conflicts('port'))\n", "  .addOption(new Option('--disable-server', 'disables the server').conflicts('port'))\n  .addOption(new Option('--cert <file>', 'certificate').requires('key'))\n")
    write(root, "tests/options.requires.test.js", "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { Command, Option } from '../index.js';\n\ntest('requires', () => {\n  const p = new Command().exitOverride().configureOutput({ writeErr() {} });\n  p.addOption(new Option('--cert <f>').requires('key')).option('--key <f>');\n  assert.throws(() => p.parse(['--cert', 'a'], { from: 'user' }), { code: 'commander.missingRequiredOption' });\n});\n")
CODE = r"""
import assert from 'node:assert/strict'; import { Command, Option } from './index.js';
const quiet={writeErr(){},writeOut(){}}; const O=(f,...r)=>r.length?new Option(f).requires(...r):new Option(f);
const prog=(...o)=>{const p=new Command('t').exitOverride().configureOutput(quiet); o.forEach(x=>p.addOption(x)); return p.action(()=>{});};
const run=(p,...a)=>{try{p.parse(a,{from:'user'});return 'ok';}catch(e){return e.code?e.code+'|'+e.message:'THROW '+e.message;}};
const M='commander.missingRequiredOption|error: ';
assert.equal(run(prog(O('--cert <file>','key'),O('--key <file>')),'--cert','a'),M+"option '--cert <file>' requires option '--key <file>'");
assert.equal(run(prog(O('--cert <file>','key'),O('--key <file>')),'--cert','a','--key','b'),'ok');
assert.equal(run(prog(O('--cert <file>','key'),O('--key <file>'))),'ok');
assert.equal(run(prog(O('--sign',['cert','key']),O('-c, --cert <f>'),O('-k, --key <f>')),'--sign','--key','k'),M+"option '--sign' requires option '-c, --cert <f>'");
assert.equal(run(prog(O('--sign',['cert','key']),O('-c, --cert <f>'),O('-k, --key <f>')),'--sign'),M+"option '--sign' requires option '-c, --cert <f>'");
{const o=O('--sign','cert'); assert.equal(o.requires('key'),o); assert.equal(run(prog(o,O('--cert <f>'),O('--key <f>')),'--sign','--cert','x'),M+"option '--sign' requires option '--key <f>'");}
assert.equal(run(prog(O('--cert <f>','key').default('d'),O('--key <f>'))),'ok');
assert.equal(run(prog(O('--cert <f>','key'),O('--key <f>').default('k')),'--cert','a'),'ok');
process.env.T_CERT='x'; assert.equal(run(prog(O('--cert <f>','key').env('T_CERT'),O('--key <f>'))),M+"environment variable 'T_CERT' requires option '--key <f>'"); delete process.env.T_CERT;
process.env.T_KEY='x'; assert.equal(run(prog(O('--cert <f>','key'),O('--key <f>').env('T_KEY')),'--cert','a'),'ok'); delete process.env.T_KEY;
assert.equal(run(prog(O('--cert <f>','key'),O('--key <f>'),new Option('--dev').implies({cert:'i'})),'--dev'),M+"option '--cert <f>' requires option '--key <f>'");
assert.equal(run(prog(O('--color','theme'),O('--no-color'),O('--theme <t>')),'--no-color'),'ok');
assert.match(run(prog(O('--color','theme'),O('--no-color'),O('--theme <t>')),'--color'),/requires option '--theme <t>'/);
assert.equal(run(prog(O('--sign','key'),O('--key [k]'),O('--no-key')),'--sign','--no-key'),M+"option '--sign' requires option '--key [k]'");
{const p=new Command('t').exitOverride().configureOutput(quiet).option('--key <f>'); p.command('push').addOption(O('--cert <f>','key')).action(()=>{});
 assert.match(run(p,'push','--cert','a'),/requires option '--key <f>'/); assert.equal(run(p,'--key','k','push','--cert','a'),'ok');}
{const p=new Command('t').exitOverride().configureOutput(quiet).addOption(O('--cert <f>','key')).option('--key <f>'); p.command('push').action(()=>{}); assert.match(run(p,'--cert','a','push'),/missingRequiredOption/);}
assert.match(run(prog(O('--cert <f>','key'),O('--key <f>')),'--cert','a','--help'),/helpDisplayed/);
assert.match(run(prog(O('--cert <f>','key'),O('--key <f>'),new Option('--must <m>').makeOptionMandatory()),'--cert','a'),/missingMandatoryOptionValue/);
assert.match(run(prog(O('--cert <f>','key').conflicts('b'),O('--key <f>'),O('--b')),'--cert','a','--b'),/conflictingOption/);
assert.match(run(prog(O('--cert <f>','kye'),O('--key <f>')),'--cert','a'),/^THROW .*kye/); assert.equal(run(prog(O('--cert <f>','kye'))),'ok');
console.log('OK');
"""
def check(root, reply):
    return all_of(lambda: js(root, CODE), lambda: node_tests(root), lambda: (env_sh(root, {}, "npm", "run", "check:type:ts")[0] == 0, "type check failed"),
                  lambda: (all("requires(" in changed(root, p) for p in ("tests", "typings/index.d.ts", "typings/index.test-d.ts", "Readme.md")), "missing test, types or docs"))
