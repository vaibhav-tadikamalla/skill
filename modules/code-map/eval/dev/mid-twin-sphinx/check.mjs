import { py, sh } from '../../lib.mjs'

py(`
import pathlib, tempfile
from sphinx.testing.util import SphinxTestApp
from sphinx.domains import Index, IndexEntry
from sphinx.domains.python import PythonDomain

class Extra(Index):
    name = "extra"; localname = "Extra Index Name"; shortname = "extra"
    def generate(self, docnames=None):
        return [("e", [IndexEntry("entryname", 0, "index", "anchor", "", "", "")])], False
PythonDomain.indices = [*PythonDomain.indices, Extra]

def build(builder, value):
    d = pathlib.Path(tempfile.mkdtemp())
    (d / "conf.py").write_text("")
    (d / "index.rst").write_text("Title\\n=====\\n\\n.. py:module:: mymod\\n\\n.. py:function:: f\\n")
    app = SphinxTestApp(builder, srcdir=d, confoverrides={f"{builder}_domain_indices": value, "extensions": []})
    app.build(force_all=True)
    if builder == "html": return (app.outdir / "py-modindex.html").exists(), (app.outdir / "py-extra.html").exists()
    text = "".join(p.read_text() for p in app.outdir.glob("*.tex*"))
    return "Python Module Index" in text, "Extra Index Name" in text

for b in ("latex", "texinfo", "html"):
    for value, want in ((True, (True, True)), (["py-modindex"], (True, False)), (["py-extra"], (False, True)), (False, (False, False))):
        got = build(b, value)
        assert got == want, (b, value, got)
`)
sh('python', '-m', 'pytest', '-q', '-p', 'no:cacheprovider', 'tests/test_builders/test_build_texinfo.py', 'tests/test_writers')
