"""The Grid · svgplot: small, exact maths diagrams for quiz questions, as SVG.

Diagrams are drawn from the maths itself (a tangent really touches its curve), and they carry CSS classes instead of
fixed colours, so on the projector they follow the dark/light theme (css/maths.css styles .qfig). Default colours are
set too, so a figure still looks right opened on its own.

    from svgplot import Plot
    p = Plot(xlim=(-1, 4), ylim=(-3, 5))            # 400 x 260 by default
    p.curve(lambda x: x**2 - 3*x)                    # main curve
    p.line(m=5, c=-16, style="tan")                  # a straight line, clipped to the box
    p.point(4, 4, "(4, 4)")
    p.xticks([1.5, 3]); p.yticks([-2.25])
    svg_text = p.svg()

Styles: "main" (the curve), "alt" (a second curve), "dash" (dashed curve), "tan" (tangent or line), "guide" (thin
dashed helper line), "fill" (shaded area). Labels use a mini markup: single letters become italic, ^2 or ^{-1} is a
superscript, and ' is a prime (f'(x)).
"""
import math, re

COLOURS = {"ax": "#8B95A5", "main": "#76CFDB", "alt": "#EDA45E", "dash": "#A79BFF", "tan": "#EDA45E", "guide": "#5A6577",
           "txt": "#E8ECF2", "pt": "#E8ECF2", "fill": "#76CFDB"}


def _num(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def _esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def label_markup(s):
    """Mini markup for labels: x^2, x^{-1}, single letters italic, f'(x) with a proper prime, minus signs."""
    s = str(s).replace("-", "−").replace("'", "′")
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        if ch == "^":
            if i + 1 < len(s) and s[i + 1] == "{":
                j = s.index("}", i)
                sup, i = s[i + 2:j], j + 1
            else:
                m = re.match(r"[\w.−]+", s[i + 1:])
                sup = m.group(0) if m else ""
                i += 1 + len(sup)
            out.append(f'<tspan baseline-shift="super" font-size="70%">{_esc(sup)}</tspan>')
            continue
        if ch.isalpha() and ch.isascii():
            j = i
            while j < len(s) and s[j].isalpha() and s[j].isascii():
                j += 1
            word = s[i:j]
            if len(word) == 1 and word != "O":
                out.append(f'<tspan font-style="italic" class="g-it">{word}</tspan>')
            else:
                out.append(_esc(word))
            i = j
            continue
        out.append(_esc(ch))
        i += 1
    return "".join(out)


class Plot:
    def __init__(self, xlim=(-5, 5), ylim=(-5, 5), w=400, h=260, axes=True, xlabel="x", ylabel="y", origin=True,
                 pad=(14, 16, 22, 16), grid=False):
        """xlim/ylim: the visible maths range. w/h: size in SVG units (keep about 400 x 260 for answer options,
        up to 420 x 320 for a question figure). pad = (top, right, bottom, left) in SVG units."""
        self.x0, self.x1 = xlim
        self.y0, self.y1 = ylim
        self.w, self.h = w, h
        self.pt, self.pr, self.pb, self.pl = pad
        self.items, self.over = [], []
        self.axes, self.xlabel, self.ylabel, self.origin, self.grid = axes, xlabel, ylabel, origin, grid

    # maths → SVG coordinates
    def X(self, x):
        return self.pl + (x - self.x0) / (self.x1 - self.x0) * (self.w - self.pl - self.pr)

    def Y(self, y):
        return self.pt + (self.y1 - y) / (self.y1 - self.y0) * (self.h - self.pt - self.pb)

    def _path(self, pts, cls):
        segs, cur = [], []
        for p in pts:
            if p is None:
                if len(cur) > 1:
                    segs.append(cur)
                cur = []
            else:
                cur.append(p)
        if len(cur) > 1:
            segs.append(cur)
        if not segs:
            return
        d = " ".join("M" + " L".join(f"{_num(x)},{_num(y)}" for x, y in s) for s in segs)
        dash = ' stroke-dasharray="7 6"' if cls in ("dash",) else ' stroke-dasharray="4 5"' if cls == "guide" else ""
        width = 1.2 if cls == "guide" else 2.6 if cls in ("main", "alt", "dash") else 2
        self.items.append(f'<path class="g-{cls}" d="{d}" fill="none" stroke="{COLOURS.get(cls, COLOURS["main"])}" '
                          f'stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"{dash} vector-effect="non-scaling-stroke"/>')

    def curve(self, f, style="main", x0=None, x1=None, n=700):
        """Plot y = f(x). Breaks the line at gaps, at asymptotes and where it leaves the box."""
        a = self.x0 if x0 is None else x0
        b = self.x1 if x1 is None else x1
        span = self.y1 - self.y0
        lo, hi = self.y0 - 0.6 * span, self.y1 + 0.6 * span
        pts, prev = [], None
        for k in range(n + 1):
            x = a + (b - a) * k / n
            try:
                y = f(x)
                if isinstance(y, complex) or y != y or abs(y) == float("inf"):
                    raise ValueError
            except (ValueError, ZeroDivisionError, OverflowError):
                pts.append(None); prev = None; continue
            if not (lo <= y <= hi):
                pts.append(None); prev = None; continue
            if prev is not None and abs(y - prev) > 0.9 * span:   # an asymptote between samples
                pts.append(None)
            pts.append((self.X(x), self.Y(y))); prev = y
        self._path(pts, style)
        return self

    def param(self, fx, fy, t0, t1, style="main", n=700):
        pts = []
        for k in range(n + 1):
            t = t0 + (t1 - t0) * k / n
            try:
                pts.append((self.X(fx(t)), self.Y(fy(t))))
            except (ValueError, ZeroDivisionError):
                pts.append(None)
        self._path(pts, style)
        return self

    def line(self, m=None, c=None, x=None, style="tan"):
        """y = m x + c across the box, or the vertical line x = x."""
        if x is not None:
            return self.seg((x, self.y0), (x, self.y1), style)
        return self.curve(lambda t: m * t + c, style=style, n=2)

    def seg(self, p, q, style="tan"):
        self._path([(self.X(p[0]), self.Y(p[1])), (self.X(q[0]), self.Y(q[1]))], style)
        return self

    def hline(self, y, style="guide"):
        return self.seg((self.x0, y), (self.x1, y), style)

    def vline(self, x, style="guide"):
        return self.seg((x, self.y0), (x, self.y1), style)

    def shade(self, f, a, b, g=lambda x: 0, n=200):
        """Shade between y = f(x) and y = g(x) for a ≤ x ≤ b."""
        top = [(self.X(a + (b - a) * k / n), self.Y(f(a + (b - a) * k / n))) for k in range(n + 1)]
        bot = [(self.X(a + (b - a) * k / n), self.Y(g(a + (b - a) * k / n))) for k in range(n, -1, -1)]
        d = "M" + " L".join(f"{_num(x)},{_num(y)}" for x, y in top + bot) + " Z"
        self.items.insert(0, f'<path class="g-fill" d="{d}" fill="{COLOURS["fill"]}" fill-opacity=".18" stroke="none"/>')
        return self

    def point(self, x, y, label=None, pos="ne", hollow=False):
        cx, cy = self.X(x), self.Y(y)
        cls = "g-hpt" if hollow else "g-pt"
        fill = "none" if hollow else COLOURS["pt"]
        self.over.append(f'<circle class="{cls}" cx="{_num(cx)}" cy="{_num(cy)}" r="4.2" fill="{fill}" stroke="{COLOURS["pt"]}" stroke-width="1.6"/>')
        if label:
            self.text(x, y, label, pos=pos)
        return self

    def text(self, x, y, s, pos="ne", size=15):
        """A label at maths point (x, y), placed to the n/ne/e/se/s/sw/w/nw of it."""
        dx = {"n": 0, "s": 0, "e": 9, "w": -9, "ne": 7, "nw": -7, "se": 7, "sw": -7, "c": 0}[pos]
        dy = {"n": -9, "s": 18, "e": 5, "w": 5, "ne": -7, "nw": -7, "se": 17, "sw": 17, "c": 5}[pos]
        anchor = "start" if "e" in pos and pos != "c" else "end" if "w" in pos else "middle"
        self.over.append(f'<text class="g-txt" x="{_num(self.X(x) + dx)}" y="{_num(self.Y(y) + dy)}" text-anchor="{anchor}" '
                         f'font-size="{size}" fill="{COLOURS["txt"]}">{label_markup(s)}</text>')
        return self

    def xticks(self, xs, labels=None, side="below"):
        """Small ticks on the x-axis with labels (default: the numbers). side="above" puts the labels above the axis
        (use it where the curve passes just below the axis at a tick); a list gives a side per tick."""
        yax = min(max(0, self.y0), self.y1)
        for i, x in enumerate(xs):
            lab = labels[i] if labels else _num(x).replace("-", "−")
            X, Y = self.X(x), self.Y(yax)
            self.over.append(f'<path class="g-ax" d="M{_num(X)},{_num(Y - 4)} L{_num(X)},{_num(Y + 4)}" stroke="{COLOURS["ax"]}" stroke-width="1.4" vector-effect="non-scaling-stroke"/>')
            sd = side[i] if isinstance(side, (list, tuple)) else side
            below = Y + 18 if (sd == "below" and Y + 18 < self.h - 2) else Y - 8
            self.over.append(f'<text class="g-txt g-tick" x="{_num(X)}" y="{_num(below)}" text-anchor="middle" font-size="13" fill="{COLOURS["txt"]}">{label_markup(lab)}</text>')
        return self

    def yticks(self, ys, labels=None, side="left"):
        """Ticks on the y-axis; side="right" puts the labels to the right of the axis (a list gives a side per tick)."""
        xax = min(max(0, self.x0), self.x1)
        for i, y in enumerate(ys):
            lab = labels[i] if labels else _num(y).replace("-", "−")
            X, Y = self.X(xax), self.Y(y)
            self.over.append(f'<path class="g-ax" d="M{_num(X - 4)},{_num(Y)} L{_num(X + 4)},{_num(Y)}" stroke="{COLOURS["ax"]}" stroke-width="1.4" vector-effect="non-scaling-stroke"/>')
            sd = side[i] if isinstance(side, (list, tuple)) else side
            right = sd == "right"
            self.over.append(f'<text class="g-txt g-tick" x="{_num(X + 8 if right else X - 8)}" y="{_num(Y + 4.5 if right else Y - 4)}" text-anchor="{"start" if right else "end"}" font-size="13" fill="{COLOURS["txt"]}">{label_markup(lab)}</text>')
        return self

    def _axes(self):
        out = []
        if self.grid:
            for gx in range(math.ceil(self.x0), math.floor(self.x1) + 1):
                out.append(f'<path class="g-grid" d="M{_num(self.X(gx))},{_num(self.pt)} L{_num(self.X(gx))},{_num(self.h - self.pb)}" stroke="{COLOURS["guide"]}" stroke-opacity=".35" stroke-width="1" vector-effect="non-scaling-stroke"/>')
            for gy in range(math.ceil(self.y0), math.floor(self.y1) + 1):
                out.append(f'<path class="g-grid" d="M{_num(self.pl)},{_num(self.Y(gy))} L{_num(self.w - self.pr)},{_num(self.Y(gy))}" stroke="{COLOURS["guide"]}" stroke-opacity=".35" stroke-width="1" vector-effect="non-scaling-stroke"/>')
        if not self.axes:
            return out
        a = COLOURS["ax"]
        if self.y0 <= 0 <= self.y1:
            Y = self.Y(0)
            out.append(f'<path class="g-ax" d="M{_num(self.pl - 6)},{_num(Y)} L{_num(self.w - self.pr + 6)},{_num(Y)}" stroke="{a}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>')
            out.append(f'<path class="g-ax g-arrow" d="M{_num(self.w - self.pr + 6)},{_num(Y)} l-7,-3.5 l0,7 z" fill="{a}"/>')
            if self.xlabel:
                out.append(f'<text class="g-txt" x="{_num(self.w - self.pr + 2)}" y="{_num(Y - 9)}" text-anchor="end" font-size="15" fill="{COLOURS["txt"]}">{label_markup(self.xlabel)}</text>')
        if self.x0 <= 0 <= self.x1:
            X = self.X(0)
            out.append(f'<path class="g-ax" d="M{_num(X)},{_num(self.h - self.pb + 6)} L{_num(X)},{_num(self.pt - 6)}" stroke="{a}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>')
            out.append(f'<path class="g-ax g-arrow" d="M{_num(X)},{_num(self.pt - 6)} l-3.5,7 l7,0 z" fill="{a}"/>')
            if self.ylabel:
                out.append(f'<text class="g-txt" x="{_num(X + 9)}" y="{_num(self.pt + 6)}" font-size="15" fill="{COLOURS["txt"]}">{label_markup(self.ylabel)}</text>')
        if self.origin and self.x0 <= 0 <= self.x1 and self.y0 <= 0 <= self.y1:
            out.append(f'<text class="g-txt" x="{_num(self.X(0) - 6)}" y="{_num(self.Y(0) + 16)}" text-anchor="end" font-size="14" fill="{COLOURS["txt"]}">O</text>')
        return out

    def svg(self, title=None):
        """The finished SVG. `title` is a text description for screen readers."""
        t = f"<title>{_esc(title)}</title>" if title else ""
        import hashlib
        inner = "".join(self.items)
        cid = "clip" + hashlib.md5((inner + str(self.over)).encode()).hexdigest()[:10]   # ids must be unique on a page
        clip = (f'<clipPath id="{cid}"><rect x="{_num(self.pl - 2)}" y="{_num(self.pt - 2)}" '
                f'width="{_num(self.w - self.pl - self.pr + 4)}" height="{_num(self.h - self.pt - self.pb + 4)}"/></clipPath>')
        body = "".join(self._axes()) + f'<defs>{clip}</defs><g clip-path="url(#{cid})">{inner}</g>' + "".join(self.over)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" role="img" '
                f'font-family="Inter, system-ui, sans-serif">{t}{body}</svg>')
