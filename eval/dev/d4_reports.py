"""marshmallow: three user reports, no failing test."""
from common import *
REPO = "marshmallow"; TESTS = r"^tests/"; GIVEN = ["tests/test_schema.py", "tests/test_deserialization.py", "tests/test_utils.py", "tests/test_fields.py"]
PROMPT = """This is the marshmallow library. All tests pass, but users sent three bug reports. Find each cause, fix it in `src/marshmallow`, and add tests so that each bug would be caught if it came back.

A. "Two of my fields write into the same object: `street = fields.Str(attribute='address.street')` and `city = fields.Str(attribute='address.city')`. After `load()` only one of the two is there."
B. "I load with `partial=('user.name',)`. My schema has the nested fields `user` and `username_info`, and it seems that the nested names get mixed up: a required field inside `user` that I did list is still reported as missing."
C. "I have `author = fields.Nested(AuthorSchema, only=('id', 'name'))`. When I create the book schema with `only=('author.name', 'author.email')` I expect just the name, because the field allows only id and name. I also get the email."

Run tests with `PYTHONPATH=src python3 -m pytest -q`."""
IS = '                if set_operation == "intersection":\n                    new_options &= self.set_class(original_options)\n'
BUGS = {"A": ("src/marshmallow/utils.py", "target = dct.setdefault(head, {})", "target = dct[head] = {}"), "B": ("src/marshmallow/schema.py", 'prefix = attr_name + "."', "prefix = attr_name"),
        "C": ("src/marshmallow/schema.py", IS, "")}
def setup(root):
    project(root, REPO)
    for f, good, bad in BUGS.values(): sub(root, f, good, bad)
    for f, names in DROP.items(): drop_py_tests(root, f, names)
    commit(root)
DROP = {"tests/test_utils.py": ["test_set_value"], "tests/test_deserialization.py": ["test_nested_partial_tuple", "test_nested_partial_tuple_with_data_key"],
        "tests/test_schema.py": ["test_nested_only_inheritance", "test_nested_only_empty_inheritance"],
        "tests/test_fields.py": ["test_list_nested_partial_propagated_to_nested", "test_tuple_nested_partial_propagated_to_nested", "test_dict_nested_partial_propagated_to_nested",
                                 "test_list_nested_class_only_and_exclude_merged_with_nested", "test_dict_nested_only_and_exclude_merged_with_nested", "test_list_nested_class_multiple_dumps"]}
def solve(root):
    for f, *_ in BUGS.values(): write(root, f, read(BASE / REPO, f))
    write(root, "tests/test_reports.py", 'from marshmallow import Schema, fields\n\n\ndef test_a():\n    class S(Schema):\n        a = fields.Str(attribute="x.a")\n        b = fields.Str(attribute="x.b")\n\n    assert S().load({"a": "1", "b": "2"}) == {"x": {"a": "1", "b": "2"}}\n')
MUTANTS = [("bug A", *BUGS["A"]), ("bug B", *BUGS["B"]), ("bug C", *BUGS["C"]),
           ("dotted attribute only one level deep", "src/marshmallow/utils.py", "        set_value(target, rest, value)\n", "        target[rest] = value\n")]
PROBES = []
H = "from marshmallow import Schema, fields, ValidationError\n"
CODE = H + r"""
class S(Schema):
    street=fields.Str(attribute='address.street'); city=fields.Str(attribute='address.city'); z=fields.Str(attribute='address.geo.z'); y=fields.Str(attribute='address.geo.y')
assert S().load(dict(street='s',city='c',z='1',y='2'))=={'address':{'street':'s','city':'c','geo':{'z':'1','y':'2'}}}
class U(Schema): name=fields.Str(required=True); mail=fields.Str(required=True)
class T(Schema): user=fields.Nested(U); username_info=fields.Nested(U)
assert T().load({'user':{'mail':'m'}},partial=('user.name',))=={'user':{'mail':'m'}}
try: T().load({'user':{},'username_info':{}},partial=('user.name',)); raise AssertionError
except ValidationError as e: assert e.messages=={'user':{'mail':['Missing data for required field.']},'username_info':{'name':['Missing data for required field.'],'mail':['Missing data for required field.']}},e.messages
class A(Schema): id=fields.Int(); name=fields.Str(); email=fields.Str()
class B(Schema): author=fields.Nested(A,only=('id','name')); other=fields.Nested(A,exclude=('id',))
a=dict(id=1,name='n',email='e')
assert B(only=('author.name','author.email')).dump({'author':a})=={'author':{'name':'n'}}; assert B().dump({'author':a})=={'author':{'id':1,'name':'n'}}; assert B(exclude=('other.name',)).dump({'other':a})=={'other':{'email':'e'}}
print('OK')"""
def check(root, reply):
    return all_of(lambda: pycode(root, CODE), lambda: upstream(root, REPO), lambda: tests(root, "tests"), lambda: (bool(added(root, "tests").strip()), "no test added"))
