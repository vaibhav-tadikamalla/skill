"""marshmallow: a new field option that touches loading, errors, unknown keys and start-up checks."""
from common import *
REPO = "marshmallow"; TESTS = r"^tests/"; GIVEN = ["tests/test_schema.py", "tests/test_deserialization.py", "tests/test_utils.py", "tests/test_fields.py"]
PROMPT = """This is the marshmallow library. Add input aliases for fields: `fields.Str(aliases=["mail", "e-mail"])`. Every field class accepts `aliases`. Rules:
1. When loading, a field takes its value from its normal key (its `data_key`, or else its name). If that key is not in the input, it takes the first alias, in the order given, that is in the input.
2. An alias is a known key, also when the normal key is used: it is never reported as unknown.
3. An error of the field is reported under the key the value came from. A missing required field is reported under the normal key.
4. Aliases also work with `partial=True`, with `many=True` and inside `Nested` fields. Dumping never uses an alias.
5. Creating a schema raises `ValueError`, with the alias in the message, when an alias of a loadable field is also the normal key or an alias of another loadable field.

All existing tests must keep passing without changes. Add tests, and add an entry to CHANGELOG.rst. Run tests with `PYTHONPATH=src python3 -m pytest -q`."""
def setup(root): project(root, REPO)
def solve(root):
    f = "src/marshmallow/fields.py"
    sub(root, f, "        data_key: str | None = None,\n        attribute: str | None = None,\n        validate", "        data_key: str | None = None,\n        aliases: typing.Iterable[str] = (),\n        attribute: str | None = None,\n        validate")
    sub(root, f, "        self.data_key = data_key\n        self.validate = validate\n", "        self.data_key = data_key\n        self.aliases = (aliases,) if isinstance(aliases, str) else tuple(aliases)\n        self.validate = validate\n")
    f = "src/marshmallow/schema.py"
    sub(root, f, "                raw_value = data.get(field_name, missing)\n                if raw_value is missing:\n", "                main_key = field_name\n                raw_value = data.get(field_name, missing)\n                if raw_value is missing:\n                    for alias in field_obj.aliases:\n                        if alias in data:\n                            field_name, raw_value = alias, data[alias]\n                            break\n                if raw_value is missing:\n")
    sub(root, f, "                for key in set(data) - fields:\n", "                known = {a for f in self.load_fields.values() for a in f.aliases}\n                for key in set(data) - fields - known:\n")
    sub(root, f, "        load_attributes = [obj.attribute or name for", """        taken = {
            obj.data_key if obj.data_key is not None else name: name
            for name, obj in load_fields.items()
        }
        owners: dict[str, str] = {}
        for name, obj in load_fields.items():
            for alias in obj.aliases:
                if taken.get(alias, name) != name:
                    raise ValueError(f"The alias {alias!r} of {name!r} is the key of another field.")
                if owners.setdefault(alias, name) != name:
                    raise ValueError(f"The alias {alias!r} is used by two fields.")
        load_attributes = [obj.attribute or name for""")
    write(root, "CHANGELOG.rst", read(root, "CHANGELOG.rst").replace("Features:\n\n", "Features:\n\n- Add ``aliases`` to fields.\n", 1))
    write(root, "tests/test_aliases.py", 'from marshmallow import Schema, fields\n\n\ndef test_alias():\n    class S(Schema):\n        a = fields.Str(aliases=["b"])\n\n    assert S().load({"b": "x"}) == {"a": "x"}\n')
S = "src/marshmallow/schema.py"
MUTANTS = [("last alias first", S, "for alias in field_obj.aliases:\n                        if alias in data", "for alias in reversed(field_obj.aliases):\n                        if alias in data"),
           ("alias wins over key", S, "                if raw_value is missing:\n                    for alias", "                if True:\n                    for alias"),
           ("alias is unknown", S, "set(data) - fields - known", "set(data) - fields"),
           ("used alias unknown only with key", S, "set(data) - fields - known", "set(data) - fields - {a for n, f in self.load_fields.items() for a in f.aliases if (f.data_key or n) not in data}"),
           ("error under normal key", S, "field_name, raw_value = alias, data[alias]", "raw_value = data[alias]"),
           ("missing under alias", S, "                            break\n                if raw_value is missing:\n", "                            break\n                if raw_value is missing:\n                    field_name = (*field_obj.aliases, field_name)[0]\n"),
           ("no clash with key", S, "if taken.get(alias, name) != name:", "if False:"), ("no clash with alias", S, "if owners.setdefault(alias, name) != name:", "if False:"),
           ("partial ignores alias", S, "                if raw_value is missing:\n                    for alias", "                if raw_value is missing and not partial:\n                    for alias")]
H = "from marshmallow import Schema, fields, ValidationError, INCLUDE, EXCLUDE, validate\ndef err(s,d,**k):\n    try: s.load(d,**k)\n    except ValidationError as e: return e.messages\n    return None\n"
PROBES = [("None under the normal key counts as given", H + "class S(Schema): a=fields.Str(aliases=['b'])\nm=err(S(),{'a':None,'b':'x'}); assert m=={'a':['Field may not be null.']},m\nprint('OK')"),
          ("INCLUDE does not copy an unused alias", H + "class S(Schema): a=fields.Str(aliases=['b'])\nr=S(unknown=INCLUDE).load({'a':'1','b':'2','z':3}); assert r=={'a':'1','z':3},r\nprint('OK')"),
          ("any iterable, schema used twice", H + "class S(Schema): a=fields.Str(aliases=(x for x in ['b','c']))\nfor _ in range(2): assert S().load({'c':'1'})=={'a':'1'}\nprint('OK')"),
          ("a plain string is not split into letters", H + "try:\n    class S(Schema): a=fields.Str(aliases='mail')\n    s=S()\nexcept (TypeError,ValueError): s=None\nassert s is None or err(s,{'m':'x'}) is not None\nprint('OK')")]
CODE = H + r"""
class P(Schema): city=fields.Str(required=True,aliases=['town'])
class S(Schema):
    email=fields.Email(required=True,data_key='eMail',aliases=['mail','e-mail'])
    age=fields.Int(aliases=['years'],validate=validate.Range(min=1)); home=fields.Nested(P,aliases=['addr']); tags=fields.List(fields.Str(),aliases=['t'])
s=S(); x='a@b.co'
assert s.load({'mail':x})=={'email':x}; assert s.load({'eMail':x,'mail':'c@d.co'})=={'email':x}; assert s.load({'e-mail':'z@z.co','mail':x})=={'email':x}
assert err(s,{'mail':'bad'})=={'mail':['Not a valid email address.']}; assert err(s,{})=={'eMail':['Missing data for required field.']}
m=err(s,{'mail':x,'years':0,'q':1}); assert set(m)=={'years','q'},m
assert err(s,{'email':x})=={'eMail':['Missing data for required field.'],'email':['Unknown field.']}
assert s.load({'mail':x,'addr':{'town':'B'}})=={'email':x,'home':{'city':'B'}}; assert err(s,{'mail':x,'addr':{}})=={'addr':{'city':['Missing data for required field.']}}
assert s.load({'years':'3'},partial=True)=={'age':3}; assert s.load({'years':'3'},partial=('email',))=={'age':3}
assert S(many=True).load([{'mail':x},{'eMail':x,'years':2}])==[{'email':x},{'email':x,'age':2}]; assert err(S(many=True),[{'mail':x},{'mail':'no'}])=={1:{'mail':['Not a valid email address.']}}
assert s.dump({'email':x,'age':1})=={'eMail':x,'age':1}; assert S(unknown=EXCLUDE).load({'mail':x,'q':1})=={'email':x}
def bad(**f):
    try: type('T',(Schema,),f)()
    except ValueError as e: return str(e)
    raise AssertionError('no error')
F=fields
assert 'zed' in bad(a=F.Str(aliases=['zed']),zed=F.Str()); assert 'zed' in bad(a=F.Str(aliases=['zed']),b=F.Str(data_key='zed')); assert 'zed' in bad(a=F.Str(aliases=['zed']),b=F.Int(aliases=['zed']))
type('T',(Schema,),dict(a=F.Str(aliases=['b']),b=F.Str(data_key='c')))(); type('T',(Schema,),dict(a=F.Str(aliases=['b']),b=F.Str(dump_only=True)))()
for c in (F.Int,F.Dict,F.Raw,F.DateTime,F.Boolean,F.UUID,F.Url): c(aliases=['q'])
F.Pluck(P,'city',aliases=['q']); F.Enum(__import__('enum').Enum('E','A'),aliases=['q']); F.Constant(1,aliases=['q']); F.Method(aliases=['q']); F.Function(aliases=['q']); F.Tuple((F.Int(),),aliases=['q'])
print('OK')"""
def check(root, reply):
    return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO), lambda: tests(root, "tests"),
                  lambda: ("alias" in added(root, "tests") and "alias" in added(root, "CHANGELOG.rst"), "no test or no changelog entry"))
