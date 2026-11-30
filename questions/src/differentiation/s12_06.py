from bank import *
from fractions import Fraction as Fr
from math import lcm


def solve(g, lo, hi):
    """Root of g in [lo, hi] by bisection (g must change sign)."""
    a, b = lo, hi
    for _ in range(200):
        m = (a + b) / 2
        if (g(a) <= 0) == (g(m) <= 0):
            a = m
        else:
            b = m
    return (a + b) / 2


def fl(opts):
    """Format lines (m, c) as 'y = mx + c' (or 'Ly = ..' when fractions are involved), common form for all."""
    L = 1
    for m, c in opts:
        L = lcm(L, Fr(m).denominator, Fr(c).denominator)
    out = []
    for m, c in opts:
        mm, cc = Fr(m) * L, Fr(c) * L
        s = "" if mm == 0 else ("x" if mm == 1 else "−x" if mm == -1 else f"{mm}x".replace("-", "−"))
        if cc != 0:
            sign = "−" if cc < 0 else "+"
            s = f"{s} {sign} {abs(cc)}" if s else f"{cc}".replace("-", "−")
        out.append(("y" if L == 1 else f"{L}y") + " = " + s)
    return out


def line_checks(f, a, opts, normal=False):
    m = d(f, a)
    if normal:
        m = -1 / m
    truth = (m, f(a) - m * a)
    return val_checks(truth, [(float(x), float(y)) for x, y in opts])

SECTION = "12.6"
SRC = "style of Pure Year 1 Ex 12F"

# 1
f = lambda x: x**2 - 5*x + 4
q("Find the gradient of y = x^2 − 5x + 4 at the point where x = 3",
  ["1", "−2", "11", "−3"],
  checks=val_checks(d(f, 3), [1, -2, 11, -3]),
  explain="dy/dx = 2x − 5, so at x = 3 the gradient is 6 − 5 = 1", difficulty=1, style="gradient at a point",
  mis=[None, "substituted into y instead of dy/dx", "sign slip: 6 + 5", "differentiated x^2 as 2 instead of 2x"],
  source=SRC)

# 2
f = lambda x: x**3 - 2*x
q("Find the gradient of y = x^3 − 2x at the point where x = −1",
  ["1", "−5", "3", "5"],
  checks=val_checks(d(f, -1), [1, -5, 3, 5]),
  explain="dy/dx = 3x^2 − 2, so at x = −1 it is 3 − 2 = 1", difficulty=1, style="gradient at a point",
  mis=[None, "took (−1)^2 as −1", "forgot to differentiate the −2x term", "sign slip on the −2: 3 + 2"],
  source=SRC)

# 3
f = lambda x: 8 / x**2
q("Find the gradient of y = 8/x^2 at the point where x = 2",
  ["−2", "2", "−4", "−16"],
  checks=val_checks(d(f, 2), [-2, 2, -4, -16]),
  explain="y = 8x^{−2}, dy/dx = −16x^{−3} = −16/8 = −2", difficulty=2, style="rewrite first",
  mis=[None, "lost the minus sign", "didn't reduce the power: −16x^{−2}", "forgot to substitute x = 2 into x^{−3}"],
  source=SRC)

# 4
f = lambda x: 2*x**2 - 5*x
x4 = solve(lambda x: d(f, x) - 3, -10, 10)
q("At which value of x does the curve y = 2x^2 − 5x have gradient 3?",
  ["x = 2", "x = 4", "x = −1/2", "x = 8"],
  checks=val_checks(x4, [2, 4, -0.5, 8]),
  explain="dy/dx = 4x − 5 = 3, so 4x = 8 and x = 2", difficulty=1, style="find x for a gradient",
  mis=[None, "differentiated 2x^2 as 2x", "solved 4x − 5 = 3 as 4x = 3 − 5", "forgot to divide by 4"],
  source=SRC)

# 5
f = lambda x: x**2 - 3*x
opts = [(5, -16), (5, 4), (5, 24), (4, -12)]
q("Find the equation of the tangent to y = x^2 − 3x at the point (4, 4)",
  fl(opts),
  checks=line_checks(f, 4, opts),
  explain="dy/dx = 2x − 3 = 5 at x = 4. Then y − 4 = 5(x − 4), so y = 5x − 16", difficulty=2, style="tangent equation",
  mis=[None, "used the y-coordinate as the intercept c", "sign error: y − 4 = 5(x + 4)", "used the y-value 4 as the gradient"],
  source=SRC)

# 6
f = lambda x: x**2 + 3*x
q("The gradient of the curve y = x^2 + 3x at x = 1 is 5. What is the gradient of the normal there?",
  ["−1/5", "1/5", "−5", "5"],
  checks=val_checks(-1 / d(f, 1), [-1/5, 1/5, -5, 5]),
  explain="Normal gradient = −1 ÷ tangent gradient = −1/5", difficulty=1, style="normal gradient",
  mis=[None, "took the reciprocal but not the negative", "took the negative but not the reciprocal", "used the tangent gradient"],
  source=SRC)

# 7
f = lambda x: x**2 - 2*x
opts = [(Fr(-1, 4), Fr(15, 4)), (-4, 15), (Fr(1, 4), Fr(9, 4)), (4, -9)]
q("Find the equation of the normal to y = x^2 − 2x at the point (3, 3)",
  fl(opts),
  checks=line_checks(f, 3, opts, normal=True),
  explain="Gradient is 2x − 2 = 4, so normal gradient is −1/4. y − 3 = −1/4(x − 3)", difficulty=3, style="normal equation",
  mis=[None, "negated the gradient but didn't take the reciprocal", "took the reciprocal but not the negative", "found the tangent instead"],
  source=SRC)

# 8
f = lambda x: 6 * x**0.5
opts = [(Fr(3, 2), 6), (6, -12), (Fr(1, 4), 11), (Fr(-2, 3), Fr(44, 3))]


def fl2(opts):
    def co(v):
        v = Fr(v)
        return str(v).replace("-", "−")
    out = []
    for m, c in opts:
        m, c = Fr(m), Fr(c)
        sg = "−" if m < 0 else ""
        a = abs(m)
        if a.denominator == 1:
            xs = sg + ("" if a == 1 else str(a)) + "x"
        else:
            xs = sg + ("" if a.numerator == 1 else str(a.numerator)) + "x/" + str(a.denominator)
        t = "y = " + xs
        if c != 0:
            t += (" − " if c < 0 else " + ") + str(abs(c))
        out.append(t)
    return out


q("Find the equation of the tangent to y = 6√x at the point where x = 4",
  fl2(opts),
  checks=line_checks(f, 4, opts),
  explain="dy/dx = 3/√x = 3/2 at x = 4, and y = 12. So y − 12 = 3/2(x − 4)", difficulty=3, style="rewrite first",
  mis=[None, "differentiated 6x^{1/2} as 3x^{1/2}: didn't reduce the power", "forgot the 6 when differentiating", "found the normal instead"],
  source=SRC)

# 9
f = lambda x: x**2 - 6*x
xa = solve(lambda x: d(f, x) - 2, -10, 10)
q("At which point is the tangent to y = x^2 − 6x parallel to the line y = 2x?",
  ["(4, −8)", "(4, 8)", "(2, −8)", "(−2, 16)"],
  checks=val_checks((xa, f(xa)), [(4, -8), (4, 8), (2, -8), (-2, 16)]),
  explain="Gradient 2: 2x − 6 = 2, so x = 4 and y = 16 − 24 = −8", difficulty=2, style="find the point",
  mis=[None, "put x = 4 into y = 2x for the y-coordinate", "solved 2x − 6 = 2 as x = 2", "solved 2x − 6 = 2 as 2x = −4"],
  source=SRC)

# 10
q("Sam finds the normal to y = x^2 at (2, 4). He says the tangent gradient is 4 so the normal gradient is 1/4. What did he forget?",
  ["The minus sign", "To square the 4", "To use the y-value", "To halve the 4"],
  checks=is_checks(0),
  reason="verbal: the normal gradient is −1/4; the 4 is correct (2x at x = 2), so the only slip is the missing minus",
  explain="Perpendicular gradients multiply to −1, so the normal gradient is −1/4", difficulty=2, style="spot the error",
  mis=[None, "thinks the gradient should be 16", "thinks the y-value is the gradient", "thinks the gradient should be 2"],
  source=SRC)

# 11
k11 = solve(lambda k: d(lambda t: t*t + k*t, 1) + 1, -50, 50)
q("The gradient of y = x^2 + kx is −1 at x = 1. Find k",
  ["−3", "3", "−1", "1"],
  checks=val_checks(k11, [-3, 3, -1, 1]),
  explain="dy/dx = 2x + k = 2 + k = −1, so k = −3", difficulty=2, style="find the unknown",
  mis=[None, "sign slip: 2 + k = −1 solved as k = 3", "ignored the x^2 term", "ignored the x^2 term and the sign"],
  source=SRC)

# 12
a12 = solve(lambda a: d(lambda t: t**3 + a*t, 2) - 7, -50, 50)
q("The curve y = x^3 + ax has gradient 7 at x = 2. Find a",
  ["−5", "5", "1", "4"],
  checks=val_checks(a12, [-5, 5, 1, 4]),
  explain="dy/dx = 3x^2 + a = 12 + a = 7, so a = −5", difficulty=2, style="find the unknown",
  mis=[None, "sign slip: 12 − 7", "differentiated x^3 as 3x: 6 + a = 7", "differentiated x^3 as 3: 3 + a = 7"],
  source=SRC)

# 13
f = lambda x: x**3 - 3*x
H = 10**9
opts13 = [(0, -2), (H, 1), (0, 0), (-2, 0)]
q("What is the equation of the tangent to y = x^3 − 3x at the point (1, −2)?",
  ["y = −2", "x = 1", "y = 0", "y = −2x"],
  checks=val_checks((d(f, 1), f(1) - d(f, 1)), opts13),
  explain="dy/dx = 3x^2 − 3 = 0 at x = 1, so the tangent is horizontal: y = −2", difficulty=1, style="horizontal tangent",
  mis=[None, "thinks zero gradient means a vertical line", "thinks zero gradient means the x-axis", "used the y-value as the gradient"],
  source=SRC)

# 14
f = lambda x: x**2
a14 = solve(lambda a: -1 / d(f, a) + 0.25, 0.5, 10)
q("The normal to y = x^2 at the point where x = a has gradient −1/4. Find a",
  ["2", "−1/8", "−2", "8"],
  checks=val_checks(a14, [2, -1/8, -2, 8]),
  explain="Tangent gradient is 4, so 2a = 4 and a = 2", difficulty=2, style="find x from the normal",
  mis=[None, "used the normal gradient as the tangent gradient: 2a = −1/4", "sign slip: tangent gradient −4", "doubled instead of halving: a = 2 × 4"],
  source=SRC)

# 15
f = lambda x: 4 / x
opts = [(-1, 4), (1, 0), (-2, 6), (-1, 2)]
q("Find the equation of the tangent to y = 4/x at the point (2, 2)",
  fl(opts),
  checks=line_checks(f, 2, opts),
  explain="y = 4x^{−1}, dy/dx = −4x^{−2} = −1 at x = 2. So y − 2 = −(x − 2)", difficulty=3, style="tangent equation",
  mis=[None, "found the normal instead", "differentiated 4x^{−1} as −4x^{−1}", "used the y-coordinate as the intercept c"],
  source=SRC)

# 16
f = lambda x: x**3 - 4*x**2 + 5*x - 2
opts = [(5, -2), (-2, 5), (5, 2), (5, 0)]
q("Find the equation of the tangent to y = x^3 − 4x^2 + 5x − 2 where it crosses the y-axis",
  fl(opts),
  checks=line_checks(f, 0, opts),
  explain="At x = 0, y = −2 and dy/dx = 5, so the tangent is y = 5x − 2", difficulty=2, style="tangent equation",
  mis=[None, "swapped the gradient and the intercept", "sign slip on the intercept", "assumed the line passes through the origin"],
  source=SRC)

# 17
f = lambda x: 1 / x
x17 = solve(lambda x: d(f, x) + 0.25, 0.1, 10)
q("For x > 0, at which x does y = 1/x have gradient −1/4?",
  ["x = 2", "x = 4", "x = 1/2", "x = 1/4"],
  checks=val_checks(x17, [2, 4, 0.5, 0.25]),
  explain="dy/dx = −1/x^2 = −1/4, so x^2 = 4 and x = 2 (x > 0)", difficulty=3, style="find x for a gradient",
  mis=[None, "forgot to square: x = 4", "inverted: x^2 = 1/4", "took x to be the gradient"],
  source=SRC)
