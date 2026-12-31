"""Follow one request through a long mixed log."""
from common import *
PROMPT = ('Customers saw one lost payment last night. `logs/server.log` has the whole night. Exactly one payment was captured by the bank but its order was never marked as paid. '
          'Write `answer.json` with "request" (the request id), "order" (the order id) and "reason" (the short error text that stopped it).')
def setup(root):
    r = random.Random(11); L = []
    for i in range(700):
        q, o = f"rq-{r.randrange(16**6):06x}", f"ORD-{10000+i*3}"
        ev = [f"{q} POST /pay order={o}", f"{q} bank authorize ok", f"{q} bank capture ok amount={r.randint(5,400)}.00", f"{q} db update orders set paid where id={o}", f"{q} 200 in {r.randint(40,900)} ms"]
        if i % 23 == 0: ev = ev[:1] + [f"{q} bank authorize declined: insufficient funds", f"{q} 402 in {r.randint(40,300)} ms"]
        elif i % 31 == 0: ev = ev[:3] + [f"{q} db error: connection reset, retry 1", f"{q} db update orders set paid where id={o}", ev[4]]
        elif i == 397: ev = ev[:3] + [f"{q} db note: row version conflict on orders", f"{q} 200 in 1204 ms"]
        t = i * 40
        for k, e in enumerate(ev): L.append((t + k * r.randint(5, 60), e))
    L.sort(key=lambda x: x[0])
    write(root, "logs/server.log", "".join(f"02:{t//60000%60:02d}:{t//1000%60:02d}.{t%1000:03d} worker{hash_(e)} {e}\n" for t, e in L)); git_init(root)
def hash_(e): return sum(map(ord, e[:9])) % 8
def truth(root):
    paid, cap = {}, {}; order = {}
    for l in read(root, "logs/server.log").splitlines():
        p = l.split(" ", 3); q = p[2]
        if "POST /pay" in l: order[q] = l.split("order=")[1]
        if "capture ok" in l: cap[q] = 1
        if "update orders set paid" in l: paid[q] = 1
    q = [q for q in cap if q not in paid]; assert len(q) == 1
    return q[0], order[q[0]]
def solve(root):
    q, o = truth(root); write(root, "answer.json", json.dumps({"request": q, "order": o, "reason": "row version conflict on orders"}))
def check(root, reply):
    q, o = truth(root); a = load_json(root, "answer.json") or {}
    ok = a.get("request") == q and a.get("order") == o and "version conflict" in str(a.get("reason"))
    return ok, "ok" if ok else str(a)[:200]
