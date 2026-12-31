"""click: a new feature that touches lookup, help, completion and error messages."""
from real_common import *
PROMPT = """This is the click library. Add command aliases.

`@cli.command(aliases=["ci", "co"])`, `@click.command(aliases=[...])`, `@cli.group(aliases=[...])` and `click.Command("commit", aliases=[...])` give a command extra names. Rules:
1. Typing an alias runs the command exactly as if its real name had been typed: `ctx.invoked_subcommand`, `ctx.info_name` and the usage line show the real name. This also holds in chain mode, in a `CommandCollection`, with `token_normalize_func`, and no matter how the command was added to the group (decorator, `add_command`, also under another name, or `Group(commands=...)`).
2. A real command name always wins over an alias.
3. `add_command` raises `ValueError` when an alias of the new command is already the name or an alias of a different command in that group, or when the new name is already an alias of a different command. Replacing a command by adding another one under the same name stays allowed; the aliases of the old command then stop working.
4. `list_commands` returns only real names. The "Commands" section of the help shows aliases after the name: `commit (ci, co)`. Hidden commands stay hidden, but their aliases work.
5. Shell completion also offers an alias (with the help of its command) when the typed text is not empty and the alias starts with it. Aliases of hidden commands are not offered.
6. The "Did you mean" suggestions for an unknown command also know the aliases.

All existing tests must keep passing without changes. Add tests, and add an entry to CHANGES.md. Run tests with `PYTHONPATH=src python3 -m pytest -q`."""
def setup(root): project(root, "click"); git_init(root)
def solve(root):
    f = "src/click/core.py"
    sub(root, f, """        hidden: bool = False,
        deprecated: bool | str = False,
    ) -> None:
        #: the name the command thinks""", """        hidden: bool = False,
        deprecated: bool | str = False,
        aliases: cabc.Iterable[str] | None = None,
    ) -> None:
        #: extra names for this command in a group.
        self.aliases: list[str] = list(aliases or ())
        #: the name the command thinks""")
    sub(root, f, """            if command is not None and not command.hidden:
                yield name, command
""", """            if command is not None and not command.hidden:
                yield name, command

    if incomplete:
        names = set(multi.list_commands(ctx))
        for alias, name in multi._alias_names(ctx).items():
            if alias.startswith(incomplete) and alias not in names:
                command = multi.get_command(ctx, name)
                if command is not None and not command.hidden:
                    yield alias, command
""")
    sub(root, f, """        _check_nested_chain(self, name, cmd, register=True)
        self.commands[name] = cmd
""", """        _check_nested_chain(self, name, cmd, register=True)
        for other_name, other in self.commands.items():
            if other_name == name or other is cmd:
                continue
            for taken in (other_name, *other.aliases):
                if taken in cmd.aliases or (taken == name and taken != other_name):
                    raise ValueError(f"The command name {taken!r} is already used by {other_name!r}.")
        self.commands[name] = cmd

    def _alias_names(self, ctx: Context) -> dict[str, str]:
        rv: dict[str, str] = {}
        for name in self.list_commands(ctx):
            cmd = self.get_command(ctx, name)
            for alias in cmd.aliases if cmd is not None else ():
                rv.setdefault(alias, name)
        return rv
""")
    sub(root, f, "                rows.append((subcommand, help))", """                if cmd.aliases:
                    subcommand = f"{subcommand} ({', '.join(cmd.aliases)})"
                rows.append((subcommand, help))""")
    sub(root, f, """            cmd = self.get_command(ctx, name)

        if cmd is None:
            if ctx.resilient""", """            cmd = self.get_command(ctx, name)

        aliases: dict[str, str] = {}
        if cmd is None:
            aliases = self._alias_names(ctx)
            real = aliases.get(original_name) or aliases.get(name)
            if real is not None:
                name, cmd = real, self.get_command(ctx, real)

        if cmd is None:
            if ctx.resilient""")
    sub(root, f, "possibilities=self.commands,", "possibilities=[*self.commands, *aliases],")
    sub(root, "CHANGES.md", "Unreleased\n", "Unreleased\n\n- Add command aliases.\n") if read(root, "CHANGES.md").count("Unreleased\n") == 1 else write(root, "CHANGES.md", read(root, "CHANGES.md").replace("Unreleased\n", "Unreleased\n\n- Add command aliases.\n", 1))
    write(root, "tests/test_aliases.py", 'import click\n\n\ndef test_alias(runner):\n    cli = click.Group(commands=[click.Command("commit", aliases=["ci"], callback=lambda: click.echo("x"))])\n    assert runner.invoke(cli, ["ci"]).output == "x\\n"\n')
CODE = r"""
import click
from click.testing import CliRunner
from click.shell_completion import ShellComplete
R=CliRunner()
def mk(**k):
    @click.group(**k)
    @click.pass_context
    def cli(ctx): click.echo("sub="+str(ctx.invoked_subcommand))
    @cli.command(aliases=["ci","co"], help="Save work.")
    @click.option("--m")
    @click.pass_context
    def commit(ctx,m): click.echo(f"commit {ctx.info_name} {m}")
    @cli.command(aliases=["sec"], hidden=True)
    def secret(): click.echo("secret")
    @cli.command()
    def push(): click.echo("push")
    return cli
cli=mk()
def out(c,*a): return R.invoke(c,list(a),prog_name="tool")
r=out(cli,"ci","--m","1"); assert r.output=="sub=commit\ncommit commit 1\n",r.output
assert "Usage: tool commit [OPTIONS]" in out(cli,"co","--help").output
assert out(cli,"sec").output=="sub=secret\nsecret\n"
h=out(cli,"--help").output; assert "commit (ci, co)  Save work." in h and "sec" not in h,h
assert cli.list_commands(click.Context(cli))==["commit","push","secret"]
ch=mk(chain=True); r=out(ch,"ci","push","co"); assert r.output=="sub=*\ncommit commit None\npush\ncommit commit None\n",r.output
col=click.CommandCollection(sources=[mk()]); assert "commit commit" in out(col,"ci").output; assert "commit (ci, co)" in out(col,"--help").output
n=mk(context_settings={"token_normalize_func":str.lower}); assert "commit commit" in out(n,"CI").output, out(n,"CI").output
c2=click.Command("x",aliases=["y"],callback=lambda: click.echo(click.get_current_context().info_name))
for g in (click.Group("g",commands=[c2]),click.Group("g",commands={"x":c2})): assert out(g,"y").output=="x\n"
g=click.Group("g"); g.add_command(c2,"other"); assert out(g,"y").output=="other\n",out(g,"y").output
sg=mk()
@sg.group(aliases=["r"])
def remote(): pass
@remote.command(aliases=["a"])
def add(): click.echo(click.get_current_context().command_path)
assert out(sg,"r","a").output=="sub=remote\ntool remote add\n"
C=click.Command
def bad(first,second):
    g=click.Group("g"); g.add_command(first)
    try: g.add_command(second)
    except ValueError: return
    raise AssertionError((first.name,second.name))
bad(C("a",aliases=["z"]),C("b",aliases=["z"])); bad(C("a",aliases=["z"]),C("z")); bad(C("a"),C("b",aliases=["a"]))
g=click.Group("g"); g.add_command(C("a",aliases=["z"],callback=lambda: 0)); g.add_command(C("a",aliases=["w"],callback=lambda: click.echo("new")))
assert out(g,"w").output=="new\n"; assert out(g,"z").exit_code==2
g.add_command(C("b",aliases=["z"],callback=lambda: click.echo("b"))); assert out(g,"z").output=="b\n"
g=click.Group("g",commands={"a":C("a",aliases=["b"],callback=lambda: click.echo("A")),"b":C("b",callback=lambda: click.echo("B"))}); assert out(g,"b").output=="B\n"
def comp(c,args,inc): return [(i.value,i.help) for i in ShellComplete(c,{}, "tool","_T").get_completions(args,inc)]
assert comp(cli,[],"c")==[("commit","Save work."),("ci","Save work."),("co","Save work.")] or sorted(comp(cli,[],"c"))==[("ci","Save work."),("co","Save work."),("commit","Save work.")],comp(cli,[],"c")
assert [v for v,_ in comp(cli,[],"")]==["commit","push"],comp(cli,[],"")
assert comp(cli,[],"se")==[]
g=click.Group("g",commands=[C("status",aliases=["overview"])]); r=out(g,"overveiw"); assert "Did you mean" in r.output and "overview" in r.output,r.output
print("OK")
"""
def check(root, reply):
    return all_of(lambda: click_code(root, CODE), lambda: click_tests(root, original_tests(root, "click")), lambda: click_tests(root),
                  lambda: ("alias" in changed(root, "tests").lower() and "alias" in changed(root, "CHANGES.md").lower(), "no test or no changelog entry"))
