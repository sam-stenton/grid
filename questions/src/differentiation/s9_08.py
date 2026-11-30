from bank import *
SECTION = "9.8"

sin, cos, exp, log, sqrt = math.sin, math.cos, math.exp, math.log, math.sqrt
SRC = "style of Pure Year 2 Ex 9H"

# a test function y(x) standing in for "y is a function of x" when checking term-by-term derivatives
G = lambda x: x * x + x + 1
DG = lambda x: d(G, x)


def term(f, opts):
    """f(x, y) is the term; options are functions of (x, y, p) with p = dy/dx. Right iff equal to d/dx f(x, G(x))."""
    truth = lambda x: d(lambda t: f(t, G(t)), x)
    return fn_checks(truth, [lambda x, o=o: o(x, G(x), DG(x)) for o in opts])


def slope(F, x, y, h=1e-6):
    """dy/dx on the curve F(x, y) = const, from the implicit function theorem with numerical partials."""
    Fx = (F(x + h, y) - F(x - h, y)) / (2 * h)
    Fy = (F(x, y + h) - F(x, y - h)) / (2 * h)
    return -Fx / Fy


def on_curve(F, c, xs, y0):
    """Points (x, y) with F(x, y) = c, solving for y by Newton from the guess y0."""
    pts = []
    for x in xs:
        y = y0
        for _ in range(60):
            g = F(x, y) - c
            dg = (F(x, y + 1e-6) - F(x, y - 1e-6)) / 2e-6
            y -= g / dg
        assert abs(F(x, y) - c) < 1e-9, (x, y)
        pts.append((x, y))
    return pts


def imp_checks(F, c, xs, y0, opts):
    """opts are functions (x, y) -> dy/dx; right iff equal to the implicit slope at points on the curve F = c."""
    pts = on_curve(F, c, xs, y0)
    return [lambda o=o: all(close(o(x, y), slope(F, x, y), 1e-5) for x, y in pts) for o in opts]


# ---------- differentiating single terms
q("Differentiate y^3 with respect to x",
  ["3y^2 dy/dx", "3y^2", "3y^2 dx/dy", "y^3 dy/dx"],
  checks=term(lambda x, y: y ** 3, [lambda x, y, p: 3 * y * y * p, lambda x, y, p: 3 * y * y, lambda x, y, p: 3 * y * y / p, lambda x, y, p: y ** 3 * p]),
  explain="Chain rule: d/dx (y^3) = 3y^2 × dy/dx", difficulty=1, style="differentiate a term",
  mis=[None, "forgot the dy/dx", "used dx/dy instead of dy/dx", "didn't reduce the power"], source=SRC)

q("Differentiate xy with respect to x",
  ["x dy/dx + y", "y", "x dy/dx", "x + y"],
  checks=term(lambda x, y: x * y, [lambda x, y, p: x * p + y, lambda x, y, p: y, lambda x, y, p: x * p, lambda x, y, p: x + y]),
  explain="Product rule: x × dy/dx + y × 1", difficulty=1, style="differentiate a term",
  mis=[None, "treated y as a constant", "forgot the product rule term y", "lost dy/dx"], source=SRC)

q("Differentiate sin y with respect to x",
  ["cos y dy/dx", "cos y", "−cos y dy/dx", "sin y dy/dx"],
  checks=term(lambda x, y: sin(y), [lambda x, y, p: cos(y) * p, lambda x, y, p: cos(y), lambda x, y, p: -cos(y) * p, lambda x, y, p: sin(y) * p]),
  explain="Chain rule: d/dx (sin y) = cos y × dy/dx", difficulty=1, style="differentiate a term",
  mis=[None, "forgot the dy/dx", "sign error (derivative of cos)", "didn't differentiate sin"], source=SRC)

q("Differentiate e^{3y} with respect to x",
  ["3e^{3y} dy/dx", "3e^{3y}", "e^{3y} dy/dx", "3y e^{3y} dy/dx"],
  checks=term(lambda x, y: exp(3 * y), [lambda x, y, p: 3 * exp(3 * y) * p, lambda x, y, p: 3 * exp(3 * y), lambda x, y, p: exp(3 * y) * p, lambda x, y, p: 3 * y * exp(3 * y) * p]),
  explain="Chain rule: 3e^{3y} × dy/dx", difficulty=2, style="differentiate a term",
  mis=[None, "forgot the dy/dx", "forgot the factor 3", "multiplied by y as well"], source=SRC)

q("Differentiate x^2y with respect to x",
  ["x^2 dy/dx + 2xy", "2x dy/dx", "x^2 dy/dx + 2x", "2xy dy/dx"],
  checks=term(lambda x, y: x * x * y, [lambda x, y, p: x * x * p + 2 * x * y, lambda x, y, p: 2 * x * p, lambda x, y, p: x * x * p + 2 * x, lambda x, y, p: 2 * x * y * p]),
  explain="Product rule: x^2 × dy/dx + y × 2x", difficulty=2, style="differentiate a term",
  mis=[None, "differentiated both factors in one go", "wrote 1 for y in the second term", "put dy/dx on every term"], source=SRC)

# ---------- dy/dx in terms of x and y
F = lambda x, y: x * x + y * y
q("x^2 + y^2 = 25. Find dy/dx",
  ["−x/y", "x/y", "−y/x", "−x/(2y)"],
  checks=imp_checks(F, 25, [3, 4, -3, -4.5, 1.2], 2, [lambda x, y: -x / y, lambda x, y: x / y, lambda x, y: -y / x, lambda x, y: -x / (2 * y)]),
  explain="2x + 2y dy/dx = 0, so dy/dx = −x/y", difficulty=1, style="find dy/dx",
  mis=[None, "sign error when rearranging", "inverted the fraction", "kept a 2 on the y only"], source=SRC)

F = lambda x, y: y * y - 4 * x
q("y^2 = 4x. Find dy/dx",
  ["2/y", "4/y", "y/2", "2y"],
  checks=imp_checks(F, 0, [1, 2, 0.5, 4], 1.5, [lambda x, y: 2 / y, lambda x, y: 4 / y, lambda x, y: y / 2, lambda x, y: 2 * y]),
  explain="2y dy/dx = 4, so dy/dx = 2/y", difficulty=1, style="find dy/dx",
  mis=[None, "forgot the 2 from differentiating y^2", "inverted the fraction", "forgot to divide by 2y"], source=SRC)

F = lambda x, y: x * x + y ** 3
q("x^2 + y^3 = 10. Find dy/dx",
  ["−2x/(3y^2)", "2x/(3y^2)", "−2x/(3y)", "−3y^2/(2x)"],
  checks=imp_checks(F, 10, [1, 1.5, -1, 0.5], 2, [lambda x, y: -2 * x / (3 * y * y), lambda x, y: 2 * x / (3 * y * y), lambda x, y: -2 * x / (3 * y), lambda x, y: -3 * y * y / (2 * x)]),
  explain="2x + 3y^2 dy/dx = 0, so dy/dx = −2x/(3y^2)", difficulty=2, style="find dy/dx",
  mis=[None, "sign error when rearranging", "didn't reduce the power of y", "inverted the fraction"], source=SRC)

F = lambda x, y: x * x + x * y + y * y
q("x^2 + xy + y^2 = 7. Find dy/dx",
  ["−(2x + y)/(x + 2y)", "(2x + y)/(x + 2y)", "−(2x + y)/(2y)", "−(2x + y)/(x + y)"],
  checks=imp_checks(F, 7, [1, 1.5, 0.5, -1, 2], 1.5, [lambda x, y: -(2 * x + y) / (x + 2 * y), lambda x, y: (2 * x + y) / (x + 2 * y), lambda x, y: -(2 * x + y) / (2 * y), lambda x, y: -(2 * x + y) / (x + y)]),
  explain="2x + x dy/dx + y + 2y dy/dx = 0; collect the dy/dx terms and divide", difficulty=3, style="find dy/dx",
  mis=[None, "sign error when rearranging", "differentiated xy as y", "differentiated y^2 as y dy/dx"], source=SRC)

F = lambda x, y: x * exp(y)
q("x e^y = 5. Find dy/dx",
  ["−1/x", "−e^y/x", "−1/(x e^y)", "1/x"],
  checks=imp_checks(F, 5, [1, 2, 3.5, 0.7], 1.0, [lambda x, y: -1 / x, lambda x, y: -exp(y) / x, lambda x, y: -1 / (x * exp(y)), lambda x, y: 1 / x]),
  explain="e^y + x e^y dy/dx = 0, so dy/dx = −e^y/(x e^y) = −1/x", difficulty=3, style="find dy/dx",
  mis=[None, "didn't cancel e^y (and kept it upstairs)", "forgot the product rule term e^y", "sign error when rearranging"], source=SRC)

F = lambda x, y: x + sin(y) - y
q("x + sin y = y. Find dy/dx",
  ["1/(1 − cos y)", "1/(1 + cos y)", "1/(1 − sin y)", "1/(cos y − 1)"],
  checks=imp_checks(F, 0, [0.3, 0.8, 1.4, -0.6], 1.0, [lambda x, y: 1 / (1 - cos(y)), lambda x, y: 1 / (1 + cos(y)), lambda x, y: 1 / (1 - sin(y)), lambda x, y: 1 / (cos(y) - 1)]),
  explain="1 + cos y dy/dx = dy/dx, so dy/dx (1 − cos y) = 1", difficulty=3, style="find dy/dx",
  mis=[None, "differentiated sin y as −cos y", "differentiated sin y as sin y", "sign error when rearranging"], source=SRC)

F = lambda x, y: x * y * y
q("xy^2 = 18. Find the gradient at (2, 3)",
  ["−3/4", "3/4", "−3/2", "−4/3"],
  checks=val_checks(slope(F, 2, 3), [-3 / 4, 3 / 4, -3 / 2, -4 / 3]),
  explain="y^2 + 2xy dy/dx = 0, so dy/dx = −y/(2x) = −3/4", difficulty=2, style="gradient at a point",
  mis=[None, "sign error when rearranging", "forgot the 2 from differentiating y^2", "inverted the fraction"], source=SRC)

F = lambda x, y: x * x + y * y
q("x^2 + y^2 = 25. Find dy/dx at the point (4, −3)",
  ["4/3", "−4/3", "3/4", "8/3"],
  checks=val_checks(slope(F, 4, -3), [4 / 3, -4 / 3, 3 / 4, 8 / 3]),
  explain="dy/dx = −x/y = −4/(−3) = 4/3", difficulty=1, style="gradient at a point",
  mis=[None, "sign slip with the negative y", "inverted the fraction", "kept a 2 on the x only"], source=SRC)

F = lambda x, y: x * x + 3 * x * y
q("x^2 + 3xy = 10. Find dy/dx at the point (1, 3)",
  ["−11/3", "11/3", "−2/3", "−11"],
  checks=val_checks(slope(F, 1, 3), [-11 / 3, 11 / 3, -2 / 3, -11]),
  explain="2x + 3x dy/dx + 3y = 0; at (1, 3): 2 + 3 dy/dx + 9 = 0", difficulty=2, style="gradient at a point",
  mis=[None, "sign error", "forgot the 3y term of the product rule", "forgot to divide by 3x"], source=SRC)

# ---------- spot the error
q("2x + 2y dy/dx = 6. A student writes dy/dx = 6 − 2x − 2y. What is dy/dx?",
  ["(6 − 2x)/(2y)", "6 − (2x)/(2y)", "6/(2y) − 2x", "(6 − 2x)/y"],
  checks=[lambda o=o: all(close(o(x, y), (6 - 2 * x) / (2 * y)) for x, y in [(1, 2), (2, 0.5), (-1, 3)]) for o in
          [lambda x, y: (6 - 2 * x) / (2 * y), lambda x, y: 6 - 2 * x / (2 * y), lambda x, y: 6 / (2 * y) - 2 * x, lambda x, y: (6 - 2 * x) / y]],
  explain="Subtract 2x, then divide the whole of the right side by 2y", difficulty=2, style="spot the error",
  mis=[None, "divided only the 2x by 2y", "divided only the 6 by 2y", "forgot to divide by 2"], source=SRC)

# ---------- tangents
def tangent_kind(F, c, var, val, kind, rng=(-12, 12)):
    """True iff the line var = val meets F = c, and the tangent is `kind` ('h' or 'v') at every such point."""
    pts, n = [], 4000
    xs = [rng[0] + (rng[1] - rng[0]) * i / n for i in range(n + 1)]
    G_ = (lambda u: F(val, u) - c) if var == "x" else (lambda u: F(u, val) - c)
    for a, b in zip(xs, xs[1:]):
        if G_(a) * G_(b) < 0:
            for _ in range(60):
                m = (a + b) / 2
                if G_(a) * G_(m) <= 0: b = m
                else: a = m
            pts.append((val, a) if var == "x" else (a, val))
    if not pts:
        return False
    h = 1e-6
    for x, y in pts:
        Fx = (F(x + h, y) - F(x - h, y)) / (2 * h); Fy = (F(x, y + h) - F(x, y - h)) / (2 * h)
        if (kind == "h" and abs(Fx) > 1e-5) or (kind == "v" and abs(Fy) > 1e-5):
            return False
    return True


F = lambda x, y: x * x + y * y - 4 * x + 2 * y
q("x^2 + y^2 − 4x + 2y = 20, dy/dx = (2 − x)/(y + 1). Where is the tangent horizontal?",
  ["x = 2", "y = −1", "x = −2", "y = 1"],
  checks=[lambda v=v, F=F: tangent_kind(F, 20, v[0], v[1], "h") for v in [("x", 2), ("y", -1), ("x", -2), ("y", 1)]],
  explain="dy/dx = 0 when the numerator 2 − x = 0, so x = 2", difficulty=2, style="interpret",
  mis=[None, "used the denominator (that is a vertical tangent)", "sign slip solving 2 − x = 0", "sign slip solving y + 1 = 0"], source=SRC)

F = lambda x, y: 3 * x * x + (y - 2) ** 2
q("3x^2 + (y − 2)^2 = 12, dy/dx = −3x/(y − 2). Where is the tangent vertical?",
  ["y = 2", "x = 0", "y = −2", "x = 3"],
  checks=[lambda v=v, F=F: tangent_kind(F, 12, v[0], v[1], "v") for v in [("y", 2), ("x", 0), ("y", -2), ("x", 3)]],
  explain="The gradient is undefined when the denominator y − 2 = 0, so y = 2", difficulty=2, style="interpret",
  mis=[None, "used the numerator (that is a horizontal tangent)", "sign slip solving y − 2 = 0", "mixed up the numerator and the coefficient 3"], source=SRC)

# ---------- reverse: which curve
q("Which curve has dy/dx = −2x/(3y)?",
  ["2x^2 + 3y^2 = 10", "3x^2 + 2y^2 = 10", "x^2 + 3y^2 = 10", "2x^2 − 3y^2 = 10"],
  checks=[lambda Fo=Fo, c=c, xs=xs, y0=y0: all(close(slope(Fo, x, y), -2 * x / (3 * y), 1e-5) for x, y in on_curve(Fo, c, xs, y0))
          for Fo, c, xs, y0 in [(lambda x, y: 2 * x * x + 3 * y * y, 10, [0.5, 1, 1.5, 2], 1.0),
                                (lambda x, y: 3 * x * x + 2 * y * y, 10, [0.5, 1, 1.5, 1.8], 1.0),
                                (lambda x, y: x * x + 3 * y * y, 10, [0.5, 1, 1.5, 2], 1.0),
                                (lambda x, y: 2 * x * x - 3 * y * y, 10, [2.5, 3, 3.5, 4], 1.0)]],
  explain="Differentiating 2x^2 + 3y^2 = 10 gives 4x + 6y dy/dx = 0, so dy/dx = −2x/(3y)", difficulty=3, style="reverse",
  mis=[None, "swapped the coefficients", "used x^2 + 3y^2 (gives −x/(3y))", "sign error (gives +2x/(3y))"], source=SRC)
