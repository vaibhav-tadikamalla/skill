import json
import traceback


def run(cases):
    out = {}
    for name, case in cases.items():
        try:
            case()
            out[name] = ""
        except BaseException as e:
            out[name] = (f"{type(e).__name__}: {e}".strip() or traceback.format_exc())[:300]
    print("\n@@" + json.dumps(out))
