"""Builds js/onepct-bank.js and img/onepct/bank/*.svg from the question bank (bank-*.json + svg/).
Run: python3 tools/build-onepct-bank.py /path/to/only-the-few-bank"""
import json, os, shutil, sys, glob
src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out_img = os.path.join(root, "img/onepct/bank")
os.makedirs(out_img, exist_ok=True)
qs, used = [], set()
def pic(p):
    name = os.path.basename(p); used.add(name)
    return "img/onepct/bank/" + name
for f in sorted(glob.glob(os.path.join(src, "bank-*.json"))):
    for q in json.load(open(f))["questions"]:
        if q.get("status") != "ready": continue
        o = {k: q[k] for k in ("id", "lv", "kind", "q", "ans", "why") if k in q}
        if q.get("accept"): o["accept"] = q["accept"]
        if q.get("opts"):
            o["opts"] = [x if isinstance(x, str) else ({"t": x["t"], "img": pic(x["svg"])} if x.get("svg") else {"t": x["t"]}) for x in q["opts"]]
        if q.get("art"): o["stim"] = {"t": "img", "src": pic(q["art"])}
        qs.append(o)
for name in used: shutil.copy(os.path.join(src, "svg", name), os.path.join(out_img, name))
with open(os.path.join(root, "js/onepct-bank.js"), "w") as fh:
    fh.write("/* Pip · 100:1: the Classic pool, built from the question bank by tools/build-onepct-bank.py. Don't edit by hand. */\n")
    fh.write("window.OnePctBank = " + json.dumps({"qs": qs}, ensure_ascii=False, indent=0).replace("\n", "") + ";\n")
print(len(qs), "questions,", len(used), "pictures")
