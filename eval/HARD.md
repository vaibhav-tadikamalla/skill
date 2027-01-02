# The harder development tasks: recipe and rules, written before the first run

Eight tasks in `hard/`, in projects that earlier tests already used. They are for development only and prove nothing about the final product.

| Task | Project | What makes it hard |
|---|---|---|
| h1_doc_rules | marshmallow | the rules for new validators and the changelog stand in CONTRIBUTING.rst; the request does not mention them |
| h2_far_callers | sqlglot | a helper changes; callers in three other folders count on the old behaviour |
| h3_same_hole | django | the same planted fault in eight places; the report names one |
| h4_wrong_trail | werkzeug | the report blames the wrong function; one symptom, two planted causes |
| h5_vague_help | click | "looks messy, can you sort that out?"; five planted causes in two files |
| h6_many_files | django | one new argument for every cache backend, sync, async and docs |
| h7_error_rules | fastify (JavaScript) | a new error must be known in the docs (two places) and the types; the request does not say so |
| h8_wrong_language | django | the report blames LocaleMiddleware; the fault is in the cache, next to a second one of the same kind |

**Finished** means: the hidden check passes. It runs the finished project and, where the project's own rules ask for it, looks for the entry in the docs. Each check was proven with at least one wrong solution (h1 to h8: two each) that fails and two different right ones that pass: `python3 verify.py hard`.
**Test quality:** 34 small bugs (`python3 quality.py --selftest hard`). The tests that come with a task catch none of them.

First runs: plain Sonnet and plain Haiku, once each, effort medium. All results are reported, and no task is dropped or changed because of who passed it.
