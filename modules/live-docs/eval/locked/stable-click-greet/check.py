from click.testing import CliRunner
from greet import greet

r = CliRunner().invoke(greet, ["Ann", "--count", "2"])
assert r.exit_code == 0 and r.output == "Hello Ann!\nHello Ann!\n", r.output
assert CliRunner().invoke(greet, ["Ann", "--shout"]).output == "HELLO ANN!\n"
assert CliRunner().invoke(greet, ["Ann", "--count", "0"]).exit_code != 0
assert CliRunner().invoke(greet, []).exit_code != 0
