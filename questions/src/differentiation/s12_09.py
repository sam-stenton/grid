from bank import *

SECTION = "12.9"
SRC = "style of Pure Year 1 Ex 12I"
MIN, MAX, INF, NOT = "Local minimum", "Local maximum", "Point of inflection", "Not a stationary point"


def stat_pts(f, lo=-12.0, hi=12.0):
    """Stationary points (x, f(x)) found numerically by sign changes of the numerical derivative."""
    lo += 0.00371
    out, n = [], int((hi - lo) / 0.01)
    prev = d(f, lo)
    for i in range(1, n + 1):
        x = lo + i * 0.01
        cur = d(f, x)
        if prev == 0 or prev * cur < 0:
            a, b = x - 0.01, x
            for _ in range(60):
                m = (a + b) / 2
                if (d(f, a) <= 0) == (d(f, m) <= 0):
                    a = m
                else:
                    b = m
            r = (a + b) / 2
            out.append((r, f(r)))
        prev = cur
    return out


def nature(f, a):
    if abs(d(f, a)) > 1e-4:
        return NOT
    s = d2(f, a)
    if s > 1e-3:
        return MIN
    if s < -1e-3:
        return MAX
    l, r = d(f, a - 0.1), d(f, a + 0.1)
    if l * r > 0:
        return INF
    return MIN if l < 0 else MAX


def solve(g, lo, hi):
    a, b = lo, hi
    for _ in range(200):
        m = (a + b) / 2
        if (g(a) <= 0) == (g(m) <= 0):
            a = m
        else:
            b = m
    return (a + b) / 2


def flat(pts):
    return tuple(v for p in pts for v in p)


# 1
f = lambda x: x**2 - 8*x + 3
x1 = stat_pts(f)[0][0]
q("Find the x-coordinate of the stationary point of y = x^2 − 8x + 3", ["x = 4", "x = −4", "x = 8", "x = 3"],
  checks=val_checks(x1, [4, -4, 8, 3]),
  explain="dy/dx = 2x − 8 = 0, so x = 4", difficulty=1, style="x of a stationary point",
  mis=[None, "sign slip: 2x = −8", "forgot to divide by 2", "gave the constant term"], source=SRC)

# 2
f = lambda x: x**2 - 4*x + 7
p2 = stat_pts(f)[0]
q("Find the coordinates of the stationary point of y = x^2 − 4x + 7", ["(2, 3)", "(2, 7)", "(−2, 19)", "(4, 7)"],
  checks=val_checks(p2, [(2, 3), (2, 7), (-2, 19), (4, 7)]),
  explain="dy/dx = 2x − 4 = 0 gives x = 2; then y = 4 − 8 + 7 = 3", difficulty=1, style="find the stationary point",
  mis=[None, "didn't substitute x into y: used the constant", "sign slip: 2x = −4", "forgot to divide by 2"], source=SRC)

# 3
f = lambda x: x**3 - 12*x
q("y = x^3 − 12x has a stationary point at x = 2. What type is it?", [MIN, MAX, INF, NOT],
  checks=[lambda o=o, f0=f: nature(f0, 2) == o for o in [MIN, MAX, INF, NOT]],
  explain="d²y/dx² = 6x = 12 > 0 at x = 2, so it is a local minimum", difficulty=1, style="nature with f''",
  mis=[None, "thinks positive f'' means maximum", "thinks it needs f'' = 0", "forgot dy/dx = 0 at x = 2"], source=SRC)

# 4
f = lambda x: x**2 - 6*x + 5
v4 = stat_pts(f)[0][1]
q("Find the minimum value of y = x^2 − 6x + 5", ["−4", "3", "5", "4"],
  checks=val_checks(v4, [-4, 3, 5, 4]),
  explain="dy/dx = 2x − 6 = 0 at x = 3, and y = 9 − 18 + 5 = −4", difficulty=1, style="max or min value",
  mis=[None, "gave the x-value", "gave the constant term", "sign slip when substituting"], source=SRC)

# 5
f = lambda x: x**3 - 3*x
pts = flat(stat_pts(f))
q("Find the stationary points of y = x^3 − 3x", ["(−1, 2), (1, −2)", "(−1, 4), (1, −2)", "(−1, −2), (1, 2)", "(−1, 0), (1, 0)"],
  checks=val_checks(pts, [(-1, 2, 1, -2), (-1, 4, 1, -2), (-1, -2, 1, 2), (-1, 0, 1, 0)]),
  explain="3x^2 − 3 = 0 gives x = ±1; y = −1 + 3 = 2 and y = 1 − 3 = −2", difficulty=2, style="find the stationary point",
  mis=[None, "took (−1)^3 as +1", "swapped the signs of the y-values", "gave the values of dy/dx"], source=SRC)

# 6
f = lambda x: x**3 - 12*x
mx = [p for p in stat_pts(f) if nature(f, p[0]) == MAX][0]
q("Which point is the local maximum of y = x^3 − 12x?", ["(−2, 16)", "(2, −16)", "(2, 16)", "(−2, −16)"],
  checks=val_checks(mx, [(-2, 16), (2, -16), (2, 16), (-2, -16)]),
  explain="x = ±2; d²y/dx² = 6x is negative at x = −2, where y = −8 + 24 = 16", difficulty=2, style="max or min point",
  mis=[None, "chose the minimum instead", "sign slip on the y-value", "sign slip on the x-value"], source=SRC)

# 7
p7 = solve(lambda p: d(lambda t: t**3 + p*t, 2), -100, 100)
q("The curve y = x^3 + px has a stationary point at x = 2. Find p", ["−12", "12", "−6", "6"],
  checks=val_checks(p7, [-12, 12, -6, 6]),
  explain="Gradient 3x^2 + p = 12 + p = 0 at x = 2, so p = −12", difficulty=3, style="find the unknown",
  mis=[None, "sign slip: 12 + p = 0 solved as p = 12", "differentiated x^3 as 3x: 6 + p = 0", "both slips"], source=SRC)

# 8
f = lambda x: 10*x - x**2
v8 = stat_pts(f)[0][1]
q("Find the maximum value of y = 10x − x^2", ["25", "5", "−25", "10"],
  checks=val_checks(v8, [25, 5, -25, 10]),
  explain="10 − 2x = 0 gives x = 5, so y = 50 − 25 = 25", difficulty=2, style="max or min value",
  mis=[None, "gave the x-value", "sign slip when substituting", "gave the coefficient of x"], source=SRC)

# 9
q("At x = 2, a curve has dy/dx = 0, d²y/dx² = −5. What is there?",
  ["A local maximum", "A local minimum", "A point of inflection", "A point where the gradient is −5"],
  checks=is_checks(0), reason="verbal: negative second derivative at a stationary point means local maximum",
  explain="dy/dx = 0 means stationary; d²y/dx² < 0 means the gradient is decreasing: a maximum", difficulty=2, style="interpret",
  mis=[None, "thinks negative means minimum", "thinks it needs d²y/dx² = 0", "reads d²y/dx² as the gradient"], source=SRC)

# 10
f = lambda x: x + 4 / x
p10 = stat_pts(f, 0.2, 20)[0]
q("Find the stationary point of y = x + 4/x (x > 0)", ["(2, 4)", "(4, 5)", "(2, 6)", "(−2, −4)"],
  checks=val_checks(p10, [(2, 4), (4, 5), (2, 6), (-2, -4)]),
  explain="Gradient 1 − 4x^{−2} = 0, so x^2 = 4, x = 2; y = 2 + 2 = 4", difficulty=2, style="rewrite first",
  mis=[None, "forgot to square root: x = 4", "treated 4/x as 4 when finding y", "ignored x > 0"], source=SRC)

# 11
f = lambda x: 2*x**3 - 9*x**2 + 12*x
xs11 = tuple(p[0] for p in stat_pts(f))
q("Find the x-coordinates of the stationary points of y = 2x^3 − 9x^2 + 12x",
  ["x = 1, x = 2", "x = −1, x = −2", "x = 2, x = 3", "x = 0, x = 3"],
  checks=val_checks(xs11, [(1, 2), (-1, -2), (2, 3), (0, 3)]),
  explain="6x^2 − 18x + 12 = 6(x − 1)(x − 2) = 0", difficulty=2, style="find the stationary point",
  mis=[None, "sign slip on the roots", "factorised x^2 − 3x + 2 wrongly", "solved 2x^3 − 9x^2 = 0 or similar"], source=SRC)

# 12
f = lambda x: x**4 - 4*x**3
q("For y = x^4 − 4x^3, dy/dx = d²y/dx² = 0 at x = 0. What type of point is it?", [INF, MIN, MAX, NOT],
  checks=[lambda o=o, f0=f: nature(f0, 0) == o for o in [INF, MIN, MAX, NOT]],
  explain="The gradient is negative on both sides of x = 0, so it is a point of inflection", difficulty=3, style="test either side",
  mis=[None, "thinks f'' = 0 means minimum", "thinks f'' = 0 means maximum", "thinks f'' = 0 means not stationary"], source=SRC)

# 13
fs = [lambda x: x**2 - 6*x + 5, lambda x: x**2 - 4*x - 1, lambda x: x**2 - 3*x - 4, lambda x: x**2 - 6*x - 4]
q("Which curve has a stationary point at (3, −4)?", ["y = x^2 − 6x + 5", "y = x^2 − 4x − 1", "y = x^2 − 3x − 4", "y = x^2 − 6x − 4"],
  checks=[lambda g=g: abs(d(g, 3)) < 1e-6 and abs(g(3) + 4) < 1e-6 for g in fs],
  explain="Need y = −4 and gradient 0 at x = 3: only x^2 − 6x + 5 gives both", difficulty=2, style="recognise",
  mis=[None, "y = −4 at x = 3 but the gradient isn't 0", "y = −4 at x = 3 but the gradient isn't 0", "gradient 0 at x = 3 but y isn't −4"], source=SRC)

# 14
f = lambda x: 3*x - x**3
q("y = 3x − x^3 has a stationary point at x = 1. What type is it?", [MAX, MIN, INF, NOT],
  checks=[lambda o=o, f0=f: nature(f0, 1) == o for o in [MAX, MIN, INF, NOT]],
  explain="d²y/dx² = −6x = −6 < 0 at x = 1, so it is a local maximum", difficulty=1, style="nature with f''",
  mis=[None, "thinks negative f'' means minimum", "thinks it needs f'' = 0", "thinks 3 − 3x^2 ≠ 0 at x = 1"], source=SRC)

# 15
f = lambda x: 3 + 4*x - 2*x**2
v15 = stat_pts(f)[0][1]
q("Find the maximum value of y = 3 + 4x − 2x^2", ["5", "1", "3", "−3"],
  checks=val_checks(v15, [5, 1, 3, -3]),
  explain="dy/dx = 4 − 4x = 0 at x = 1, and y = 3 + 4 − 2 = 5", difficulty=1, style="max or min value",
  mis=[None, "gave the x-value", "gave the constant term", "sign slip: x = −1"], source=SRC)

# 16
f = lambda x: x**3 - 3*x**2 + 2
opts = [("Maximum at x = 0, minimum at x = 2", (MAX, MIN)), ("Minimum at x = 0, maximum at x = 2", (MIN, MAX)),
        ("Maximum at x = 0 and at x = 2", (MAX, MAX)), ("Minimum at x = 0 and at x = 2", (MIN, MIN))]
q("y = x^3 − 3x^2 + 2 has stationary points at x = 0 and x = 2. Which is correct?", [o[0] for o in opts],
  checks=[lambda c=c, f0=f: tuple(nature(f0, x) for x in (0, 2)) == c for _, c in opts],
  explain="d²y/dx² = 6x − 6: −6 < 0 at x = 0 (max), 6 > 0 at x = 2 (min)", difficulty=3, style="max or min point",
  mis=[None, "reversed the signs of d²y/dx²", "thought both were maxima", "thought both were minima"], source=SRC)

# 17
p17 = solve(lambda p: d(lambda t: t**3 + p*t**2 - 9*t, 3), -100, 100)
q("y = x^3 + px^2 − 9x has a stationary point at x = 3. Find p", ["−3", "3", "−6", "6"],
  checks=val_checks(p17, [-3, 3, -6, 6]),
  explain="dy/dx = 3x^2 + 2px − 9 = 18 + 6p = 0, so p = −3", difficulty=3, style="find the unknown",
  mis=[None, "sign slip: 18 + 6p = 0 as p = 3", "differentiated px^2 as px: 18 + 3p = 0", "both slips"], source=SRC)
