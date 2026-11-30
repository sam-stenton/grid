from bank import *
SECTION = "9.3"
exp, ln, sin, cos, sqrt = math.exp, math.log, math.sin, math.cos, math.sqrt
SRC = "style of Pure Year 2 Ex 9C"


def D(text, f, opts, explain, diff, style, mis, xs=XS, **kw):
    q(text, [o[0] for o in opts], fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs), explain, diff, style, mis,
      source=SRC, **kw)


D("Differentiate y = (3x + 1)^5", lambda x: (3 * x + 1) ** 5,
  [("15(3x + 1)^4", lambda x: 15 * (3 * x + 1) ** 4), ("5(3x + 1)^4", lambda x: 5 * (3 * x + 1) ** 4), ("3(3x + 1)^4", lambda x: 3 * (3 * x + 1) ** 4), ("15(3x + 1)^5", lambda x: 15 * (3 * x + 1) ** 5)],
  "Power rule on the bracket, times the derivative of the inside: 5 × 3", 1, "powers of brackets",
  [None, "forgot the inner derivative 3", "forgot to multiply by the power 5", "didn't reduce the power"])

D("Differentiate y = (1 − 2x)^4", lambda x: (1 - 2 * x) ** 4,
  [("−8(1 − 2x)^3", lambda x: -8 * (1 - 2 * x) ** 3), ("8(1 − 2x)^3", lambda x: 8 * (1 - 2 * x) ** 3), ("−2(1 − 2x)^3", lambda x: -2 * (1 - 2 * x) ** 3), ("4(1 − 2x)^3", lambda x: 4 * (1 - 2 * x) ** 3)],
  "4(1 − 2x)^3 × (−2) = −8(1 − 2x)^3", 1, "powers of brackets",
  [None, "lost the minus sign of the inner derivative", "forgot to multiply by the power 4", "forgot the inner derivative −2"], xs=XS_ALL)

D("Differentiate y = √(4x + 1)", lambda x: sqrt(4 * x + 1),
  [("2/(√(4x + 1))", lambda x: 2 / sqrt(4 * x + 1)), ("1/(2√(4x + 1))", lambda x: 1 / (2 * sqrt(4 * x + 1))), ("4/(√(4x + 1))", lambda x: 4 / sqrt(4 * x + 1)), ("1/(√(4x + 1))", lambda x: 1 / sqrt(4 * x + 1))],
  "(1/2)(4x + 1)^{−1/2} × 4 = 2/(√(4x + 1))", 1, "roots and reciprocals",
  [None, "forgot the inner derivative 4", "forgot the 1/2 from the power", "applied the 1/2 twice"])

D("Differentiate y = 1/(2x + 3)", lambda x: 1 / (2 * x + 3),
  [("−2/((2x + 3)^2)", lambda x: -2 / (2 * x + 3) ** 2), ("2/((2x + 3)^2)", lambda x: 2 / (2 * x + 3) ** 2), ("−1/((2x + 3)^2)", lambda x: -1 / (2 * x + 3) ** 2), ("−2/(2x + 3)", lambda x: -2 / (2 * x + 3))],
  "Write as (2x + 3)^{−1}: −1(2x + 3)^{−2} × 2", 2, "roots and reciprocals",
  [None, "lost the minus sign", "forgot the inner derivative 2", "didn't reduce the power to −2"])

D("Differentiate y = e^{x^2}", lambda x: exp(x ** 2),
  [("2x e^{x^2}", lambda x: 2 * x * exp(x ** 2)), ("e^{x^2}", lambda x: exp(x ** 2)), ("x^2 e^{x^2 − 1}", lambda x: x ** 2 * exp(x ** 2 - 1)), ("2 e^{x^2}", lambda x: 2 * exp(x ** 2))],
  "The derivative of e^{x^2} is the derivative of the power, 2x, times e^{x^2}", 1, "exponentials and logs",
  [None, "forgot the inner derivative 2x", "used the power rule on the exponent", "used 2 instead of 2x"])

D("Differentiate y = ln(x^2 + 1)", lambda x: ln(x ** 2 + 1),
  [("2x/(x^2 + 1)", lambda x: 2 * x / (x ** 2 + 1)), ("1/(x^2 + 1)", lambda x: 1 / (x ** 2 + 1)), ("2x", lambda x: 2 * x), ("2x ln(x^2 + 1)", lambda x: 2 * x * ln(x ** 2 + 1))],
  "Derivative of the bracket over the bracket: 2x/(x^2 + 1)", 1, "exponentials and logs",
  [None, "forgot the inner derivative 2x", "differentiated the bracket and dropped the ln", "multiplied by ln instead of dividing"])

D("Differentiate y = sin^2 x", lambda x: sin(x) ** 2,
  [("2 sin x cos x", lambda x: 2 * sin(x) * cos(x)), ("2 sin x", lambda x: 2 * sin(x)), ("cos^2 x", lambda x: cos(x) ** 2), ("2cos x", lambda x: 2 * cos(x))],
  "Treat as (sin x)^2: 2 sin x × cos x", 2, "trig powers and compositions",
  [None, "forgot the inner derivative cos x", "differentiated sin x only", "differentiated sin x to cos x and kept the power"], xs=XS_ALL)

D("Differentiate y = cos^3 x", lambda x: cos(x) ** 3,
  [("−3cos^2 x sin x", lambda x: -3 * cos(x) ** 2 * sin(x)), ("3cos^2 x sin x", lambda x: 3 * cos(x) ** 2 * sin(x)), ("−3 sin^2 x", lambda x: -3 * sin(x) ** 2), ("3cos^2 x", lambda x: 3 * cos(x) ** 2)],
  "3(cos x)^2 × (−sin x)", 2, "trig powers and compositions",
  [None, "lost the minus sign from d/dx(cos x)", "differentiated cos x to sin x in place of the power", "forgot the inner derivative −sin x"], xs=XS_ALL)

q("dy/dx = 6x(x^2 + 1)^2. Which could be y?", ["(x^2 + 1)^3", "((x^2 + 1)^3)/3", "2(x^2 + 1)^3", "6x(x^2 + 1)^3"],
  checks=fn_checks(lambda x: 6 * x * (x ** 2 + 1) ** 2, [lambda x, g=g: d(g, x) for g in (lambda t: (t ** 2 + 1) ** 3, lambda t: (t ** 2 + 1) ** 3 / 3, lambda t: 2 * (t ** 2 + 1) ** 3, lambda t: 6 * t * (t ** 2 + 1) ** 3)], xs=XS_ALL),
  explain="d/dx((x^2 + 1)^3) = 3(x^2 + 1)^2 × 2x = 6x(x^2 + 1)^2", difficulty=2, style="which function has this derivative",
  mis=[None, "divided by the power 3 only, forgetting the inner 2x", "doubled instead of using the inner derivative", "kept 6x and just raised the power"], source=SRC)

q("Lee says d/dx(ln(x^2 + 1)) = 1/(x^2 + 1). What did Lee forget to multiply by?", ["2x", "x^2 + 1", "2", "1/(2x)"],
  checks=fn_checks(lambda x: d(lambda t: ln(t ** 2 + 1), x) * (x ** 2 + 1), [lambda x: 2 * x, lambda x: x ** 2 + 1, lambda x: 2 + 0 * x, lambda x: 1 / (2 * x)]),
  explain="d/dx(ln f(x)) = f'(x)/f(x), so the missing factor is the inner derivative 2x", difficulty=2, style="spot the error",
  mis=[None, "multiplied by the bracket instead of its derivative", "used the power 2 instead of the derivative 2x", "divided by the derivative instead of multiplying"], source=SRC)

f = lambda x: (3 - 2 * x) ** 4
q("Find the gradient of y = (3 − 2x)^4 at x = 1.", ["−8", "8", "−2", "4"],
  checks=val_checks(d(f, 1), [-8, 8, -2, 4]),
  explain="dy/dx = 4(3 − 2x)^3 × (−2) = −8(3 − 2x)^3, which is −8 at x = 1", difficulty=2, style="value at a point",
  mis=[None, "lost the minus sign of the inner derivative", "forgot to multiply by the power 4", "forgot the inner derivative −2"], source=SRC)

f = lambda x: sqrt(2 * x + 1)
q("Find the gradient of y = √(2x + 1) at x = 4.", ["1/3", "1/6", "2/3", "1/9"],
  checks=val_checks(d(f, 4), [1 / 3, 1 / 6, 2 / 3, 1 / 9]),
  explain="dy/dx = (1/2)(2x + 1)^{−1/2} × 2 = 1/(√(2x + 1)) = 1/3", difficulty=2, style="value at a point",
  mis=[None, "forgot the inner derivative 2", "forgot the factor 1/2 from the power", "used 1/(2x + 1) with no root"], source=SRC)

xy = lambda y: y ** 3 + y
q("x = y^3 + y. Find dy/dx when y = 1.", ["1/4", "4", "1/3", "3"],
  checks=val_checks(1 / d(xy, 1), [1 / 4, 4, 1 / 3, 3]),
  explain="dx/dy = 3y^2 + 1 = 4, so dy/dx = 1/(dx/dy) = 1/4", difficulty=2, style="value at a point",
  mis=[None, "gave dx/dy instead of dy/dx", "dropped the +1 in dx/dy, then inverted", "dropped the +1 and didn't invert"], source=SRC)

q("dy/dx = 10(5x − 2)^{3}. Which could be y?", ["((5x − 2)^4)/2", "((5x − 2)^4)/4", "(5x − 2)^4", "((5x − 2)^4)/10"],
  checks=fn_checks(lambda x: 10 * (5 * x - 2) ** 3, [lambda x, c=c: d(lambda t: (5 * t - 2) ** 4 / c, x) for c in (2, 4, 1, 10)], xs=XS_ALL),
  explain="(5x − 2)^4 differentiates to 20(5x − 2)^3, so halve it", difficulty=3, style="which function has this derivative",
  mis=[None, "divided by the power 4 only, forgetting the inner 5", "forgot to divide at all", "divided by 10: undid the wrong factor"], source=SRC)

q("y = (ax + 1)^3 and dy/dx = 12 when x = 0. Find a.", ["4", "12", "3", "6"],
  checks=val_checks(12, [d(lambda t, a=a: (a * t + 1) ** 3, 0) for a in (4, 12, 3, 6)]),
  explain="dy/dx = 3a(ax + 1)^2, which is 3a at x = 0. So 3a = 12 and a = 4", difficulty=3, style="find the unknown",
  mis=[None, "forgot the factor 3 from the power: took a = 12", "divided by 4 rather than 3", "halved 12"], source=SRC)

q("Jo says d/dx((4x − 1)^3) = 3(4x − 1)^{2}. By what should her answer be multiplied?", ["4", "3", "4x", "12"],
  checks=val_checks(d(lambda t: (4 * t - 1) ** 3, 0.9) / (3 * (4 * 0.9 - 1) ** 2), [4, 3, 3.6, 12]),
  explain="She forgot the inner derivative, which is 4", difficulty=3, style="spot the error",
  mis=[None, "repeated the power again", "multiplied by the inner function instead of its derivative", "multiplied by the power and the inner derivative"], source=SRC)

D("Differentiate y = 6/((1 − x)^2)", lambda x: 6 / (1 - x) ** 2,
  [("12/((1 − x)^3)", lambda x: 12 / (1 - x) ** 3), ("−12/((1 − x)^3)", lambda x: -12 / (1 - x) ** 3), ("6/((1 − x)^3)", lambda x: 6 / (1 - x) ** 3), ("−12/(1 − x)", lambda x: -12 / (1 - x))],
  "6(1 − x)^{−2} → 6(−2)(1 − x)^{−3} × (−1) = 12(1 − x)^{−3}", 3, "roots and reciprocals",
  [None, "forgot the −1 from the inner derivative", "forgot to multiply by the power −2", "reduced the power incorrectly"])

f = lambda x: ln(3 * x + 2)
q("Find the gradient of y = ln(3x + 2) at x = 0.", ["3/2", "1/2", "3", "ln 2"],
  checks=val_checks(d(f, 0), [1.5, 0.5, 3, ln(2)]),
  explain="dy/dx = 3/(3x + 2), which is 3/2 at x = 0", difficulty=2, style="value at a point",
  mis=[None, "forgot the inner derivative 3", "used 3 and forgot to divide by 3x + 2", "evaluated y instead of dy/dx"], source=SRC)
