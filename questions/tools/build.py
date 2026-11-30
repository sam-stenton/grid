"""The Grid · build a topic's question file from its section sources, checking everything.

    python3 questions/tools/build.py differentiation            # build questions/maths/a-level/differentiation.json
    python3 questions/tools/build.py differentiation --only 12.3 # check one section without writing

Reads questions/src/<topic>/topic.py (title, level, the textbook sections with their years) and every s*.py beside it.
Writes the topic JSON and the figures (questions/maths/a-level/fig/<topic>/*.svg), then rebuilds questions/index.json.
Stops with a list of problems if any check fails.
"""
import importlib.util, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bank  # noqa: E402
from bank import Fig  # noqa: E402

ROOT = os.path.dirname(HERE)                       # questions/
LIMITS = dict(q=170, opt=44, explain=150)


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def lint_text(s, where, probs):
    for m in re.finditer(r"\^([A-Za-z]{2,})", s):                 # an unbraced power is digits or ONE letter: x^2y = x²y, e^x
        probs.append(f"{where}: power ^{m.group(1)} in {s!r} only raises the first letter: use braces, e.g. e^{{kx}}")
    if s.count("(") != s.count(")") or s.count("{") != s.count("}"):
        probs.append(f"{where}: brackets don't balance in {s!r}")
    if "**" in s or "*" in s:
        probs.append(f"{where}: use × or juxtaposition, not * in {s!r}")


def section_file(code):
    ch, sec = code.split(".")
    return f"s{ch}_{int(sec):02d}.py"


def collect(topic, only=None):
    """Run the section files and check every question. Returns (meta, sections, items, figs, problems)."""
    src = os.path.join(ROOT, "src", topic)
    meta = load(os.path.join(src, "topic.py"), "topic_meta")
    sections = {s["id"].split(" ")[0]: s for s in meta.SECTIONS}
    files = sorted(f for f in os.listdir(src) if re.match(r"s\d+_\d+\.py$", f))
    if only:
        files = [f for f in files if f == section_file(only)]          # leave other people's sections alone
    probs, by_sec = [], {}
    for f in files:
        before = len(bank.QUESTIONS)
        try:
            m = load(os.path.join(src, f), f[:-3])
        except Exception as e:  # a broken section file
            probs.append(f"{f}: failed to run: {type(e).__name__}: {e}")
            continue
        sec = getattr(m, "SECTION", None)
        if sec not in sections:
            probs.append(f"{f}: SECTION {sec!r} is not one of {list(sections)}")
            continue
        if only and sec != only:
            del bank.QUESTIONS[before:]
            continue
        by_sec.setdefault(sec, []).extend(bank.QUESTIONS[before:])
    out, figs = [], {}
    for sec_code, s in sections.items():
        qs = by_sec.get(sec_code, [])
        for n, Q in enumerate(qs, 1):
            qid = f"{meta.PREFIX}-{sec_code.replace('.', '-')}-{n:03d}"
            where = f"{sec_code} #{n} ({os.path.basename(Q['file'])})"
            opts, ok = Q["options"], []
            if not 2 <= len(opts) <= 4:
                probs.append(f"{where}: needs 2 to 4 options")
                continue
            if len(Q["checks"]) != len(opts):
                probs.append(f"{where}: {len(Q['checks'])} checks for {len(opts)} options")
                continue
            for k, c in enumerate(Q["checks"]):
                try:
                    ok.append(bool(c()))
                except Exception as e:
                    probs.append(f"{where}: check for option {k} raised {type(e).__name__}: {e}")
                    ok.append(None)
            if ok.count(True) != 1 or ok[Q["answer"]] is not True:
                probs.append(f"{where}: exactly one option must pass and it must be option {Q['answer']}; got {ok} for {Q['text']!r}")
            mis = Q["mis"] or []
            if len(mis) != len(opts) or any(m is None for k, m in enumerate(mis) if k != Q["answer"]):
                probs.append(f"{where}: give a misconception for every wrong option (None for the right one)")
            if Q["difficulty"] not in (1, 2, 3):
                probs.append(f"{where}: difficulty must be 1, 2 or 3")
            if not Q["style"]:
                probs.append(f"{where}: give a style")
            text_opts = [o for o in opts if isinstance(o, str)]
            if len(set(text_opts)) != len(text_opts):
                probs.append(f"{where}: two options are the same")
            if len(Q["text"]) > LIMITS["q"]:
                probs.append(f"{where}: question is {len(Q['text'])} characters (max {LIMITS['q']})")
            if len(Q["explain"]) > LIMITS["explain"]:
                probs.append(f"{where}: explanation is {len(Q['explain'])} characters (max {LIMITS['explain']})")
            lint_text(Q["text"], where, probs); lint_text(Q["explain"], where + " explain", probs)
            jopts = []
            for k, o in enumerate(opts):
                if isinstance(o, Fig):
                    path = f"{meta.LEVEL_DIR}/fig/{topic}/{qid}-o{k}.svg"
                    figs[path] = o.plot.svg(o.alt)
                    jopts.append({"fig": path, "alt": o.alt})
                else:
                    if len(o) > LIMITS["opt"]:
                        probs.append(f"{where}: option {o!r} is {len(o)} characters (max {LIMITS['opt']})")
                    lint_text(o, f"{where} option {k}", probs)
                    jopts.append(o)
            item = {"id": qid, "type": "mcq", "skill": s["id"], "q": Q["text"], "options": jopts, "answer": Q["answer"],
                    "explain": Q["explain"], "difficulty": Q["difficulty"], "style": Q["style"],
                    "mis": mis, "source": Q["source"] or "original"}
            if Q["fig"] is not None:
                fg = Q["fig"]
                path = f"{meta.LEVEL_DIR}/fig/{topic}/{qid}.svg"
                figs[path] = fg.plot.svg(fg.alt) if isinstance(fg, Fig) else fg.svg()
                item["fig"] = path
                if isinstance(fg, Fig):
                    item["fig_alt"] = fg.alt
            out.append(item)
    return meta, sections, out, figs, probs


def main():
    topic = sys.argv[1]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    meta, sections, out, figs, probs = collect(topic, only)
    figdir = os.path.join(ROOT, meta.LEVEL_DIR, "fig", topic)
    # report
    print(f"{'section':<8}{'n':>4}  d1 d2 d3  styles")
    for sec_code in sections:
        qs = [x for x in out if x["skill"] == sections[sec_code]["id"]]
        if only and sec_code != only:
            continue
        diff = [sum(x["difficulty"] == k for x in qs) for k in (1, 2, 3)]
        styles = {}
        for x in qs:
            styles[x["style"]] = styles.get(x["style"], 0) + 1
        top = max(styles.values()) if styles else 0
        flag = "  ← one style is over half" if qs and top > len(qs) / 2 else ""
        print(f"{sec_code:<8}{len(qs):>4}  {diff[0]:>2} {diff[1]:>2} {diff[2]:>2}  {len(styles)} styles{flag}")
    if probs:
        print(f"\n{len(probs)} problem(s):")
        for p in probs:
            print(" -", p)
        sys.exit(1)
    if only:
        print("\nAll checks passed (nothing written: --only).")
        return
    os.makedirs(figdir, exist_ok=True)
    for f in os.listdir(figdir):
        if f.endswith(".svg"):
            os.remove(os.path.join(figdir, f))
    for path, svg in figs.items():
        with open(os.path.join(ROOT, path), "w") as fh:
            fh.write(svg)
    data = {"subject": meta.SUBJECT, "level": meta.LEVEL, "topic": topic, "title": meta.TITLE, "spec": meta.SPEC,
            "skills": [{"id": s["id"], "year": s["year"]} for s in meta.SECTIONS], "questions": out}
    with open(os.path.join(ROOT, meta.LEVEL_DIR, f"{topic}.json"), "w") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    os.system(f'{sys.executable} "{os.path.join(ROOT, "build_index.py")}" "{ROOT}" > /dev/null')
    print(f"\nWrote {len(out)} questions and {len(figs)} figures. All checks passed.")


if __name__ == "__main__":
    main()
