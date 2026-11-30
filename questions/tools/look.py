"""The Grid · look at one section's questions as they will appear (diagrams included), without touching the real
question files. Checks the section, renders it in a scratch copy of the preview page, and saves PNG screenshots.

    python3 questions/tools/look.py differentiation 12.10 /tmp/look        # add 'light' for the light theme
Prints the PNG paths. Open them with the Read tool to see the questions."""
import json, os, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build  # noqa: E402

topic, sec, out = sys.argv[1], sys.argv[2], sys.argv[3]
theme = sys.argv[4] if len(sys.argv) > 4 else "dark"
meta, sections, items, figs, probs = build.collect(topic, sec)
if probs:
    print(f"{len(probs)} problem(s) (showing what passed anyway):"); [print(" -", p) for p in probs]
repo = os.path.dirname(os.path.dirname(HERE))
tmp = tempfile.mkdtemp(prefix=f"look-{sec}-")
for d in ("css", "js"):
    shutil.copytree(os.path.join(repo, d), os.path.join(tmp, d))
os.makedirs(os.path.join(tmp, "questions", "tools"))
shutil.copy(os.path.join(repo, "questions", "preview.html"), os.path.join(tmp, "questions"))
shutil.copy(os.path.join(HERE, "render.py"), os.path.join(tmp, "questions", "tools"))
for path, svg in figs.items():
    full = os.path.join(tmp, "questions", path); os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w").write(svg)
data = {"subject": meta.SUBJECT, "level": meta.LEVEL, "topic": topic, "title": meta.TITLE, "spec": meta.SPEC,
        "skills": [{"id": s["id"], "year": s["year"]} for s in meta.SECTIONS], "questions": items}
os.makedirs(os.path.join(tmp, "questions", meta.LEVEL_DIR), exist_ok=True)
json.dump(data, open(os.path.join(tmp, "questions", meta.LEVEL_DIR, topic + ".json"), "w"), ensure_ascii=False)
cat = {"subjects": [{"id": "x", "levels": [{"title": "", "sections": [{"topics": [{"id": topic, "title": meta.TITLE, "count": len(items), "file": f"{meta.LEVEL_DIR}/{topic}.json"}]}]}]}]}
json.dump(cat, open(os.path.join(tmp, "questions", "index.json"), "w"))
r = subprocess.run([sys.executable, os.path.join(tmp, "questions", "tools", "render.py"), topic, sec, out] + (["light"] if theme == "light" else []), capture_output=True, text=True)
print(r.stdout.strip() or r.stderr[-800:])
shutil.rmtree(tmp, ignore_errors=True)
