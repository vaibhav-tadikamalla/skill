export function solve(cwd, sh) {
  sh('bash', ['-c', `sed -i -E 's/^(def is_(pem_format|ssh_key)\\(key: )bytes(\\) -> bool:)/\\1Union[bytes, str]\\3\\n    key = force_bytes(key)/' jwt/utils.py
    printf '\\n\\ndef test_str():\\n    from jwt.utils import is_pem_format, is_ssh_key\\n\\n    assert not is_pem_format("x") and not is_ssh_key("x")\\n' >> tests/test_utils.py`], { cwd })
}
