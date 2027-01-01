export function solve(cwd, sh) {
  sh('bash', ['-c', `sed -i "s/def merge_hash(x, y, recursive=True/def merge_hash(x, y, *, recursive=True/; s/merge_hash(x_value, y_value, recursive, list_merge)/merge_hash(x_value, y_value, recursive=recursive, list_merge=list_merge)/" lib/ansible/utils/vars.py
    sed -i "s/merge_hash(dictionary, result, recursive, list_merge)/merge_hash(dictionary, result, recursive=recursive, list_merge=list_merge)/" lib/ansible/plugins/filter/core.py
    sed -i -E "s/merge_hash\\(low, high, (True|False), /merge_hash(low, high, recursive=\\1, list_merge=/" test/units/utils/test_vars.py`], { cwd })
}
