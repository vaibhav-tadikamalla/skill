export function solve(cwd, sh) {
  sh('bash', ['-c', `sed -i -E 's/= make_id\\((self\\.env, self\\.state\\.document|env, document), ([^,]+), /= make_id(\\1, prefix=\\2, term=/' sphinx/domains/javascript.py sphinx/domains/rst.py sphinx/domains/std/__init__.py sphinx/domains/python/*.py
    sed -i -E "s/make_id\\(app.env, document, prefix, term\\)/make_id(app.env, document, prefix=prefix, term=term)/; s/make_id\\(app.env, document, 'term', 'Sphinx'\\)/make_id(app.env, document, prefix='term', term='Sphinx')/; s/make_id\\(app.env, document, 'term'\\)/make_id(app.env, document, prefix='term')/" tests/test_util/test_util_nodes.py
    perl -0pi -e "s/(def make_id\\(\\n    env: BuildEnvironment,\\n    document: nodes.document,\\n)/\\$1    *,\\n/" sphinx/util/nodes.py`], { cwd })
}
