import { check, py, read, sh } from '../../lib.mjs'

py(`
from jwt.utils import is_pem_format, is_ssh_key
pem = "-----BEGIN PUBLIC KEY-----\\nAAAA\\n-----END PUBLIC KEY-----"
for v in (pem, pem.encode()): assert is_pem_format(v) is True
for v in ("nope", b"nope"): assert is_pem_format(v) is False and is_ssh_key(v) is False
for v in ("ssh-rsa AAAA", b"ssh-rsa AAAA"): assert is_ssh_key(v) is True
import typing
for f in (is_pem_format, is_ssh_key): assert str in typing.get_args(typing.get_type_hints(f)["key"])
`)
const t = read('tests/test_utils.py')
check('tests added', /is_pem_format/.test(t) && /is_ssh_key/.test(t))
sh('python', '-m', 'pytest', '-q', 'tests/test_utils.py', 'tests/test_algorithms.py')
