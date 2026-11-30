from bank import *
SECTION = "12.10"
SRC = "style of Pure Year 1 Ex 12J"
SQ = math.sqrt


def axis_ticks(p, g, xs, labels=None):
    """x-axis ticks whose labels sit on the side away from the curve y = g(x), so the curve never crosses them."""
    for i, x in enumerate(xs):
        lab = labels[i] if labels else f"{x:g}".replace("-", "−")
        p.xticks([x], [""])
        try:
            m = d(g, x)
            near = g(x)
        except (ValueError, ZeroDivisionError):
            m, near = 0, 1
        if abs(near) > 0.05 * (p.y1 - p.y0):        # the curve is not at the axis here
            pos = "s" if near > 0 else "n"
        elif abs(m) > 0.05:
            pos = "se" if m > 0 else "sw"
        else:                                        # touching the axis: go to the empty side
            pos = "s" if g(x + 0.3) > 0 else "n"
        p.text(x, 0, lab, pos=pos, size=13)
    return p


def plot(xlim, ylim, g, ticks=(), labels=None, pts=(), guide=None, w=400, h=240, style="main"):
    """One graph: y = g(x) on fixed axes, with x-axis ticks at the features that matter, optional marked points
    and an optional dashed horizontal asymptote (y, label)."""
    p = Plot(xlim=xlim, ylim=ylim, w=w, h=h)
    if guide is not None:
        y, lab, pos = guide
        p.hline(y).text(xlim[0] + 0.03 * (xlim[1] - xlim[0]), y, lab, pos=pos)
    p.curve(g, style=style)
    if ticks:
        axis_ticks(p, g, list(ticks), labels)
    for pt in pts:
        p.point(*pt)
    return p


def options(xlim, ylim, specs):
    """specs: list of (function, alt, ticks, tick labels, points, guide)."""
    return [Fig(plot(xlim, ylim, g, t, lab, pts, gd), alt) for g, alt, t, lab, pts, gd in specs]


def roots(g, a=-10.0013, b=10.0017, n=4000):     # an offset grid, so no sample lands exactly on a root
    """Places where g changes sign on [a, b] (bisection), rounded."""
    out, xs = [], [a + (b - a) * k / n for k in range(n + 1)]
    for x0, x1 in zip(xs, xs[1:]):
        g0, g1 = g(x0), g(x1)
        if g0 == 0:
            out.append(x0)
        elif g0 * g1 < 0:
            lo, hi = x0, x1
            for _ in range(60):
                mid = (lo + hi) / 2
                lo, hi = (mid, hi) if g(lo) * g(mid) > 0 else (lo, mid)
            out.append((lo + hi) / 2)
    return {round(r, 6) for r in out}


def turning(f):
    """(maxima, minima) of f, from where f' changes sign."""
    fp = lambda x: d(f, x)
    mx, mn = set(), set()
    for r in roots(fp):
        (mx if fp(r - 0.01) > 0 > fp(r + 0.01) else mn).add(r)
    return mx, mn


# 1. f is a straight line with gradient 3: f' is the horizontal line y = 3
f1 = lambda x: 3 * x - 2
fig1 = Plot(xlim=(-2, 3), ylim=(-4, 5), w=360, h=240)
fig1.curve(f1).point(0, -2, "(0, −2)", pos="e").point(1, 1, "(1, 1)", pos="e")
c1 = [lambda x: 3 + 0 * x, lambda x: -2 + 0 * x, lambda x: 0 * x, lambda x: 3 * x]
o1 = []
for g, alt, lab in zip(c1, ["A horizontal line at y = 3", "A horizontal line at y = −2", "A horizontal line along the x-axis, y = 0",
                            "A straight line through O with gradient 3"], ["y = 3", "y = −2", "y = 0", None]):
    p = plot((-2, 3), (-4, 5), g)
    if lab:
        p.text(1.6, g(1.6), lab, pos="n")
    o1.append(Fig(p, alt))
q("The graph shows the straight line y = f(x). Which graph shows y = f'(x)?", o1,
  checks=fn_checks(lambda x: d(f1, x), c1, xs=XS_ALL),
  explain="The line has gradient (1 − (−2)) ÷ 1 = 3 everywhere, so f'(x) = 3: a horizontal line",
  difficulty=1, style="pick the gradient graph",
  fig=Fig(fig1, "A straight line through (0, −2) and (1, 1)"),
  mis=[None, "used the y-intercept, not the gradient", "thought a line has gradient 0 because it has no turning points", "drew a line with the same gradient again"],
  source=SRC)

# 2. n-shaped quadratic, max at (1, 4): f' = 2 - 2x
f2 = lambda x: 3 + 2 * x - x * x
X2, Y2 = (-1.8, 3.8), (-5, 5)
fig2 = plot(X2, (-1.5, 5), f2, ticks=[-1, 3], pts=[(1, 4, "(1, 4)", "ne")], w=360)
c2 = [lambda x: 2 - 2 * x, lambda x: 2 * x - 2, lambda x: 3 - x, f2]
o2 = options(X2, Y2, [
    (c2[0], "A straight line with negative gradient crossing the x-axis at 1", [1], None, [], None),
    (c2[1], "A straight line with positive gradient crossing the x-axis at 1", [1], None, [], None),
    (c2[2], "A straight line with negative gradient crossing the x-axis at 3", [3], None, [], None),
    (c2[3], "An n-shaped parabola crossing the x-axis at −1 and 3", [-1, 3], None, [], None)])
q("The graph shows y = f(x), with a maximum at (1, 4). Which graph shows y = f'(x)?", o2,
  checks=fn_checks(lambda x: d(f2, x), c2, xs=XS_ALL),
  explain="f'(1) = 0 at the maximum; f is increasing before x = 1 (f' > 0) and decreasing after (f' < 0)",
  difficulty=1, style="pick the gradient graph",
  fig=Fig(fig2, "An n-shaped parabola crossing the x-axis at −1 and 3 with a maximum at (1, 4)"),
  mis=[None, "signs of the gradient reversed", "put the zero of f' where f crosses the x-axis", "drew the curve itself again"],
  source=SRC)

# 3. cubic y = x(x - 3)^2: max (1, 4), min (3, 0); f' = 3(x - 1)(x - 3)
f3 = lambda x: x * (x - 3) ** 2
X3 = (-1, 5)
fig3 = plot(X3, (-2, 6), f3, pts=[(1, 4, "(1, 4)", "ne"), (3, 0, "(3, 0)", "se")], w=360)
c3 = [lambda x: 3 * (x - 1) * (x - 3), lambda x: -3 * (x - 1) * (x - 3), lambda x: 3 * x * (x - 3), f3]
o3 = options(X3, (-5, 8), [
    (c3[0], "A U-shaped parabola crossing the x-axis at 1 and 3", [1, 3], None, [], None),
    (c3[1], "An n-shaped parabola crossing the x-axis at 1 and 3", [1, 3], None, [], None),
    (c3[2], "A U-shaped parabola crossing the x-axis at 0 and 3", [3], None, [], None),
    (c3[3], "A cubic through O touching the x-axis at 3", [3], None, [], None)])
q("The graph shows y = f(x), with stationary points at (1, 4) and (3, 0). Which graph shows y = f'(x)?", o3,
  checks=fn_checks(lambda x: d(f3, x), c3, xs=XS_ALL),
  explain="f' = 0 at x = 1 and x = 3; f is increasing (f' > 0) for x < 1 and x > 3, decreasing between",
  difficulty=2, style="pick the gradient graph",
  fig=Fig(fig3, "A cubic through O with a maximum at (1, 4) and a minimum at (3, 0) on the x-axis"),
  mis=[None, "signs of the gradient reversed", "put the zeros of f' where f meets the x-axis", "drew the curve itself again"],
  source="style of Pure Year 1 Section 12.10 Example 19")

# 4. negative cubic y = 3x - x^3: min (-1, -2), max (1, 2); f' = 3 - 3x^2
f4 = lambda x: 3 * x - x ** 3
X4 = (-2.5, 2.5)
s3 = SQ(3)
fig4 = plot(X4, (-3, 3), f4, pts=[(-1, -2, "(−1, −2)", "s"), (1, 2, "(1, 2)", "n")], w=360)
c4 = [lambda x: 3 - 3 * x * x, lambda x: 3 * x * x - 3, lambda x: 3 - x * x, lambda x: -6 * x]
o4 = options(X4, (-5, 5), [
    (c4[0], "An n-shaped parabola crossing the x-axis at −1 and 1", [-1, 1], None, [], None),
    (c4[1], "A U-shaped parabola crossing the x-axis at −1 and 1", [-1, 1], None, [], None),
    (c4[2], "An n-shaped parabola crossing the x-axis at −√3 and √3", [-s3, s3], ["−√3", "√3"], [], None),
    (c4[3], "A straight line through O with negative gradient", [], None, [], None)])
q("The graph shows y = f(x), with stationary points at (−1, −2) and (1, 2). Which graph shows y = f'(x)?", o4,
  checks=fn_checks(lambda x: d(f4, x), c4, xs=XS_ALL),
  explain="f' = 0 at x = ±1; f is increasing between them (f' > 0) and decreasing outside (f' < 0)",
  difficulty=2, style="pick the gradient graph",
  fig=Fig(fig4, "A cubic falling from top left, with a minimum at (−1, −2), through O, a maximum at (1, 2), then falling"),
  mis=[None, "signs of the gradient reversed", "put the zeros of f' where f crosses the x-axis", "drew f'' (differentiated twice)"],
  source=SRC)

# 5. stationary point of inflection: f = (x - 1)^3 + 1, f' = 3(x - 1)^2 touches the axis at x = 1
f5 = lambda x: (x - 1) ** 3 + 1
X5 = (-1, 3)
fig5 = plot(X5, (-2, 4), f5, pts=[(1, 1, "(1, 1)", "se")], w=360)
c5 = [lambda x: 3 * (x - 1) ** 2, lambda x: -3 * (x - 1) ** 2, lambda x: 3 * x * x - 6 * x, lambda x: 6 * (x - 1)]
o5 = options(X5, (-4, 6), [
    (c5[0], "A U-shaped parabola touching the x-axis at 1", [1], None, [], None),
    (c5[1], "An n-shaped parabola touching the x-axis at 1", [1], None, [], None),
    (c5[2], "A U-shaped parabola crossing the x-axis at 0 and 2", [2], None, [], None),
    (c5[3], "A straight line with positive gradient crossing the x-axis at 1", [1], None, [], None)])
q("The graph shows y = f(x), with a stationary point of inflection at (1, 1). Which graph shows y = f'(x)?", o5,
  checks=fn_checks(lambda x: d(f5, x), c5, xs=XS_ALL),
  explain="f'(1) = 0, but f is increasing on both sides, so f' touches the x-axis at x = 1 and is never negative",
  difficulty=3, style="pick the gradient graph",
  fig=Fig(fig5, "An increasing cubic through O that levels off at (1, 1) and then rises again"),
  mis=[None, "signs of the gradient reversed", "put a zero of f' where f crosses the x-axis", "thought f' changes sign at an inflection (this is f'')"],
  source="style of Pure Year 1 Section 12.10 (point of inflection: touches the x-axis)")

# 6. reciprocal y = 1 + 1/x: f' = -1/x^2 (asymptotes x = 0 and y = 0)
f6 = lambda x: 1 + 1 / x
X6 = (-4, 4)
fig6 = plot(X6, (-3, 5), f6, guide=(1, "y = 1", "ne"), w=360)
c6 = [lambda x: -1 / x ** 2, lambda x: 1 / x ** 2, lambda x: 1 - 1 / x ** 2, lambda x: -1 / x]
o6 = options(X6, (-4, 4), [
    (c6[0], "Two branches, both below the x-axis, with asymptotes x = 0 and y = 0", [], None, [], None),
    (c6[1], "Two branches, both above the x-axis, with asymptotes x = 0 and y = 0", [], None, [], None),
    (c6[2], "Two branches approaching y = 1, crossing the x-axis at −1 and 1, asymptote x = 0", [-1, 1], None, [], (1, "y = 1", "ne")),
    (c6[3], "Two branches: above the x-axis for x < 0, below for x > 0", [], None, [], None)])
q("The graph shows y = f(x), with asymptotes x = 0 and y = 1. Which graph shows y = f'(x)?", o6,
  checks=fn_checks(lambda x: d(f6, x), c6, xs=XS_ALL),
  explain="f is decreasing on both sides, so f' < 0 everywhere; x = 0 stays an asymptote and y = 1 becomes y = 0",
  difficulty=2, style="pick the gradient graph: asymptotes",
  fig=Fig(fig6, "A reciprocal curve with asymptotes x = 0 and y = 1, decreasing on both branches"),
  mis=[None, "signs of the gradient reversed", "kept the horizontal asymptote y = 1", "thought f' changes sign across the asymptote"],
  source="style of Pure Year 1 Ex 12J Q1")

# 7. reverse: f' = 2x - 4 shown, pick f (min at x = 2)
fp7 = lambda x: 2 * x - 4
X7 = (-2.5, 4.5)
fig7 = plot(X7, (-5, 5), fp7, ticks=[2], w=360)
fig7.text(3.4, fp7(3.4), "y = f'(x)", pos="w")
c7 = [lambda x: (x - 2) ** 2 - 1, lambda x: 1 - (x - 2) ** 2, lambda x: x * x - 4, lambda x: (x - 2) ** 3 / 2]
o7 = options(X7, (-4, 4), [
    (c7[0], "A U-shaped parabola with its minimum at x = 2", [2], None, [(2, -1)], None),
    (c7[1], "An n-shaped parabola with its maximum at x = 2", [2], None, [(2, 1)], None),
    (c7[2], "A U-shaped parabola crossing the x-axis at −2 and 2, minimum at x = 0", [-2, 2], None, [], None),
    (c7[3], "A cubic with a stationary point of inflection at (2, 0)", [2], None, [], None)])
q("The graph shows the gradient function y = f'(x). Which graph could be y = f(x)?", o7,
  checks=fn_checks(fp7, [lambda x, g=g: d(g, x) for g in c7], xs=XS_ALL),
  explain="f' < 0 for x < 2 and f' > 0 for x > 2, so f decreases then increases: a minimum at x = 2",
  difficulty=2, style="pick f from f'",
  fig=Fig(fig7, "A straight line with positive gradient crossing the x-axis at 2, labelled y = f'(x)"),
  mis=[None, "signs of the gradient reversed", "made f cross the x-axis where f' = 0", "f' would have to touch the axis, not cross it"],
  source=SRC)

# 8. reverse: f' = -(x + 1)(x - 2) shown, pick the cubic f (min at -1, max at 2)
fp8 = lambda x: -(x + 1) * (x - 2)
X8 = (-2.5, 3.5)
fig8 = plot(X8, (-4, 4), fp8, ticks=[-1, 2], w=360)
fig8.text(1.7, fp8(1.7), "y = f'(x)", pos="ne")
t8 = lambda x: -x ** 3 / 3 + x * x / 2 + 2 * x
c8 = [t8, lambda x: -t8(x), lambda x: -x * (x + 1) * (x - 2), fp8]
o8 = options(X8, (-4, 5), [
    (c8[0], "A cubic with a minimum at x = −1 and a maximum at x = 2", [-1, 2], None, [(-1, t8(-1)), (2, t8(2))], None),
    (c8[1], "A cubic with a maximum at x = −1 and a minimum at x = 2", [-1, 2], None, [(-1, -t8(-1)), (2, -t8(2))], None),
    (c8[2], "A cubic crossing the x-axis at −1, 0 and 2", [-1, 2], None, [], None),
    (c8[3], "An n-shaped parabola crossing the x-axis at −1 and 2", [-1, 2], None, [], None)])
q("The graph shows the gradient function y = f'(x). Which graph could be y = f(x)?", o8,
  checks=fn_checks(fp8, [lambda x, g=g: d(g, x) for g in c8], xs=XS_ALL),
  explain="f' goes − to + at x = −1 (a minimum of f) and + to − at x = 2 (a maximum of f)",
  difficulty=3, style="pick f from f'",
  fig=Fig(fig8, "An n-shaped parabola crossing the x-axis at −1 and 2, labelled y = f'(x)"),
  mis=[None, "signs of the gradient reversed", "made f cross the x-axis where f' = 0", "chose the gradient graph itself"],
  source=SRC)

# 9. reciprocal-type with turning point: f = 2 + 2/x^2 - 4/x = 2(1 - 1/x)^2, min (1, 0), asymptotes x = 0, y = 2
f9 = lambda x: 2 + 2 / x ** 2 - 4 / x
X9 = (-3, 4)
fig9 = plot(X9, (-1, 7), f9, guide=(2, "y = 2", "ne"), pts=[(1, 0, "(1, 0)", "se")], w=360)
t9 = lambda x: 4 * (x - 1) / x ** 3
c9 = [t9, lambda x: -t9(x), lambda x: 2 + t9(x), lambda x: 4 * (x - 1) / x ** 2]
o9 = options(X9, (-3, 4), [
    (c9[0], "Above the x-axis for x < 0, below for 0 < x < 1, above for x > 1; asymptotes x = 0 and y = 0", [1], None, [], None),
    (c9[1], "Below the x-axis for x < 0, above for 0 < x < 1, below for x > 1; asymptotes x = 0 and y = 0", [1], None, [], None),
    (c9[2], "The correct shape moved up so it approaches y = 2", [], None, [], (2, "y = 2", "ne")),
    (c9[3], "Below the x-axis for x < 0 and for 0 < x < 1, above for x > 1", [1], None, [], None)])
q("The graph shows y = f(x), with asymptotes x = 0 and y = 2 and a minimum at (1, 0). Which graph shows y = f'(x)?", o9,
  checks=fn_checks(lambda x: d(f9, x), c9, xs=XS_ALL),
  explain="f rises for x < 0, falls for 0 < x < 1, rises for x > 1; x = 0 stays an asymptote and y = 2 becomes y = 0",
  difficulty=3, style="pick the gradient graph: asymptotes",
  fig=Fig(fig9, "A curve with asymptotes x = 0 and y = 2: the left branch rises towards x = 0; the right branch falls to a minimum at (1, 0) and rises towards y = 2"),
  mis=[None, "signs of the gradient reversed", "kept the horizontal asymptote y = 2", "thought f is decreasing for x < 0"],
  source="style of Pure Year 1 Section 12.10 Example 20")

# 10. quartic W: f = x^4/4 - 2x^2, f' = x^3 - 4x
f10 = lambda x: x ** 4 / 4 - 2 * x * x
X10 = (-3.5, 3.5)
r8 = 2 * SQ(2)
fig10 = plot(X10, (-5, 4), f10, ticks=[-2, 2], pts=[(-2, -4), (2, -4), (0, 0)], w=360)
c10 = [lambda x: x ** 3 - 4 * x, lambda x: 4 * x - x ** 3, lambda x: x ** 3 - 8 * x, lambda x: x * x - 4]
o10 = options(X10, (-8, 8), [
    (c10[0], "A cubic rising from bottom left, crossing the x-axis at −2, 0 and 2", [-2, 2], None, [], None),
    (c10[1], "A cubic falling from top left, crossing the x-axis at −2, 0 and 2", [-2, 2], None, [], None),
    (c10[2], "A cubic rising from bottom left, crossing the x-axis at −2√2, 0 and 2√2", [-r8, r8], ["−2√2", "2√2"], [], None),
    (c10[3], "A U-shaped parabola crossing the x-axis at −2 and 2", [-2, 2], None, [], None)])
q("The graph shows y = f(x), with minimum points at x = −2 and x = 2 and a maximum at (0, 0). Which graph shows y = f'(x)?", o10,
  checks=fn_checks(lambda x: d(f10, x), c10, xs=XS_ALL),
  explain="Three stationary points, so f' = 0 at x = −2, 0, 2; f falls, rises, falls, rises, so f' goes −, +, −, +",
  difficulty=3, style="pick the gradient graph",
  fig=Fig(fig10, "A W-shaped curve with minimum points at x = −2 and x = 2 and a maximum at O"),
  mis=[None, "signs of the gradient reversed", "put the zeros of f' where f crosses the x-axis", "missed the zero of f' at the maximum (degree too low)"],
  source=SRC)

# 11. read the f' graph: where does f have a maximum?
fp11 = lambda x: x * x + x - 2
f11 = lambda x: x ** 3 / 3 + x * x / 2 - 2 * x
fig11 = plot((-3.5, 2.5), (-3, 4), fp11, ticks=[-2, 1], w=360)
fig11.text(1.9, fp11(1.9), "y = f'(x)", pos="w")
mx11, mn11 = turning(f11)
assert all(abs(d(f11, x) - fp11(x)) < 1e-6 for x in XS_ALL)
q("The graph shows the gradient function y = f'(x). At which value of x does y = f(x) have a maximum point?",
  ["x = −2", "x = 1", "x = −0.5", "x = −2 and x = 1"],
  checks=val_checks(mx11, [{-2}, {1}, {-0.5}, {-2, 1}]),
  explain="At x = −2, f' changes from + to −, so f stops increasing and starts decreasing: a maximum",
  difficulty=2, style="read the f' graph",
  fig=Fig(fig11, "A U-shaped parabola crossing the x-axis at −2 and 1, labelled y = f'(x)"),
  mis=[None, "that is the minimum: f' goes − to + there", "took the turning point of the f' graph", "thought every zero of f' is a maximum"],
  source=SRC)

# 12. text: zeros of f' from the turning points
f12 = lambda x: x ** 3 - 3 * x * x - 9 * x
q("The curve y = f(x) has turning points at (−1, 5) and (3, −27). Where does the graph of y = f'(x) cross the x-axis?",
  ["x = −1 and x = 3", "x = 5 and x = −27", "x = 1 only", "x = −1, x = 1 and x = 3"],
  checks=val_checks(roots(lambda x: d(f12, x)), [{-1, 3}, {5, -27}, {1}, {-1, 1, 3}]),
  explain="f'(x) = 0 at turning points, so the gradient graph crosses the x-axis at their x-coordinates",
  difficulty=1, style="zeros of f'",
  mis=[None, "used the y-coordinates", "took the point halfway between (the inflection)", "added a zero at the inflection"],
  source="style of Pure Year 1 Section 12.10 Example 19")

# 13. text: sign of f' from increasing / decreasing
f13 = lambda x: 5 - (x - 2) ** 2
L13, R13 = [-1.5, 0, 1, 1.8], [2.2, 3, 4, 6]
q("y = f(x) is increasing for x < 2 and decreasing for x > 2. Which is true of the graph of y = f'(x)?",
  ["It is above the x-axis for x < 2", "It is below the x-axis for x < 2", "It is above the x-axis for x > 2", "It is on the x-axis for x > 2"],
  checks=[lambda: all(d(f13, x) > 0 for x in L13), lambda: all(d(f13, x) < 0 for x in L13),
          lambda: all(d(f13, x) > 0 for x in R13), lambda: all(abs(d(f13, x)) < 1e-6 for x in R13)],
  explain="Increasing means positive gradient, so f'(x) > 0 for x < 2: the graph of f' is above the x-axis there",
  difficulty=1, style="sign of f'",
  mis=[None, "mixed up increasing with negative gradient", "mixed up which side is increasing", "thought decreasing means zero gradient"],
  source="style of Pure Year 1 Section 12.10")

# 14. text: differentiate and find where f' crosses the axis
f14 = lambda x: x ** 3 - 12 * x
q("f(x) = x^3 − 12x. Where does the graph of y = f'(x) cross the x-axis?",
  ["x = −2 and x = 2", "x = 0, x = −2√3 and x = 2√3", "x = 2 only", "x = 0 only"],
  checks=val_checks(roots(lambda x: d(f14, x)), [{-2, 2}, {0, -2 * SQ(3), 2 * SQ(3)}, {2}, {0}]),
  explain="f'(x) = 3x^2 − 12 = 0 gives x^2 = 4, so x = ±2",
  difficulty=1, style="zeros of f'",
  mis=[None, "gave where y = f(x) crosses the x-axis", "forgot the negative square root", "solved f''(x) = 6x = 0 instead"],
  source="style of Pure Year 1 Ex 12J Q2")

# 15. text: stationary point of inflection, f' touches the axis
f15 = lambda x: (x - 2) ** 3 + 1
q("y = f(x) has a stationary point of inflection at (2, 1). What does the graph of y = f'(x) do at x = 2?",
  ["It touches the x-axis", "It crosses the x-axis", "It has a vertical asymptote", "It passes through (2, 1)"],
  checks=[lambda: abs(d(f15, 2)) < 1e-6 and d(f15, 1.9) * d(f15, 2.1) > 0,
          lambda: abs(d(f15, 2)) < 1e-6 and d(f15, 1.9) * d(f15, 2.1) < 0,
          lambda: abs(d(f15, 2.0001)) > 1e4,
          lambda: close(d(f15, 2), 1)],
  explain="f'(2) = 0, and the gradient has the same sign on both sides, so f' touches the x-axis without crossing",
  difficulty=2, style="stationary inflection",
  mis=[None, "treated it like a turning point: f' would change sign", "confused a stationary point with an asymptote", "copied the point on y = f(x) onto y = f'(x)"],
  source="style of Pure Year 1 Section 12.10 (table of features)")

# 16. text: asymptotes carry over (vertical stays, horizontal becomes y = 0)
f16 = lambda x: 3 + 1 / (x - 2)


def asymptotes(g, cands=(0, 2, 3)):
    """Vertical asymptotes of g among the candidates, and its limit for large x (rounded)."""
    vert = {a for a in cands if abs(g(a + 1e-4)) > 1e3}
    return vert, round(g(1e5), 4)


q("y = f(x) has asymptotes x = 2 and y = 3. What are the asymptotes of y = f'(x)?",
  ["x = 2 and y = 0", "x = 2 and y = 3", "x = 0 and y = 3", "y = 0 only"],
  checks=[lambda o=o: asymptotes(lambda x: d(f16, x, 1e-7)) == o for o in [({2}, 0), ({2}, 3), ({0}, 3), (set(), 0)]],
  explain="A vertical asymptote of f stays for f'; f levels off at y = 3, so its gradient tends to 0: asymptote y = 0",
  difficulty=2, style="asymptotes",
  mis=[None, "kept the horizontal asymptote y = 3", "swapped which asymptote goes to zero", "dropped the vertical asymptote"],
  source="style of Pure Year 1 Section 12.10 Example 20")

# 17. text, reverse: from the sign of f' to the turning points of f
f17 = lambda x: x ** 3 / 3 - x * x - 3 * x
mx17, mn17 = turning(f17)
q("f'(x) > 0 for x < −1 and for x > 3, and f'(x) < 0 for −1 < x < 3. Which describes y = f(x)?",
  ["Maximum at x = −1, minimum at x = 3", "Minimum at x = −1, maximum at x = 3", "Maxima at both x = −1 and x = 3", "Minima at both x = −1 and x = 3"],
  checks=[lambda o=o: (mx17, mn17) == o for o in [({-1}, {3}), ({3}, {-1}), ({-1, 3}, set()), (set(), {-1, 3})]],
  explain="At x = −1, f goes from increasing to decreasing (a maximum); at x = 3 from decreasing to increasing (a minimum)",
  difficulty=2, style="sign of f'",
  mis=[None, "mixed up which change of sign gives a maximum", "thought every stationary point is a maximum", "thought every stationary point is a minimum"],
  source="style of Pure Year 1 Section 12.10 Example 19")


# 18. text: degree of the gradient function
def degree(g, x0=0.3):
    """Degree of a polynomial g, from its finite differences with step 1."""
    vals = [g(x0 + k) for k in range(7)]
    deg = 0
    for k in range(1, 6):
        vals = [b - a for a, b in zip(vals, vals[1:])]
        if any(abs(v) > 1e-4 for v in vals):
            deg = k
    return deg


f18 = lambda x: 2 * x ** 3 - 5 * x * x + x - 4
q("y = f(x) is a cubic curve. What shape is the graph of y = f'(x)?",
  ["A parabola (quadratic)", "A cubic curve", "A straight line", "A horizontal line"],
  checks=val_checks(degree(lambda x: d(f18, x)), [2, 3, 1, 0]),
  explain="Differentiating lowers the power by 1: the x^3 term gives an x^2 term, so f' is a quadratic",
  difficulty=1, style="shape of f'",
  mis=[None, "thought f' has the same degree as f", "lowered the degree by 2 (that is f'')", "thought f' of a polynomial is constant"],
  source="style of Pure Year 1 Ex 12J")
