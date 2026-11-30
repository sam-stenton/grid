from bank import *
SECTION = "9.7"

sin, cos, tan, pi, sqrt, exp = math.sin, math.cos, math.tan, math.pi, math.sqrt, math.exp
SRC = "style of Pure Year 2 Ex 9G"
TS = [0.4, 0.9, 1.3, 1.8, 2.6]


def grad(x, y):
    """dy/dx for parametric x(t), y(t), computed numerically."""
    return lambda t: d(y, t) / d(x, t)


def tfc(x, y, opts, ts=TS):
    return fn_checks(grad(x, y), opts, ts)


def line_checks(x, y, t0, opts, normal=False):
    """opts are (m, c) for y = m x + c; right iff it is the tangent (or normal) at t = t0."""
    m = grad(x, y)(t0)
    if normal:
        m = -1 / m
    c = y(t0) - m * x(t0)
    return val_checks((m, c), opts, tol=1e-5)


x = lambda t: t * t + 3; y = lambda t: 4 * t
q("x = t^2 + 3, y = 4t; find dy/dx",
  ["2/t", "t/2", "8t", "4/t"],
  checks=tfc(x, y, [lambda t: 2 / t, lambda t: t / 2, lambda t: 8 * t, lambda t: 4 / t]),
  explain="dy/dt = 4 and dx/dt = 2t, so dy/dx = 4/(2t) = 2/t", difficulty=1, style="find dy/dx",
  mis=[None, "divided the wrong way round", "multiplied dy/dt by dx/dt", "differentiated t^2 as t"], source=SRC)

x = lambda t: 3 * t * t; y = lambda t: t ** 3 - t
q("x = 3t^2, y = t^3 − t; find dy/dx",
  ["(3t^2 − 1)/(6t)", "(6t)/(3t^2 − 1)", "(3t^2 − 1)/6", "(t^3 − t)/(3t^2)"],
  checks=tfc(x, y, [lambda t: (3 * t * t - 1) / (6 * t), lambda t: 6 * t / (3 * t * t - 1), lambda t: (3 * t * t - 1) / 6, lambda t: (t ** 3 - t) / (3 * t * t)]),
  explain="dy/dx = (dy/dt) ÷ (dx/dt) = (3t^2 − 1)/(6t)", difficulty=2, style="find dy/dx",
  mis=[None, "divided the wrong way round", "took dx/dt = 6 (lost the t)", "divided y by x instead of differentiating"], source=SRC)

x = lambda t: t ** 3; y = lambda t: 3 * t * t
q("x = t^3, y = 3t^2; find the gradient where t = −1",
  ["−2", "2", "−6", "−2/3"],
  checks=val_checks(grad(x, y)(-1), [-2, 2, -6, -2 / 3]),
  explain="dy/dx = 6t/(3t^2) = 2/t, which is −2 at t = −1", difficulty=1, style="gradient at t",
  mis=[None, "sign error with t = −1", "forgot to divide by dx/dt", "differentiated 3t^2 as 2t"], source=SRC)

x = lambda t: t * t + 2 * t; y = lambda t: t ** 3
q("x = t^2 + 2t, y = t^3; find the gradient at the point where t = 1",
  ["3/4", "4/3", "3/2", "3"],
  checks=val_checks(grad(x, y)(1), [3 / 4, 4 / 3, 3 / 2, 3]),
  explain="dy/dx = 3t^2/(2t + 2) = 3/4 at t = 1", difficulty=1, style="gradient at t",
  mis=[None, "divided the wrong way round", "differentiated t^2 + 2t as 2t", "forgot to divide by dx/dt"], source=SRC)

x = lambda t: 2 * cos(t); y = lambda t: 3 * sin(t)
q("x = 2 cos t, y = 3 sin t; find dy/dx when t = π/6",
  ["−3√3/2", "3√3/2", "−2√3/9", "−√3/2"],
  checks=val_checks(grad(x, y)(pi / 6), [-3 * sqrt(3) / 2, 3 * sqrt(3) / 2, -2 * sqrt(3) / 9, -sqrt(3) / 2]),
  explain="dy/dx = (3 cos t)/(−2 sin t) = −(3/2) cot t, and cot (π/6) = √3", difficulty=2, style="gradient at t",
  mis=[None, "lost the minus sign from d(cos t)", "divided the wrong way round", "swapped sin and cos"], source=SRC)

x = lambda t: t * t; y = lambda t: 2 * t
q("x = t^2, y = 2t; find the equation of the tangent where t = 2",
  ["y = x/2 + 2", "y = 2x − 4", "y = −2x + 12", "y = x/2 + 3"],
  checks=line_checks(x, y, 2, [(0.5, 2), (2, -4), (-2, 12), (0.5, 3)]),
  explain="Point (4, 4); dy/dx = 2/(2t) = 1/2, so y − 4 = (x − 4)/2", difficulty=2, style="tangent",
  mis=[None, "divided the wrong way round (gradient 2)", "used the normal gradient (−2)", "used (t, y) = (2, 4) as the point"], source=SRC)

x = lambda t: 2 * t; y = lambda t: t * t
q("x = 2t, y = t^2; find the equation of the normal where t = 2",
  ["y = −x/2 + 6", "y = 2x − 4", "y = −2x + 12", "y = x/2 + 2"],
  checks=line_checks(x, y, 2, [(-0.5, 6), (2, -4), (-2, 12), (0.5, 2)], normal=True),
  explain="Point (4, 4); tangent gradient t = 2, so the normal has gradient −1/2", difficulty=3, style="normal",
  mis=[None, "gave the tangent instead", "negated but didn't take the reciprocal", "took the reciprocal but didn't negate"], source=SRC)

x = lambda t: 2 * sin(t); y = lambda t: 4 * cos(t)
q("x = 2 sin θ, y = 4 cos θ; find the gradient of the normal at θ = π/3",
  ["√3/6", "2√3", "−√3/6", "−2√3"],
  checks=val_checks(-1 / grad(x, y)(pi / 3), [sqrt(3) / 6, 2 * sqrt(3), -sqrt(3) / 6, -2 * sqrt(3)]),
  explain="Tangent gradient = (−4 sin θ) ÷ (2 cos θ) = −2√3, so the normal is 1/(2√3) = √3/6", difficulty=2, style="normal",
  mis=[None, "negated but didn't take the reciprocal", "took the reciprocal but didn't negate", "gave the tangent gradient"], source=SRC)

x = lambda t: 2 * t; y = lambda t: 4 / t
q("x = 2t, y = 4/t; find dy/dx",
  ["−2/t^2", "2/t^2", "−8/t^2", "−t^2/2"],
  checks=tfc(x, y, [lambda t: -2 / t ** 2, lambda t: 2 / t ** 2, lambda t: -8 / t ** 2, lambda t: -t * t / 2]),
  explain="dy/dt = −4/t^2 and dx/dt = 2, so dy/dx = −2/t^2", difficulty=2, style="find dy/dx",
  mis=[None, "differentiated 4/t as 4/t^2 (lost the minus)", "multiplied by dx/dt instead of dividing", "divided the wrong way round"], source=SRC)

# spot the error
x = lambda t: 4 * t; y = lambda t: t * t + 1
q("x = 4t, y = t^2 + 1. A student writes dy/dx = 4/(2t). What should it be?",
  ["t/2", "t", "2t", "8t"],
  checks=tfc(x, y, [lambda t: t / 2, lambda t: t, lambda t: 2 * t, lambda t: 8 * t]),
  explain="dy/dx = (dy/dt)/(dx/dt) = 2t/4 = t/2; it was divided the wrong way round", difficulty=1, style="spot the error",
  mis=[None, "divided by 2 instead of 4", "forgot to divide by dx/dt", "multiplied instead of dividing"], source=SRC)

# reverse
x = lambda t: t * t
q("x = t^2, y = at^3, dy/dx = 9t; find a",
  ["6", "3", "18", "27/2"],
  checks=[lambda a=a: same(grad(lambda t: t * t, lambda t: a * t ** 3), lambda t: 9 * t, TS) for a in [6, 3, 18, 27 / 2]],
  explain="dy/dx = 3at^2/(2t) = 3at/2, so 3a/2 = 9 and a = 6", difficulty=3, style="reverse",
  mis=[None, "ignored the 2 from dx/dt", "forgot the 3 from differentiating t^3", "inverted the rearrangement"], source=SRC)

x = lambda t: t * t - 4 * t; y = lambda t: t ** 3
q("x = t^2 − 4t, y = t^3; at which t is the tangent vertical?",
  ["t = 2", "t = 0", "t = 4", "t = −2"],
  checks=[lambda v=v, x=x, y=y: abs(d(x, v)) < 1e-6 and abs(d(y, v)) > 1e-3 for v in [2, 0, 4, -2]],
  explain="Vertical when dx/dt = 2t − 4 = 0 (and dy/dt ≠ 0), so t = 2", difficulty=2, style="interpret",
  mis=[None, "set dy/dt = 0 (horizontal tangent)", "solved x = 0 instead", "sign slip solving 2t − 4 = 0"], source=SRC)

x = lambda t: t + 1; y = lambda t: t * t
q("x = t + 1, y = t^2; find the gradient at the point (3, 4)",
  ["4", "6", "8", "2"],
  checks=val_checks(grad(x, y)(2), [4, 6, 8, 2]),
  explain="The point (3, 4) is t = 2; dy/dx = 2t = 4", difficulty=1, style="gradient at t",
  mis=[None, "put x = 3 in place of t", "put y = 4 in place of t, doubled", "used t = 1"], source=SRC)

x = lambda t: exp(2 * t); y = lambda t: exp(3 * t)
q("x = e^{2t}, y = e^{3t}; find dy/dx",
  ["(3/2) e^t", "(2/3) e^t", "(3/2) e^{5t}", "(3/2) e^{3t}"],
  checks=tfc(x, y, [lambda t: 1.5 * exp(t), lambda t: exp(t) / 1.5, lambda t: 1.5 * exp(5 * t), lambda t: 1.5 * exp(3 * t)]),
  explain="dy/dx = 3e^{3t}/(2e^{2t}) = (3/2) e^t", difficulty=2, style="find dy/dx",
  mis=[None, "divided the wrong way round", "added the powers instead of subtracting", "forgot to divide by e^{2t}"], source=SRC)

x = lambda t: tan(t); y = lambda t: 1 / cos(t)
q("x = tan t, y = sec t; find dy/dx",
  ["sin t", "cosec t", "cos t", "sec t tan t"],
  checks=tfc(x, y, [lambda t: sin(t), lambda t: 1 / sin(t), lambda t: cos(t), lambda t: tan(t) / cos(t)], [0.3, 0.6, 0.9, 1.1, 1.3]),
  explain="dy/dx = sec t tan t / sec^2 t = tan t / sec t = sin t", difficulty=3, style="find dy/dx",
  mis=[None, "divided the wrong way round", "simplified tan t / sec t as cos t", "forgot to divide by dx/dt"], source=SRC)

x = lambda t: t - 1 / t; y = lambda t: t + 1 / t
q("x = t − 1/t, y = t + 1/t; find dy/dx",
  ["(t^2 − 1)/(t^2 + 1)", "(t^2 + 1)/(t^2 − 1)", "(t − 1)/(t + 1)", "1"],
  checks=tfc(x, y, [lambda t: (t * t - 1) / (t * t + 1), lambda t: (t * t + 1) / (t * t - 1), lambda t: (t - 1) / (t + 1), lambda t: 1]),
  explain="dy/dt = 1 − 1/t^2 and dx/dt = 1 + 1/t^2; multiply top and bottom by t^2", difficulty=3, style="find dy/dx",
  mis=[None, "divided the wrong way round", "differentiated 1/t as −1/t", "differentiated 1/t as +1/t^2"], source=SRC)

x = lambda t: t * t + 1; y = lambda t: t ** 3 - 12 * t
q("x = t^2 + 1, y = t^3 − 12t; at which values of t is the tangent horizontal?",
  ["t = ±2", "t = 0", "t = 2", "t = 0, ±2√3"],
  checks=val_checks({-2, 2}, [{-2, 2}, {0}, {2}, {0, 2 * sqrt(3), -2 * sqrt(3)}]),
  explain="Horizontal when dy/dt = 3t^2 − 12 = 0, so t = ±2", difficulty=2, style="interpret",
  mis=[None, "set dx/dt = 0 (vertical tangent)", "lost the negative root", "set y = 0 instead of dy/dt"], source=SRC)

q("At t = 1, dy/dt = 0 and dx/dt = 3 on a parametric curve. What does this tell you?",
  ["The tangent is horizontal", "The tangent is vertical", "The gradient is 3", "The gradient is undefined"],
  checks=is_checks(0),
  explain="dy/dx = 0/3 = 0, so the tangent is horizontal", difficulty=1, style="interpret",
  mis=[None, "mixed up horizontal and vertical", "quoted dx/dt as the gradient", "thought a zero in the numerator makes it undefined"],
  reason="dy/dx = (dy/dt)/(dx/dt) = 0/3 = 0, a horizontal tangent; the other options are the standard mix-ups.", source=SRC)
