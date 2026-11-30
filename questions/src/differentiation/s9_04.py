from bank import *
SECTION = "9.4"
exp, ln, sin, cos, sqrt, pi = math.exp, math.log, math.sin, math.cos, math.sqrt, math.pi
SRC = "style of Pure Year 2 Ex 9D"


def D(text, f, opts, explain, diff, style, mis, xs=XS, **kw):
    q(text, [o[0] for o in opts], fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs), explain, diff, style, mis,
      source=SRC, **kw)


D("Differentiate y = x^2 sin x", lambda x: x ** 2 * sin(x),
  [("2x sin x + x^2 cos x", lambda x: 2 * x * sin(x) + x ** 2 * cos(x)), ("2x cos x", lambda x: 2 * x * cos(x)),
   ("2x sin x − x^2 cos x", lambda x: 2 * x * sin(x) - x ** 2 * cos(x)), ("x^2 cos x", lambda x: x ** 2 * cos(x))],
  "Product rule: u'v + uv' with u = x^2 and v = sin x", 1, "polynomial × trig",
  [None, "multiplied the two derivatives", "subtracted instead of adding the two terms", "only differentiated sin x"], xs=XS_ALL)

D("Differentiate y = x^3 e^x", lambda x: x ** 3 * exp(x),
  [("x^2(x + 3)e^x", lambda x: x ** 2 * (x + 3) * exp(x)), ("3x^2 e^x", lambda x: 3 * x ** 2 * exp(x)),
   ("x^2(x − 3)e^x", lambda x: x ** 2 * (x - 3) * exp(x)), ("4x^3 e^x", lambda x: 4 * x ** 3 * exp(x))],
  "3x^2 e^x + x^3 e^x = x^2(x + 3)e^x", 1, "polynomial × exp or ln",
  [None, "multiplied the two derivatives", "sign error when combining the two terms", "used the power rule on the whole product"], xs=XS_ALL)

D("Differentiate y = x ln x", lambda x: x * ln(x),
  [("ln x + 1", lambda x: ln(x) + 1), ("1/x", lambda x: 1 / x), ("ln x", lambda x: ln(x)), ("ln x + x", lambda x: ln(x) + x)],
  "u'v + uv' = 1 × ln x + x × (1/x) = ln x + 1", 1, "polynomial × exp or ln",
  [None, "multiplied the two derivatives: 1 × 1/x", "dropped the second term", "left x instead of x × (1/x) = 1"])

D("Differentiate y = x cos x", lambda x: x * cos(x),
  [("cos x − x sin x", lambda x: cos(x) - x * sin(x)), ("cos x + x sin x", lambda x: cos(x) + x * sin(x)), ("−sin x", lambda x: -sin(x)), ("−x sin x", lambda x: -x * sin(x))],
  "u'v + uv' = cos x + x(−sin x)", 1, "polynomial × trig",
  [None, "sign error: d/dx(cos x) = sin x", "multiplied the two derivatives: 1 × (−sin x)", "dropped u'v"], xs=XS_ALL)

f = lambda x: (x + 2) * exp(x)
q("Find the gradient of y = (x + 2)e^x at x = 0.", ["3", "1", "2", "4"],
  checks=val_checks(d(f, 0), [3, 1, 2, 4]),
  explain="dy/dx = e^x + (x + 2)e^x, which is 1 + 2 = 3 at x = 0", difficulty=1, style="value at a point",
  mis=[None, "multiplied the derivatives: 1 × 1", "dropped the eˣ term", "counted (x + 2) twice"], source=SRC)

D("Differentiate y = (x + 1)(x^2 − 3)", lambda x: (x + 1) * (x ** 2 - 3),
  [("3x^2 + 2x − 3", lambda x: 3 * x ** 2 + 2 * x - 3), ("2x", lambda x: 2 * x), ("3x^2 − 3", lambda x: 3 * x ** 2 - 3), ("3x^2 − 2x − 3", lambda x: 3 * x ** 2 - 2 * x - 3)],
  "(1)(x^2 − 3) + (x + 1)(2x) = 3x^2 + 2x − 3", 1, "product of polynomials",
  [None, "multiplied the two derivatives: 1 × 2x", "dropped the 2x term when expanding", "sign error when combining the terms"], xs=XS_ALL)

D("Differentiate y = √x × sin x", lambda x: sqrt(x) * sin(x),
  [("(sin x)/(2√x) + √x cos x", lambda x: sin(x) / (2 * sqrt(x)) + sqrt(x) * cos(x)), ("(cos x)/(2√x)", lambda x: cos(x) / (2 * sqrt(x))),
   ("(sin x)/(2√x) − √x cos x", lambda x: sin(x) / (2 * sqrt(x)) - sqrt(x) * cos(x)), ("(sin x)/√x + √x cos x", lambda x: sin(x) / sqrt(x) + sqrt(x) * cos(x))],
  "u = x^{1/2} so u' = 1/(2√x); then u'v + uv'", 2, "product with a root",
  [None, "multiplied the two derivatives", "subtracted instead of adding", "differentiated √x as 1/√x"])

f = lambda x: x * exp(x)
q("Find the gradient of y = x e^x at x = 1.", ["2e", "e", "e + 1", "e^2"],
  checks=val_checks(d(f, 1), [2 * math.e, math.e, math.e + 1, math.e ** 2]),
  explain="dy/dx = e^x + x e^x = (1 + x)e^x, which is 2e at x = 1", difficulty=2, style="value at a point",
  mis=[None, "multiplied the derivatives: 1 × e", "added 1 to e instead of multiplying by (1 + x)", "squared eˣ"], source=SRC)

f = lambda x: x ** 2 * cos(x)
q("Given f(x) = x^2 cos x, find the exact value of f'(π).", ["−2π", "2π", "0", "−π^2"],
  checks=val_checks(d(f, pi), [-2 * pi, 2 * pi, 0, -pi ** 2]),
  explain="f'(x) = 2x cos x − x^2 sin x; at π: 2π(−1) − 0 = −2π", difficulty=2, style="value at a point",
  mis=[None, "used cos π = 1", "multiplied the derivatives: 2π × (−sin π) = 0", "evaluated f(π), not f'(π)"], source=SRC)

f = lambda x: x ** 2 * ln(x)
q("Find the gradient of y = x^2 ln x at x = 1.", ["1", "0", "2", "−1"],
  checks=val_checks(d(f, 1), [1, 0, 2, -1]),
  explain="dy/dx = 2x ln x + x^2 × (1/x) = 2x ln x + x, which is 0 + 1 = 1", difficulty=2, style="value at a point",
  mis=[None, "dropped the x² × (1/x) term", "multiplied the derivatives: 2x × 1/x", "sign error: 2x ln x − x"], source=SRC)

q("Which is the derivative of y = x sin x?", ["sin x + x cos x", "cos x", "sin x − x cos x", "x cos x"],
  checks=fn_checks(lambda x: d(lambda t: t * sin(t), x), [lambda x: sin(x) + x * cos(x), lambda x: cos(x), lambda x: sin(x) - x * cos(x), lambda x: x * cos(x)], xs=XS_ALL),
  explain="u'v + uv' = 1 × sin x + x × cos x", difficulty=2, style="which expression is the derivative",
  mis=[None, "multiplied the two derivatives: 1 × cos x", "subtracted instead of adding the two terms", "dropped u'v"], source=SRC)

q("y = x^2 e^x and dy/dx = (x^2 + kx)e^{x}. Find k.", ["2", "1", "3", "0"],
  checks=fn_checks(lambda x: d(lambda t: t ** 2 * exp(t), x), [lambda x, k=k: (x ** 2 + k * x) * exp(x) for k in (2, 1, 3, 0)], xs=XS_ALL),
  explain="dy/dx = 2x e^x + x^2 e^x, so k = 2", difficulty=3, style="find the unknown",
  mis=[None, "lost the factor 2 from d/dx(x²)", "added the powers 2 + 1", "dropped the 2x eˣ term"], source=SRC)

q("Mia says d/dx(x^2 e^x) = 2x e^x. What is the correct derivative?", ["(x^2 + 2x)e^x", "(x^2 − 2x)e^x", "2x^2 e^x", "x^2 e^x"],
  checks=fn_checks(lambda x: d(lambda t: t ** 2 * exp(t), x), [lambda x: (x ** 2 + 2 * x) * exp(x), lambda x: (x ** 2 - 2 * x) * exp(x), lambda x: 2 * x ** 2 * exp(x), lambda x: x ** 2 * exp(x)], xs=XS_ALL),
  explain="Mia only multiplied the derivatives; u'v + uv' = 2x e^x + x^2 e^x", difficulty=2, style="spot the error",
  mis=[None, "sign error when combining the two terms", "multiplied the two terms' coefficients: 2x × x eˣ", "kept only uv'"], source=SRC)

f = lambda x: x * sin(x)
q("Find d²y/dx² when y = x sin x", ["2cos x − x sin x", "2cos x + x sin x", "−x sin x", "cos x − x sin x"],
  checks=fn_checks(lambda x: d2(f, x), [lambda x: 2 * cos(x) - x * sin(x), lambda x: 2 * cos(x) + x * sin(x), lambda x: -x * sin(x), lambda x: cos(x) - x * sin(x)], xs=XS),
  explain="dy/dx = sin x + x cos x; again: cos x + (cos x − x sin x)", difficulty=2, style="second derivative",
  mis=[None, "sign error on the x sin x term", "dropped the cos x terms", "only counted one of the two cos x terms"], source=SRC)

q("y = x e^x has a stationary point. At which x?", ["x = −1", "x = 0", "x = 1", "x = −1/e"],
  checks=val_checks(0, [d(lambda t: t * exp(t), v) for v in (-1, 0, 1, -1 / math.e)]),
  explain="dy/dx = (x + 1)e^x = 0 only when x = −1, since e^x is never 0", difficulty=2, style="where is the gradient",
  mis=[None, "took x = 0 from the factor x in y", "sign error: solved x − 1 = 0", "used y at x = −1 instead of x"], source=SRC)

D("Differentiate y = x e^{2x}", lambda x: x * exp(2 * x),
  [("(1 + 2x)e^{2x}", lambda x: (1 + 2 * x) * exp(2 * x)), ("(1 + x)e^{2x}", lambda x: (1 + x) * exp(2 * x)), ("2e^{2x}", lambda x: 2 * exp(2 * x)), ("(1 − 2x)e^{2x}", lambda x: (1 - 2 * x) * exp(2 * x))],
  "e^{2x} + x × 2e^{2x} = (1 + 2x)e^{2x}", 3, "with the chain rule",
  [None, "forgot the factor 2 from d/dx(e^(2x))", "multiplied the derivatives: 1 × 2e²ˣ", "sign error when combining"], xs=XS_ALL)

D("Differentiate y = x^2 sin 3x", lambda x: x ** 2 * sin(3 * x),
  [("2x sin 3x + 3x^2 cos 3x", lambda x: 2 * x * sin(3 * x) + 3 * x ** 2 * cos(3 * x)), ("2x sin 3x + x^2 cos 3x", lambda x: 2 * x * sin(3 * x) + x ** 2 * cos(3 * x)),
   ("2x sin 3x − 3x^2 cos 3x", lambda x: 2 * x * sin(3 * x) - 3 * x ** 2 * cos(3 * x)), ("6x cos 3x", lambda x: 6 * x * cos(3 * x))],
  "u'v + uv' = 2x sin 3x + x^2 × 3cos 3x", 3, "with the chain rule",
  [None, "forgot the factor 3 from d/dx(sin 3x)", "sign error when combining", "multiplied the two derivatives"], xs=XS_ALL)

D("Differentiate y = e^x cos x", lambda x: exp(x) * cos(x),
  [("e^x(cos x − sin x)", lambda x: exp(x) * (cos(x) - sin(x))), ("e^x(cos x + sin x)", lambda x: exp(x) * (cos(x) + sin(x))), ("−e^x sin x", lambda x: -exp(x) * sin(x)), ("e^x(sin x − cos x)", lambda x: exp(x) * (sin(x) - cos(x)))],
  "e^x cos x + e^x(−sin x) = e^x(cos x − sin x)", 2, "differentiate",
  [None, "sign error: d/dx(cos x) = sin x", "multiplied the two derivatives", "overall sign error"], xs=XS_ALL)
