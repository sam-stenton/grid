"""Rebuilds questions/index.json (the catalogue the Quiz setup screen reads) from the topic files. Run from the repo root:
   python3 questions/build_index.py questions
Counts come from the topic files themselves, so run it after adding or changing questions."""
import json, os, sys
root = sys.argv[1]
SPEC = "Edexcel A level Mathematics (9MA0)"
SECTIONS = [
  ("pure", "Pure", [("proof", "Pure 1", "Proof"), ("algebra", "Pure 2", "Algebra and functions"), ("coordinate-geometry", "Pure 3", "Coordinate geometry"),
                    ("sequences-series", "Pure 4", "Sequences and series"), ("trigonometry", "Pure 5", "Trigonometry"), ("exp-log", "Pure 6", "Exponentials and logarithms"),
                    ("differentiation", "Pure 7", "Differentiation"), ("integration", "Pure 8", "Integration"), ("numerical-methods", "Pure 9", "Numerical methods"),
                    ("vectors", "Pure 10", "Vectors")]),
  ("statistics", "Statistics", [("sampling", "Statistics 1", "Statistical sampling"), ("data", "Statistics 2", "Data presentation and interpretation"),
                                ("probability", "Statistics 3", "Probability"), ("distributions", "Statistics 4", "Statistical distributions"),
                                ("hypothesis-testing", "Statistics 5", "Statistical hypothesis testing")]),
  ("mechanics", "Mechanics", [("units", "Mechanics 6", "Quantities and units"), ("kinematics", "Mechanics 7", "Kinematics"),
                              ("forces", "Mechanics 8", "Forces and Newton's laws"), ("moments", "Mechanics 9", "Moments")]),
]
sections = []
for sid, stitle, topics in SECTIONS:
    out = []
    for tid, code, title in topics:
        rel = f"maths/a-level/{tid}.json"
        t = {"id": tid, "code": code, "title": title, "file": rel, "count": 0, "skills": []}
        p = os.path.join(root, rel)
        if os.path.exists(p):
            data = json.load(open(p))
            qs = data["questions"]
            t["count"] = len(qs)
            skills = [k if isinstance(k, dict) else {"id": k, "year": 0} for k in data["skills"]]   # year 1 or 2 (0 = not set)
            t["skills"] = [{"id": k["id"], "year": k.get("year", 0), "count": sum(q["skill"] == k["id"] for q in qs)} for k in skills]
        out.append(t)
    sections.append({"id": sid, "title": stitle, "topics": out})
cat = {"version": 1,
       "subjects": [
         {"id": "maths", "title": "Maths", "levels": [
           {"id": "a-level", "title": "A level", "spec": SPEC, "sections": sections},
           {"id": "gcse", "title": "GCSE", "soon": True, "sections": []},
           {"id": "further", "title": "Further Maths", "soon": True, "sections": []}]},
         {"id": "sport", "title": "Sport", "soon": True, "levels": []}]}
json.dump(cat, open(os.path.join(root, "index.json"), "w"), ensure_ascii=False, indent=1)
print("index.json written")
