import { py, sh } from '../../lib.mjs'

process.env.PYTHONPATH = 'lib:test/lib:test'
for (const mode of ['merge', 'replace']) {
  process.env.ANSIBLE_HASH_BEHAVIOUR = mode
  py(`
from ansible.inventory.data import InventoryData
inv = InventoryData()
inv.add_group("g"); inv.add_host("h", "g")
merge = ${mode === 'merge' ? 'True' : 'False'}
for name, get in (("h", lambda: inv.get_host("h").vars), ("g", lambda: inv.groups["g"].vars)):
    inv.set_variable(name, "d", {"a": 1}); inv.set_variable(name, "d", {"b": 2})
    assert get()["d"] == ({"a": 1, "b": 2} if merge else {"b": 2}), (name, get())
    inv.set_variable(name, "s", "x"); inv.set_variable(name, "s", "y"); assert get()["s"] == "y"
    inv.set_variable(name, "s", {"k": 1}); assert get()["s"] == {"k": 1}
    inv.set_variable(name, "s", [1]); assert get()["s"] == [1]
inv.set_variable("g", "ansible_group_priority", 5); assert inv.groups["g"].priority == 5
`)
}
delete process.env.ANSIBLE_HASH_BEHAVIOUR
sh('python', '-m', 'pytest', '-q', '-p', 'no:cacheprovider', 'test/units/inventory', 'test/units/plugins/inventory')
