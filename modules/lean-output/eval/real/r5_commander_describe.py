"""commander.js: a data view of the whole command tree, consistent with the help."""
from real_common import *
PROMPT = """This is the commander.js library. Add `Command.describe()`, which returns the command and all its subcommands as plain data, for tools that generate docs. `JSON.parse(JSON.stringify(x))` must equal the result. Shape (every key is always there):

    { name, aliases, summary, description, usage,
      arguments: [{ name, description, required, variadic, choices, default }],
      options:   [{ name, flags, short, long, description, value, variadic, mandatory, negate, choices, default, env }],
      commands:  [ ...the same shape ] }

Rules:
1. `name` of an option is its attribute name. `usage` is the usage text without the command name, as `usage()` gives it. `value` is 'none', 'required' or 'optional'. A missing text (`summary`, `description`) is ''. Other missing things (`choices`, `default`, `short`, `long`, `env`) are null.
2. `default` is the default value description if one was given, else the default value. A value that JSON cannot hold as it is (a function, `Infinity`, a `Date`, a `Map`, a class instance, also inside an array or object) is given as `String(value)`.
3. Same content and order as the help: hidden options and commands are left out, the built-in help option and help command are in when the help shows them, and `sortOptions`, `sortSubcommands` and other `configureHelp()` overrides of the visible lists are respected. Unlike the help, all arguments are listed, also when none has a description.
4. Calling it changes nothing: not the program, not later parsing or help. Changing the result does not change the program.

Add the TypeScript types and a type test, a short part in Readme.md, and tests. `npm test` must pass."""
def setup(root): project(root, "commander.js"); git_init(root)
def solve(root):
    sub(root, "lib/command.js", "  /**\n   * Return program help documentation.\n", """  /**
   * Describe this command and its subcommands as plain data.
   *
   * @return {object}
   */
  describe() {
    const helper = this.createHelp();
    helper.prepareContext({
      error: false,
      helpWidth: this._outputConfiguration.getOutHelpWidth(),
      outputHasColors: false,
    });
    const args = this.registeredArguments.map((arg) => ({
      name: arg.name(),
      description: arg.description || this._argsDescription?.[arg.name()] || '',
      required: arg.required,
      variadic: arg.variadic,
      choices: arg.argChoices ? [...arg.argChoices] : null,
      default: describeDefault(arg),
    }));
    const options = helper.visibleOptions(this).map((option) => ({
      name: option.attributeName(),
      flags: option.flags,
      short: option.short ?? null,
      long: option.long ?? null,
      description: option.description || '',
      value: option.required
        ? 'required'
        : option.optional
          ? 'optional'
          : 'none',
      variadic: option.variadic,
      mandatory: option.mandatory,
      negate: option.negate,
      choices: option.argChoices ? [...option.argChoices] : null,
      default: describeDefault(option),
      env: option.envVar ?? null,
    }));
    return {
      name: this._name,
      aliases: [...this._aliases],
      summary: this._summary || '',
      description: this._description || '',
      usage: this.usage(),
      arguments: args,
      options,
      commands: helper.visibleCommands(this).map((cmd) => cmd.describe()),
    };
  }

  /**
   * Return program help documentation.
""")
    write(root, "lib/command.js", read(root, "lib/command.js") + """
/**
 * @param {*} value
 * @returns {*} a copy that JSON can hold
 * @private
 */
function toPlain(value) {
  if (value === null || ['string', 'boolean'].includes(typeof value))
    return value;
  if (typeof value === 'number')
    return Number.isFinite(value) && !Object.is(value, -0)
      ? value
      : String(value);
  if (Array.isArray(value)) return Array.from(value, toPlain);
  if (typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null)
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [k, toPlain(v)]),
      );
  }
  return String(value);
}

/**
 * @param {*} item option or argument
 * @returns {*}
 * @private
 */
function describeDefault(item) {
  if (item.defaultValueDescription !== undefined)
    return item.defaultValueDescription;
  return item.defaultValue === undefined ? null : toPlain(item.defaultValue);
}
""")
    sub(root, "typings/index.d.ts", "  helpInformation(context?: HelpContext): string;\n", "  helpInformation(context?: HelpContext): string;\n\n  /** Describe this command and its subcommands as plain data. */\n  describe(): CommandDescription;\n")
    write(root, "typings/index.d.ts", read(root, "typings/index.d.ts") + "\nexport interface CommandDescription {\n  name: string;\n  aliases: string[];\n  commands: CommandDescription[];\n}\n")
    write(root, "typings/index.test-d.ts", read(root, "typings/index.test-d.ts") + "\nexpectType<commander.CommandDescription>(program.describe());\n")
    write(root, "Readme.md", read(root, "Readme.md") + "\n### .describe()\n\nReturns the command tree as data.\n")
    write(root, "tests/command.describe.test.js", "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { Command } from '../index.js';\n\ntest('describe', () => {\n  assert.equal(new Command('a').describe().name, 'a');\n});\n")
CODE = r"""
import assert from 'node:assert/strict'; import { Command, Option, Argument } from './index.js';
const make=()=>{const p=new Command('tool').description('Main.').summary('Sum');
 p.option('-p, --port <n>','the port',80).option('--tag [t...]','tags',['a','b']).option('--no-color','no color').addOption(new Option('--level <l>').choices(['lo','hi']).env('LEVEL').makeOptionMandatory())
  .addOption(new Option('--secret').hideHelp()).addOption(new Option('-z <v>','odd').default(Infinity)).addOption(new Option('--when <d>').default(new Date(0),'the start')).addOption(new Option('--map <m>').default({a:[1,()=>1,new Map()],n:null}));
 p.command('build <src> [rest...]').alias('b').alias('mk').description('Build it.').summary('b').action(()=>{});
 p.command('ghost',{hidden:true}).action(()=>{});
 const r=p.command('remote'); r.command('add').addArgument(new Argument('<url>','where').default('x').choices(['x','y'])).action(()=>{}); return p;};
const p=make(), h0=p.helpInformation(), fresh=make(); const d=fresh.describe();
assert.deepEqual(JSON.parse(JSON.stringify(d)),d); assert.equal(fresh.helpInformation(),h0);
const top=['aliases','arguments','commands','description','name','options','summary','usage'], opt=['choices','default','description','env','flags','long','mandatory','name','negate','short','value','variadic'];
const walk=c=>{assert.deepEqual(Object.keys(c).sort(),top); c.options.forEach(o=>assert.deepEqual(Object.keys(o).sort(),opt)); c.arguments.forEach(a=>assert.deepEqual(Object.keys(a).sort(),['choices','default','description','name','required','variadic'])); c.commands.forEach(walk);}; walk(d);
assert.equal(d.name,'tool'); assert.equal(d.summary,'Sum'); assert.equal(d.description,'Main.'); assert.equal(d.usage,fresh.usage());
assert.deepEqual(d.options.map(o=>o.name),['port','tag','color','level','z','when','map','help']);
const o=Object.fromEntries(d.options.map(x=>[x.name,x]));
assert.deepEqual(o.port,{name:'port',flags:'-p, --port <n>',short:'-p',long:'--port',description:'the port',value:'required',variadic:false,mandatory:false,negate:false,choices:null,default:80,env:null});
assert.equal(o.tag.value,'optional'); assert.equal(o.tag.variadic,true); assert.deepEqual(o.tag.default,['a','b']);
assert.equal(o.color.negate,true); assert.equal(o.color.value,'none'); assert.deepEqual(o.level.choices,['lo','hi']); assert.equal(o.level.env,'LEVEL'); assert.equal(o.level.mandatory,true); assert.equal(o.level.default,null); assert.equal(o.level.description,'');
assert.equal(o.z.long,null); assert.equal(o.z.default,'Infinity'); assert.equal(o.when.default,'the start'); assert.deepEqual(o.map.default,{a:[1,String(()=>1),'[object Map]'],n:null});
assert.deepEqual(d.commands.map(c=>c.name),['build','remote','help']); const b=d.commands[0];
assert.deepEqual(b.aliases,['b','mk']); assert.equal(b.usage,'[options] <src> [rest...]'); assert.deepEqual(b.arguments,[{name:'src',description:'',required:true,variadic:false,choices:null,default:null},{name:'rest',description:'',required:false,variadic:true,choices:null,default:null}]);
assert.deepEqual(d.commands[1].commands.map(c=>c.name),['add','help']); assert.deepEqual(d.commands[1].commands[0].arguments[0],{name:'url',description:'where',required:true,variadic:false,choices:['x','y'],default:'x'});
d.options[1].default.push('zz'); d.options[3].choices.push('zz'); d.commands[0].aliases.push('zz'); assert.equal(fresh.helpInformation(),h0); assert.deepEqual(fresh.describe().options[1].default,['a','b']);
{const s=make().configureHelp({sortOptions:true,sortSubcommands:true}); s.command('apple').action(()=>{}); assert.deepEqual(s.describe().commands.map(c=>c.name),['apple','build','help','remote']); const n=s.describe().options.map(x=>x.flags); assert.deepEqual(n,s.createHelp().visibleOptions(s).map(x=>x.flags));}
{const s=make().configureHelp({visibleCommands:c=>c.commands.filter(x=>x.name()==='remote')}); assert.deepEqual(s.describe().commands.map(c=>c.name),['remote']);}
{const s=new Command('x').helpOption(false).helpCommand(false); s.command('y'); assert.deepEqual(s.describe().options,[]); assert.deepEqual(s.describe().commands.map(c=>c.name),['y']);}
{const s=new Command('x').argument('<a>').description('D',{a:'legacy'}); const t=s.describe(); assert.equal(t.arguments.length,1);}
fresh.parse(['--level','lo','build','q'],{from:'user'}); assert.equal(fresh.opts().level,'lo'); assert.deepEqual(fresh.opts().tag,['a','b']);
console.log('OK');
"""
def check(root, reply):
    return all_of(lambda: js(root, CODE), lambda: node_tests(root), lambda: (env_sh(root, {}, "npm", "run", "check:type:ts")[0] == 0, "type check failed"),
                  lambda: (all("describe" in changed(root, p) for p in ("tests", "typings/index.d.ts", "typings/index.test-d.ts", "Readme.md")), "missing test, types or docs"))
