from bank import *
from fractions import Fraction as Fr

SECTION = "12.7"
SRC = "style of Pure Year 1 Ex 12G"


def solve(g, lo, hi):
    a, b = lo, hi
    for _ in range(200):
        m = (a + b) / 2
        if (g(a) <= 0) == (g(m) <= 0):
            a = m
        else:
            b = m
    return (a + b) / 2


GRID = [-9 + 0.0137 + 0.1 * i for i in range(180)]


def sat(iv, x):
    return any((lo is None or x > lo) and (hi is None or x < hi) for lo, hi in iv)


def fi(iv):
    """Text of an interval list: 'x < 2', '−1 < x < 3', 'x < −2 or x > 2'."""
    def n(v):
        return str(v).replace("-", "−")
    parts = []
    for lo, hi in iv:
        if lo is None and hi is None:
            parts.append("all real x")
        elif lo is None:
            parts.append(f"x < {n(hi)}")
        elif hi is None:
            parts.append(f"x > {n(lo)}")
        else:
            parts.append(f"{n(lo)} < x < {n(hi)}")
    return " or ".join(parts)


def inter_checks(g, sign, opts):
    """Option is right iff its x-set is exactly where sign*g(x) > 0 (sampled on a fine grid)."""
    return [lambda o=o: all(sat(o, x) == (sign * g(x) > 0) for x in GRID) for o in opts]


def mk(f, sign, opts):
    return inter_checks(lambda x: d(f, x), sign, opts)


# 1
f = lambda x: x**2 - 6*x
o = [[(3, None)], [(None, 3)], [(-3, None)], [(None, -3)]]
q("For which values of x is f(x) = x^2 − 6x an increasing function?", [fi(i) for i in o],
  checks=mk(f, 1, o), explain="f'(x) = 2x − 6 > 0, so x > 3", difficulty=1, style="increasing or decreasing interval",
  mis=[None, "reversed the inequality (decreasing)", "sign slip: 2x > −6", "both slips"], source=SRC)

# 2
f = lambda x: 4*x - x**2
o = [[(None, 2)], [(2, None)], [(None, 4)], [(None, -2)]]
q("Find the values of x for which f(x) = 4x − x^2 is increasing", [fi(i) for i in o],
  checks=mk(f, 1, o), explain="f'(x) = 4 − 2x > 0, so 2x < 4 and x < 2", difficulty=1, style="increasing or decreasing interval",
  mis=[None, "didn't reverse the inequality when dividing by −2", "forgot to divide by 2", "sign slip: 2x < −4"], source=SRC)

# 3
f = lambda x: x**3 - 12*x
o = [[(None, -2), (2, None)], [(-2, 2)], [(None, -4), (4, None)], [(2, None)]]
q("For which values of x is f(x) = x^3 − 12x increasing?", [fi(i) for i in o],
  checks=mk(f, 1, o), explain="f'(x) = 3x^2 − 12 > 0, so x^2 > 4: x < −2 or x > 2", difficulty=2, style="quadratic inequality",
  mis=[None, "chose the region between the roots", "forgot to square root: x^2 > 4 as x > 4", "only took the positive root"], source=SRC)

# 4
f = lambda x: x**3 - 3*x**2 - 9*x
o = [[(-1, 3)], [(None, -1), (3, None)], [(-3, 1)], [(None, 3)]]
q("Find the interval on which f(x) = x^3 − 3x^2 − 9x is decreasing", [fi(i) for i in o],
  checks=mk(f, -1, o), explain="f'(x) = 3(x − 3)(x + 1) < 0, which is between the roots", difficulty=2, style="quadratic inequality",
  mis=[None, "chose the outside regions (increasing)", "sign slip on the roots of f'", "only used one root"], source=SRC)

# 5
fs = [lambda x: x**3 + 5*x, lambda x: x**3 - 5*x, lambda x: x**2 + 5*x, lambda x: x**4 + 5*x]
q("Which of these functions is increasing for all real x?",
  ["x^3 + 5x", "x^3 − 5x", "x^2 + 5x", "x^4 + 5x"],
  checks=[lambda g=g: all(d(g, x) > 0 for x in GRID) for g in fs],
  explain="3x^2 + 5 > 0 for every x, but the other derivatives change sign", difficulty=2, style="increasing for all x",
  mis=[None, "3x^2 − 5 is negative for small x", "2x + 5 is negative for x < −2.5", "4x^3 + 5 is negative for negative x"], source=SRC)

# 6
q("f'(2) = −3. What does this tell you about the graph of y = f(x) at x = 2?",
  ["f is decreasing at x = 2", "f is increasing at x = 2", "f has a minimum at x = 2", "f has a maximum at x = 2"],
  checks=is_checks(0), reason="verbal: negative gradient means decreasing; a turning point needs f'(2) = 0",
  explain="A negative gradient means the function is decreasing there", difficulty=1, style="interpret",
  mis=[None, "thinks negative means increasing", "confuses a negative gradient with a minimum", "confuses a negative gradient with a maximum"], source=SRC)

# 7
f = lambda x: x**3 - 6*x**2 + 9*x
o = [[(1, 3)], [(None, 1), (3, None)], [(0, 3)], [(-3, -1)]]
q("Find the interval on which f(x) = x^3 − 6x^2 + 9x is decreasing", [fi(i) for i in o],
  checks=mk(f, -1, o), explain="f'(x) = 3x^2 − 12x + 9 = 3(x − 1)(x − 3) < 0 between the roots", difficulty=2, style="quadratic inequality",
  mis=[None, "chose the outside regions (increasing)", "used the roots of f, not f'", "sign slip on the roots of f'"], source=SRC)

# 8
f = lambda x: 2*x**3 - 15*x**2 + 36*x
o = [[(None, 2), (3, None)], [(2, 3)], [(None, -3), (-2, None)], [(3, None)]]
q("For which values of x is f(x) = 2x^3 − 15x^2 + 36x increasing?", [fi(i) for i in o],
  checks=mk(f, 1, o), explain="f'(x) = 6(x − 2)(x − 3) > 0: x < 2 or x > 3", difficulty=2, style="quadratic inequality",
  mis=[None, "chose the region between the roots", "sign slip on the roots", "only took the larger root"], source=SRC)

# 9
f = lambda x: 4 - x * (2*x**2 + 3)
def cls(g):
    v = [g(x) for x in GRID]
    return "dec" if all(t < 0 for t in v) else "inc" if all(t > 0 for t in v) else "neither"
cand = [(lambda x: -6*x**2 - 3, "dec"), (lambda x: -6*x**2 + 3, "neither"), (lambda x: -2*x**2 - 3, "dec"), (lambda x: 6*x**2 + 3, "inc")]
q("f(x) = 4 − x(2x^2 + 3). Which is true?",
  ["f'(x) = −6x^2 − 3: always decreasing", "f'(x) = −6x^2 + 3: not always decreasing", "f'(x) = −2x^2 − 3: always decreasing", "f'(x) = 6x^2 + 3: always increasing"],
  checks=[lambda g=g, c=c, f0=f: same(lambda x: d(f0, x), g, XS_ALL) and cls(lambda x: d(f0, x)) == c for g, c in cand],
  explain="f = 4 − 2x^3 − 3x, so f' = −6x^2 − 3, which is negative for all x", difficulty=3, style="increasing for all x",
  mis=[None, "sign slip on the constant", "differentiated 2x^3 as 2x^2", "lost the minus sign when expanding"], source=SRC)

# 10
f = lambda x: 3*x - x**2
tru = "inc" if d(f, 1) > 0 else "dec"
cand = [("inc", "f'", 1), ("dec", "f'", 1), ("inc", "f", 2), ("dec", "f", 2)]
q("f(x) = 3x − x^2. At x = 1, is f increasing or decreasing?",
  ["Increasing, because f'(1) = 1", "Decreasing, because f'(1) = 1", "Increasing, because f(1) = 2", "Decreasing, because f(1) = 2"],
  checks=[lambda c=c, f0=f, t0=tru: c[0] == t0 and c[1] == "f'" and abs(c[2] - d(f0, 1)) < 1e-6 for c in cand],
  explain="f'(x) = 3 − 2x, so f'(1) = 1 > 0: the function is increasing", difficulty=1, style="sign of f'(a)",
  mis=[None, "thinks a positive gradient means decreasing", "used f(1) instead of f'(1)", "used f(1) and the wrong direction"], source=SRC)

# 11
f = lambda x: 12*x - x**3
o = [[(-2, 2)], [(None, -2), (2, None)], [(-4, 4)], [(-2, None)]]
q("For which values of x is f(x) = 12x − x^3 increasing?", [fi(i) for i in o],
  checks=mk(f, 1, o), explain="f'(x) = 12 − 3x^2 > 0, so x^2 < 4 and −2 < x < 2", difficulty=3, style="quadratic inequality",
  mis=[None, "chose the outside regions (decreasing)", "forgot to square root: x^2 < 4 as x < 4", "only used one root"], source=SRC)

# 12
f = lambda x: x**4 + 2*x**2
o = [[(0, None)], [(None, 0)], [(None, None)], [(1, None)]]
q("For which values of x is f(x) = x^4 + 2x^2 increasing?", [fi(i) for i in o],
  checks=mk(f, 1, o), explain="f'(x) = 4x^3 + 4x = 4x(x^2 + 1), and x^2 + 1 > 0, so x > 0", difficulty=3, style="factorise f'",
  mis=[None, "reversed the inequality", "thinks even powers are always increasing", "solved 4x^3 + 4x > 0 as x^2 > 1"], source=SRC)

# 13
f = lambda x: x**2 * (x - 3)
o = [[(0, 2)], [(None, 0), (2, None)], [(0, 3)], [(None, 2)]]
q("Find the interval on which f(x) = x^2(x − 3) is decreasing", [fi(i) for i in o],
  checks=mk(f, -1, o), explain="f = x^3 − 3x^2, f' = 3x(x − 2) < 0, so 0 < x < 2", difficulty=2, style="expand first",
  mis=[None, "chose the outside regions (increasing)", "used the roots of f, not f'", "only used one root"], source=SRC)

# 14
f = lambda x: x**3 / 3 + x**2 - 3*x
o = [[(-3, 1)], [(None, -3), (1, None)], [(-1, 3)], [(None, 1)]]
q("f'(x) = (x − 1)(x + 3). For which values of x is f decreasing?", [fi(i) for i in o],
  checks=mk(f, -1, o), explain="(x − 1)(x + 3) < 0 between the roots −3 and 1", difficulty=1, style="read the factorised f'",
  mis=[None, "chose the outside regions (increasing)", "sign slip on the roots", "only used one root"], source=SRC)

# 15
p15 = solve(lambda p: d(lambda t: t*t + p*t, 3), -50, 50)
q("f(x) = x^2 + px is increasing exactly when x > 3. Find p",
  ["−6", "6", "−3", "3"],
  checks=val_checks(p15, [-6, 6, -3, 3]),
  explain="f'(x) = 2x + p = 0 at x = 3, so p = −6", difficulty=3, style="find the unknown",
  mis=[None, "sign slip: 6 + p = 0 solved as p = 6", "forgot the 2 in 2x", "forgot the 2 and the sign"], source=SRC)

# 16
fs = [lambda x: (x - 2) * (x + 2), lambda x: 4 - x**2, lambda x: (x + 2)**2, lambda x: x - 2]
q("f is decreasing exactly for −2 < x < 2. Which could be f'(x)?",
  ["(x − 2)(x + 2)", "4 − x^2", "(x + 2)^2", "x − 2"],
  checks=[lambda g=g: all((g(x) < 0) == (-2 < x < 2) for x in GRID) for g in fs],
  explain="f' < 0 only between its roots, so f' is a positive quadratic with roots ±2", difficulty=2, style="recognise f'",
  mis=[None, "this is positive between the roots (f increasing there)", "a squared factor is never negative", "only negative for x < 2"], source=SRC)

# 17
fs = [lambda x: 7 - 3*x - x**3, lambda x: x**3 + 3*x - 7, lambda x: 7 - 3*x - x**2, lambda x: x**3 - 3*x + 7]
q("Which of these functions is decreasing for all real x?",
  ["7 − 3x − x^3", "x^3 + 3x − 7", "7 − 3x − x^2", "x^3 − 3x + 7"],
  checks=[lambda g=g: all(d(g, x) < 0 for x in GRID) for g in fs],
  explain="f' = −3 − 3x^2 < 0 for every x, but the others have f' > 0 somewhere", difficulty=2, style="decreasing for all x",
  mis=[None, "this is increasing for all x (reversed signs)", "f' = −3 − 2x is positive for x < −1.5", "f' = 3x^2 − 3 is negative only for small x"], source=SRC)
