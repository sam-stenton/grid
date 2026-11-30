from bank import *
SECTION = "9.9"
SRC = "style of Pure Year 2 Ex 9I"
INF = math.inf


def same_region(pred, intervals, lo=-4, hi=6, n=600, eps=0.02):
    """True if pred(x) holds exactly on the union of the open intervals, on a grid over [lo, hi]
    (skipping points close to an interval endpoint)."""
    ends = [e for iv in intervals for e in iv if abs(e) != INF]
    for k in range(n + 1):
        x = lo + (hi - lo) * k / n
        if any(abs(x - e) < eps for e in ends):
            continue
        if pred(x) != any(a < x < b for a, b in intervals):
            return False
    return True


def sign_changes(g, a=-10.0013, b=10.0017, n=4000):     # an offset grid, so no sample lands exactly on a root
    """Points where g changes sign on [a, b], found by bisection and rounded."""
    out, xs = [], [a + (b - a) * k / n for k in range(n + 1)]
    for x0, x1 in zip(xs, xs[1:]):
        if g(x0) * g(x1) < 0:
            lo, hi = x0, x1
            for _ in range(60):
                mid = (lo + hi) / 2
                lo, hi = (mid, hi) if g(lo) * g(mid) > 0 else (lo, mid)
            out.append(round((lo + hi) / 2, 6))
    return out


def inflections(f, a=-10.0013, b=10.0017):
    return sign_changes(lambda x: d2(f, x), a, b)


def stat_inflection(f, x):
    """A stationary point of inflection: f'(x) = 0 and f'' changes sign at x."""
    return abs(d(f, x)) < 1e-6 and d2(f, x - 0.1) * d2(f, x + 0.1) < 0


def lettered(f, xlim, ylim, pts, w=400, h=270):
    p = Plot(xlim=xlim, ylim=ylim, w=w, h=h)
    p.curve(f)
    for name, x, pos in pts:
        p.point(x, f(x), name, pos=pos)
    return p


def ticks_clear(p, g, xs, labels=None):
    """x-axis ticks with labels on the side away from the curve y = g(x)."""
    for i, x in enumerate(xs):
        lab = labels[i] if labels else f"{x:g}".replace("-", "−")
        p.xticks([x], [""])
        y, m = g(x), d(g, x)
        if abs(y) > 0.05 * (p.y1 - p.y0):
            pos = "s" if y > 0 else "n"
        else:
            pos = "se" if m > 0 else "sw"
        p.text(x, 0, lab, pos=pos, size=13)
    return p


# 1. which point has f''(x) > 0? y = x^3 - 3x
f1 = lambda x: x ** 3 - 3 * x
P1 = {"A": -1.8, "B": -1.0, "C": 0.8, "D": -0.7}
fig1 = lettered(f1, (-2.3, 2.3), (-3, 3), [("A", -1.8, "w"), ("B", -1.0, "n"), ("C", 0.8, "sw"), ("D", -0.7, "ne")])
order1 = ["C", "A", "B", "D"]
q("The graph shows y = f(x). At which marked point is f''(x) > 0?", order1,
  checks=[lambda k=k: d2(f1, P1[k]) > 1e-6 for k in order1],
  explain="f''(x) > 0 where the curve is convex (bending upwards, like a U): only C is on that part of the curve",
  difficulty=1, style="read concavity from a graph",
  fig=Fig(fig1, "A cubic with a maximum B at x = −1 and a minimum at x = 1. A is on the left, rising; D is just right of the maximum, falling; C is just left of the minimum, falling"),
  mis=[None, "thought f'' > 0 where the curve is rising", "a maximum: the curve bends downwards there, so f'' < 0", "confused f''(x) > 0 with f(x) > 0"],
  source=SRC + " Q7")

# 2. f' and f'' both negative: y = x^3 - 6x^2 + 9x + 1 (max at 1, min at 3, inflection at 2)
f2 = lambda x: x ** 3 - 6 * x * x + 9 * x + 1
P2 = {"A": 0.3, "B": 1.4, "C": 2.6, "D": 3.6}
fig2 = lettered(f2, (-0.5, 4.5), (-1, 7), [("A", 0.3, "w"), ("B", 1.4, "ne"), ("C", 2.6, "sw"), ("D", 3.6, "e")])
order2 = ["B", "A", "C", "D"]
q("The graph shows y = f(x). At which marked point are f'(x) and f''(x) both negative?", order2,
  checks=[lambda k=k: d(f2, P2[k]) < 0 and d2(f2, P2[k]) < 0 for k in order2],
  explain="At B the curve is falling (f' < 0) and bending downwards, concave (f'' < 0)",
  difficulty=2, style="read concavity from a graph",
  fig=Fig(fig2, "A cubic with a maximum at x = 1 and a minimum at x = 3. A is rising before the maximum; B is falling just after it; C is falling just before the minimum; D is rising after it"),
  mis=[None, "f' > 0 there: the curve is rising", "f'' > 0 there: the curve is convex", "both are positive there"],
  source=SRC + " Q7")

# 3. graph options: concave for all x
X3, Y3 = (-3, 3), (-3, 5)
c3 = [lambda x: 4 - x * x / 2, lambda x: x * x / 2 - 1, lambda x: math.exp(-x), lambda x: x ** 3 / 3]
alts3 = ["An n-shaped parabola", "A U-shaped parabola", "A decreasing curve that levels off towards the x-axis",
         "A cubic that bends down for x < 0 and up for x > 0"]
o3 = [Fig(Plot(xlim=X3, ylim=Y3, w=400, h=240).curve(g), a) for g, a in zip(c3, alts3)]
GRID = [-2.9 + 0.2 * k for k in range(30)]
q("Which graph shows a function that is concave for all values of x?", o3,
  checks=[lambda g=g: all(d2(g, x) < 0 for x in GRID) for g in c3],
  explain="Concave means f''(x) < 0: the gradient keeps decreasing, so the curve bends downwards everywhere",
  difficulty=1, style="pick the graph",
  mis=[None, "mixed up concave and convex", "thought decreasing means concave", "only concave for x < 0"],
  source="style of Pure Year 2 Section 9.9")

# 4. read the concave interval from a graph: f = (x^3 - 3x^2 - 9x + 11)/4, max (-1, 4), min (3, -4), inflection (1, 0)
f4 = lambda x: (x ** 3 - 3 * x * x - 9 * x + 11) / 4
fig4 = Plot(xlim=(-2.6, 4.6), ylim=(-5, 5), w=400, h=270)
fig4.curve(f4).point(-1, 4).point(3, -4).point(1, 0)
ticks_clear(fig4, f4, [-1, 1, 3])
iv4 = [[(-INF, 1)], [(1, INF)], [(-1, 3)], [(-INF, -1)]]
q("The graph shows y = f(x), with turning points at x = −1 and x = 3 and a point of inflection at x = 1. On which interval is f concave?",
  ["x < 1", "x > 1", "−1 < x < 3", "x < −1"],
  checks=[lambda iv=iv: same_region(lambda x: d2(f4, x) < 0, iv) for iv in iv4],
  explain="Left of the inflection at x = 1 the curve bends downwards (concave); right of it, it bends upwards",
  difficulty=2, style="read concavity from a graph",
  fig=Fig(fig4, "A cubic with a maximum at x = −1, a point of inflection at x = 1 on the x-axis and a minimum at x = 3"),
  mis=[None, "mixed up concave and convex", "gave where f is decreasing", "stopped at the maximum"],
  source="style of Pure Year 2 Section 9.9 (y = x^3 − 2x^2 − 4x + 5)")

# 5. graph of f'' given: where is f concave?  f'' = x^2 - x - 2 = (x + 1)(x - 2)
f5 = lambda x: x ** 4 / 12 - x ** 3 / 6 - x * x
g5 = lambda x: x * x - x - 2
assert all(abs(d2(f5, x) - g5(x)) < 1e-4 for x in XS_ALL)
fig5 = Plot(xlim=(-3, 4), ylim=(-3, 5), w=400, h=260)
fig5.curve(g5).text(2.9, g5(2.9), "y = f''(x)", pos="w")
ticks_clear(fig5, g5, [-1, 2])
iv5 = [[(-1, 2)], [(-INF, -1), (2, INF)], [(-INF, 0.5)], [(0.5, INF)]]
q("The graph shows y = f''(x), the second derivative of f. On which interval is y = f(x) concave?",
  ["−1 < x < 2", "x < −1 or x > 2", "x < 0.5", "x > 0.5"],
  checks=[lambda iv=iv: same_region(lambda x: d2(f5, x) < 0, iv) for iv in iv5],
  explain="f is concave where f''(x) < 0: where the graph of f'' is below the x-axis, −1 < x < 2",
  difficulty=3, style="read the f'' graph",
  fig=Fig(fig5, "A U-shaped parabola crossing the x-axis at −1 and 2, labelled y = f''(x)"),
  mis=[None, "mixed up concave and convex", "gave where the f'' graph is decreasing", "gave where the f'' graph is increasing"],
  source="style of Pure Year 2 Section 9.9")

# 6. count the points of inflection on a W-shaped quartic
f6 = lambda x: x ** 4 / 4 - 1.5 * x * x
fig6 = Plot(xlim=(-3, 3), ylim=(-3, 3), w=400, h=260).curve(f6)
q("The graph shows y = f(x). How many points of inflection does the curve have?",
  ["2", "3", "1", "0"],
  checks=val_checks(len(inflections(f6)), [2, 3, 1, 0]),
  explain="The curve is convex, then concave around the maximum, then convex again: it changes twice",
  difficulty=2, style="count inflections",
  fig=Fig(fig6, "A W-shaped curve with two minimum points and a maximum at O"),
  mis=[None, "counted the turning points", "thought a curve has at most one inflection", "thought inflections must be stationary points"],
  source=SRC)

# 7. graph options: which marked point P is a stationary point of inflection?
X7, Y7 = (-2, 2), (-3, 3)
c7 = [lambda x: x ** 3, lambda x: x ** 3 - 2 * x, lambda x: x ** 4, lambda x: -x * x]
alts7 = ["A cubic that levels off at P = O and keeps rising", "A cubic passing through P = O with negative gradient",
         "A flat-bottomed U-shaped curve with its minimum at P = O", "An n-shaped parabola with its maximum at P = O"]
o7 = [Fig(Plot(xlim=X7, ylim=Y7, w=400, h=240, origin=False).curve(g).point(0, 0, "P", pos=pos), a)
      for g, a, pos in zip(c7, alts7, ["se", "ne", "s", "s"])]
q("In which graph is the marked point P a stationary point of inflection?", o7,
  checks=[lambda g=g: stat_inflection(g, 0) for g in c7],
  explain="At P the gradient must be 0 and the curve must change from concave to convex (f'' changes sign)",
  difficulty=3, style="pick the graph",
  mis=[None, "an inflection, but not stationary: f'(0) ≠ 0", "f'' = 0 at P, but it is a minimum: f'' doesn't change sign", "stationary, but a maximum"],
  source="style of Pure Year 2 Section 9.9 (Watch out: inflections need not be stationary)")

# 8. graph options: concave for x < 1 and convex for x > 1
X8, Y8 = (-2.5, 3.5), (-3, 3)
t8 = lambda x: (x - 1) ** 3 - 3 * (x - 1)
c8 = [t8, lambda x: -t8(x), lambda x: (x + 1) ** 3 - 3 * (x + 1), lambda x: (x - 1) ** 2 - 2]
alts8 = ["A cubic with a maximum at x = 0, a minimum at x = 2 and its point of inflection at x = 1",
         "A cubic with a minimum at x = 0, a maximum at x = 2 and its point of inflection at x = 1",
         "A cubic with a maximum at x = −2, a minimum at x = 0 and its point of inflection at x = −1",
         "A U-shaped parabola with its minimum at x = 1"]
infl8 = [1, 1, -1, None]
o8 = []
for g, a, xi in zip(c8, alts8, infl8):
    p = Plot(xlim=X8, ylim=Y8, w=400, h=240).curve(g)
    if xi is not None:
        p.point(xi, g(xi))
        ticks_clear(p, g, [xi])
    else:
        p.point(1, g(1))
        ticks_clear(p, g, [1])
    o8.append(Fig(p, a))
q("Which graph shows a curve that is concave for x < 1 and convex for x > 1?", o8,
  checks=[lambda g=g: same_region(lambda x: d2(g, x) < 0, [(-INF, 1)], -2.5, 3.5) for g in c8],
  explain="Concave (bending down) to the left of x = 1, convex (bending up) to the right: a point of inflection at x = 1",
  difficulty=1, style="pick the graph",
  mis=[None, "mixed up concave and convex", "point of inflection in the wrong place", "convex on both sides of x = 1"],
  source="style of Pure Year 2 Section 9.9")

# 9. text: interval where a cubic is concave
f9 = lambda x: x ** 3 - 6 * x * x + 5
iv9 = [[(-INF, 2)], [(2, INF)], [(0, 4)], [(-INF, 0), (4, INF)]]
q("Find the set of values of x for which f(x) = x^3 − 6x^2 + 5 is concave.",
  ["x < 2", "x > 2", "0 < x < 4", "x < 0 or x > 4"],
  checks=[lambda iv=iv: same_region(lambda x: d2(f9, x) < 0, iv) for iv in iv9],
  explain="f''(x) = 6x − 12, and concave means f''(x) < 0, so 6x < 12 and x < 2",
  difficulty=1, style="find the interval",
  mis=[None, "found where f is convex", "found where f'(x) < 0 (decreasing)", "found where f'(x) > 0 (increasing)"],
  source="style of Pure Year 2 Section 9.9 Example 26")

# 10. text: x-coordinate of the point of inflection
f10 = lambda x: x ** 3 + 3 * x * x - 9 * x + 1
q("Find the x-coordinate of the point of inflection on the curve y = x^3 + 3x^2 − 9x + 1.",
  ["−1", "1", "−3", "0"],
  checks=val_checks(inflections(f10)[0], [-1, 1, -3, 0]),
  explain="d²y/dx² = 6x + 6 = 0 gives x = −1, and 6x + 6 changes sign there",
  difficulty=1, style="find the inflection",
  mis=[None, "sign slip solving 6x + 6 = 0", "solved dy/dx = 0: that is a stationary point", "dropped the constant: solved 6x = 0"],
  source=SRC + " Q3")

# 11. text: which function is convex for all real x?
F11 = [lambda x: math.exp(x) + x * x, lambda x: x ** 3 + x, lambda x: math.exp(x) - x * x, lambda x: x ** 4 - 6 * x * x]
WIDE = [-5 + 0.25 * k for k in range(41)]
q("Which function is convex for all real values of x?",
  ["e^x + x^2", "x^3 + x", "e^x − x^2", "x^4 − 6x^2"],
  checks=[lambda g=g: all(d2(g, x) > 0 for x in WIDE) for g in F11],
  explain="For e^x + x^2, f''(x) = e^x + 2, which is always positive",
  difficulty=2, style="which function",
  mis=[None, "f''(x) = 6x is negative for x < 0", "f''(x) = e^x − 2 is negative for x < ln 2", "f''(x) = 12x^2 − 12 is negative for −1 < x < 1"],
  source="style of Pure Year 2 Section 9.9 Example 27")

# 12. text: spot the error, (x - 3)^4 has f''(3) = 0 but no inflection
f12 = lambda x: (x - 3) ** 4
cube = lambda x: x ** 3
q("f(x) = (x − 3)^4. A student says the curve has a point of inflection at x = 3 because f''(3) = 0. What is wrong?",
  ["f''(x) doesn't change sign at x = 3", "f''(3) is not actually 0", "A stationary point can't be an inflection", "x = 3 is a maximum point"],
  checks=[lambda: d2(f12, 2.9) * d2(f12, 3.1) > 0 and abs(d2(f12, 3)) < 1e-4,
          lambda: abs(d2(f12, 3)) > 1e-4,
          lambda: not stat_inflection(cube, 0),
          lambda: f12(2.9) < f12(3) and f12(3.1) < f12(3)],
  explain="f''(x) = 12(x − 3)^2 ≥ 0 on both sides of x = 3, so the curve stays convex: (3, 0) is a minimum",
  difficulty=2, style="spot the error",
  mis=[None, "f''(3) = 12 × 0^2 = 0 is correct", "y = x^3 has a stationary inflection at O", "f'' > 0 near x = 3, so it is a minimum"],
  source=SRC + " Q10")

# 13. text: stationary or not? y = x^3 - 3x^2 + 5x, inflection at x = 1 with f'(1) = 2
f13 = lambda x: x ** 3 - 3 * x * x + 5 * x
assert inflections(f13) == [1.0]
q("The curve y = x^3 − 3x^2 + 5x has a point of inflection at x = 1. Which is true about this point?",
  ["It is not a stationary point", "It is a stationary point", "It is a local minimum", "It is a local maximum"],
  checks=[lambda: abs(d(f13, 1)) > 1e-6, lambda: abs(d(f13, 1)) < 1e-6,
          lambda: f13(0.9) > f13(1) < f13(1.1), lambda: f13(0.9) < f13(1) > f13(1.1)],
  explain="dy/dx = 3x^2 − 6x + 5 = 2 at x = 1, not 0, so it is a non-stationary point of inflection",
  difficulty=2, style="classify the inflection",
  mis=[None, "assumed every inflection is stationary", "thought f''(1) = 0 means a minimum", "thought f''(1) = 0 means a maximum"],
  source=SRC + " Q5")

# 14. text: coordinates of the non-stationary point of inflection on y = x^3 - 3x^2
f14 = lambda x: x ** 3 - 3 * x * x
xi14 = inflections(f14)[0]
q("Find the coordinates of the point of inflection on the curve y = x^3 − 3x^2.",
  ["(1, −2)", "(0, 0)", "(2, −4)", "(−1, −4)"],
  checks=val_checks((xi14, f14(xi14)), [(1, -2), (0, 0), (2, -4), (-1, -4)]),
  explain="d²y/dx² = 6x − 6 = 0 at x = 1 (and changes sign), so y = 1 − 3 = −2",
  difficulty=2, style="find the inflection",
  mis=[None, "gave the maximum point (dy/dx = 0)", "gave the minimum point (dy/dx = 0)", "sign slip solving 6x − 6 = 0"],
  source=SRC + " Q5")

# 15. text: sin x concave on (0, π)
f15 = math.sin
iv15 = [[(0, math.pi)], [(math.pi, 2 * math.pi)], [(math.pi / 2, 3 * math.pi / 2)], [(0, math.pi / 2), (3 * math.pi / 2, 2 * math.pi)]]
q("f(x) = sin x, 0 < x < 2π. On which interval is f concave?",
  ["0 < x < π", "π < x < 2π", "π/2 < x < 3π/2", "0 < x < π/2 or 3π/2 < x < 2π"],
  checks=[lambda iv=iv: same_region(lambda x: d2(f15, x) < 0, iv, 0.01, 2 * math.pi - 0.01) for iv in iv15],
  explain="f''(x) = −sin x, which is negative when sin x > 0, that is for 0 < x < π",
  difficulty=2, style="find the interval",
  mis=[None, "mixed up concave and convex", "gave where f is decreasing (cos x < 0)", "gave where f is increasing (cos x > 0)"],
  source=SRC + " Q1c")

# 16. text: ln x is concave
f16 = math.log
POS = [0.1 * k for k in range(1, 100)]
q("f(x) = ln x, x > 0. Which statement is true?",
  ["f is concave for all x > 0", "f is convex for all x > 0", "f is concave only for x > 1", "f has a point of inflection at x = 1"],
  checks=[lambda: all(d2(f16, x) < 0 for x in POS), lambda: all(d2(f16, x) > 0 for x in POS),
          lambda: same_region(lambda x: d2(f16, x) < 0, [(1, INF)], 0.05, 10),
          lambda: d2(f16, 0.9) * d2(f16, 1.1) < 0],
  explain="f'(x) = 1/x and f''(x) = −1/(x^2), which is negative for every x > 0",
  difficulty=1, style="which function",
  mis=[None, "sign slip: f''(x) = −1/(x^2), not 1/(x^2)", "confused f''(x) < 0 with ln x > 0", "ln x = 0 at x = 1 is a root, not an inflection"],
  source=SRC + " Q1f")

# 17. text: find the unknown from the inflection
k17 = -d2(lambda x: x ** 3 + 2, 2) / d2(lambda x: x * x, 2)        # f'' = 6x + 2k is linear in k
q("The curve y = x^3 + kx^2 + 2 has a point of inflection at x = 2. Find the value of the constant k.",
  ["−6", "−12", "−3", "6"],
  checks=val_checks(k17, [-6, -12, -3, 6]),
  explain="d²y/dx² = 6x + 2k, and 12 + 2k = 0 at x = 2, so k = −6",
  difficulty=3, style="find the unknown",
  mis=[None, "differentiated kx^2 twice to get k, not 2k", "set dy/dx = 0 at x = 2 instead", "sign slip solving 12 + 2k = 0"],
  source="style of Pure Year 2 Ex 9I Challenge")

# 18. text: e^x - x^2 convex interval
f18 = lambda x: math.exp(x) - x * x
iv18 = [[(math.log(2), INF)], [(-INF, math.log(2))], [(2, INF)], [(math.e ** 2, INF)]]
q("Find the set of values of x for which f(x) = e^x − x^2 is convex.",
  ["x > ln 2", "x < ln 2", "x > 2", "x > e^2"],
  checks=[lambda iv=iv: same_region(lambda x: d2(f18, x) > 0, iv) for iv in iv18],
  explain="f''(x) = e^x − 2 > 0 when e^x > 2, so x > ln 2",
  difficulty=3, style="find the interval",
  mis=[None, "mixed up convex and concave", "solved e^x > 2 as x > 2", "solved e^x > 2 as x > e^2"],
  source=SRC + " Q1e")
