from bank import *
SECTION = "9.5"
exp, ln, sin, cos, sqrt, pi = math.exp, math.log, math.sin, math.cos, math.sqrt, math.pi
SRC = "style of Pure Year 2 Ex 9E"


def D(text, f, opts, explain, diff, style, mis, xs=XS, **kw):
    q(text, [o[0] for o in opts], fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs), explain, diff, style, mis,
      source=SRC, **kw)


D("Differentiate y = x/(x + 1)", lambda x: x / (x + 1),
  [("1/((x + 1)^2)", lambda x: 1 / (x + 1) ** 2), ("−1/((x + 1)^2)", lambda x: -1 / (x + 1) ** 2), ("(2x + 1)/((x + 1)^2)", lambda x: (2 * x + 1) / (x + 1) ** 2), ("1/(x + 1)", lambda x: 1 / (x + 1))],
  "(u'v − uv')/v^2 = ((x + 1) − x)/((x + 1)^2)", 1, "polynomial quotient",
  [None, "numerator the wrong way round: uv' − u'v", "added instead of subtracting in the numerator", "forgot to square the denominator"])

D("Differentiate y = (2x + 1)/(x − 3)", lambda x: (2 * x + 1) / (x - 3),
  [("−7/((x − 3)^2)", lambda x: -7 / (x - 3) ** 2), ("7/((x − 3)^2)", lambda x: 7 / (x - 3) ** 2), ("(4x − 5)/((x − 3)^2)", lambda x: (4 * x - 5) / (x - 3) ** 2), ("−7/((x − 3)^4)", lambda x: -7 / (x - 3) ** 4)],
  "(2(x − 3) − (2x + 1))/((x − 3)^2) = −7/((x − 3)^2)", 1, "polynomial quotient",
  [None, "numerator the wrong way round", "added instead of subtracting in the numerator", "squared the denominator twice"], xs=[0.37, 0.81, 1.3, 2.2, 4.5])

D("Differentiate y = (sin x)/x", lambda x: sin(x) / x,
  [("(x cos x − sin x)/(x^2)", lambda x: (x * cos(x) - sin(x)) / x ** 2), ("(sin x − x cos x)/(x^2)", lambda x: (sin(x) - x * cos(x)) / x ** 2),
   ("(x cos x + sin x)/(x^2)", lambda x: (x * cos(x) + sin(x)) / x ** 2), ("(cos x − sin x)/(x^2)", lambda x: (cos(x) - sin(x)) / x ** 2)],
  "u'v − uv' = x cos x − sin x, all over x^2", 1, "trig, exp or ln quotient",
  [None, "numerator the wrong way round", "added instead of subtracting in the numerator", "forgot to multiply u' by v"])

D("Differentiate y = (e^x)/x", lambda x: exp(x) / x,
  [("((x − 1)e^x)/(x^2)", lambda x: (x - 1) * exp(x) / x ** 2), ("((1 − x)e^x)/(x^2)", lambda x: (1 - x) * exp(x) / x ** 2), ("((x − 1)e^x)/x", lambda x: (x - 1) * exp(x) / x), ("(x e^x − 1)/(x^2)", lambda x: (x * exp(x) - 1) / x ** 2)],
  "(x e^x − e^x)/x^2 = ((x − 1)e^x)/(x^2)", 1, "trig, exp or ln quotient",
  [None, "numerator the wrong way round", "forgot to square the denominator", "dropped the e^x in uv'"])

q("Ana says d/dx((x^2)/(x − 1)) = (2x − x^2)/((x − 1)^2). By what should her answer be multiplied?", ["−1", "x − 1", "1/(x − 1)", "2"],
  checks=fn_checks(lambda x: d(lambda t: t ** 2 / (t - 1), x) / ((2 * x - x ** 2) / (x - 1) ** 2), [lambda x: -1 + 0 * x, lambda x: x - 1, lambda x: 1 / (x - 1), lambda x: 2 + 0 * x], xs=[0.37, 0.81, 1.3, 2.2, 4.5]),
  explain="Ana's numerator is uv' − u'v, the wrong way round, so her answer has the opposite sign", difficulty=2, style="spot the error",
  mis=[None, "multiplied by the denominator instead", "divided by the denominator instead", "multiplied by the power 2"], source=SRC)

D("Differentiate y = (x^2)/(x − 1)", lambda x: x ** 2 / (x - 1),
  [("(x^2 − 2x)/((x − 1)^2)", lambda x: (x ** 2 - 2 * x) / (x - 1) ** 2), ("(2x − x^2)/((x − 1)^2)", lambda x: (2 * x - x ** 2) / (x - 1) ** 2),
   ("(3x^2 − 2x)/((x − 1)^2)", lambda x: (3 * x ** 2 - 2 * x) / (x - 1) ** 2), ("(x^2 − 2x)/(x − 1)", lambda x: (x ** 2 - 2 * x) / (x - 1))],
  "(2x(x − 1) − x^2)/((x − 1)^2) = (x^2 − 2x)/((x − 1)^2)", 1, "polynomial quotient",
  [None, "numerator the wrong way round", "added instead of subtracting in the numerator", "forgot to square the denominator"], xs=[0.37, 0.81, 1.3, 2.2, 4.5])

f = lambda x: (x + 2) / (x - 1)
q("Find the gradient of y = (x + 2)/(x − 1) at x = 3.", ["−3/4", "3/4", "−3/2", "7/4"],
  checks=val_checks(d(f, 3), [-3 / 4, 3 / 4, -3 / 2, 7 / 4]),
  explain="dy/dx = ((x − 1) − (x + 2))/((x − 1)^2) = −3/((x − 1)^2), which is −3/4", difficulty=2, style="value at a point",
  mis=[None, "numerator the wrong way round", "forgot to square the denominator", "added instead of subtracting in the numerator"], source=SRC)

f = lambda x: exp(x) / x
q("Find the exact gradient of y = (e^x)/x at x = 2.", ["(e^2)/4", "(e^2)/2", "−(e^2)/4", "(3e^2)/4"],
  checks=val_checks(d(f, 2), [math.e ** 2 / 4, math.e ** 2 / 2, -math.e ** 2 / 4, 3 * math.e ** 2 / 4]),
  explain="dy/dx = ((x − 1)e^x)/(x^2), which is (e^2)/4 at x = 2", difficulty=2, style="value at a point",
  mis=[None, "forgot to square the denominator", "numerator the wrong way round", "added instead of subtracting in the numerator"], source=SRC)

f = lambda x: cos(x) / x
q("Find the gradient of y = (cos x)/x at x = π.", ["1/(π^2)", "−1/(π^2)", "1/π", "−1/π"],
  checks=val_checks(d(f, pi), [1 / pi ** 2, -1 / pi ** 2, 1 / pi, -1 / pi]),
  explain="dy/dx = (−x sin x − cos x)/(x^2); at π: (0 + 1)/(π^2)", difficulty=2, style="value at a point",
  mis=[None, "sign error: d/dx(cos x) = sin x", "forgot to square the denominator", "both errors"], source=SRC)

f = lambda x: 3 * x / (x ** 2 + 1)
q("y = 3x/(x^2 + 1). dy/dx has denominator (x^2 + 1)^{2}. What is its numerator?", ["3 − 3x^2", "3x^2 − 3", "9x^2 + 3", "3 − 6x^2"],
  checks=fn_checks(lambda x: d(lambda t: 3 * t / (t ** 2 + 1), x) * (x ** 2 + 1) ** 2, [lambda x: 3 - 3 * x ** 2, lambda x: 3 * x ** 2 - 3, lambda x: 9 * x ** 2 + 3, lambda x: 3 - 6 * x ** 2], xs=XS_ALL),
  explain="u'v − uv' = 3(x^2 + 1) − 3x(2x) = 3 − 3x^2", difficulty=2, style="find the numerator",
  mis=[None, "numerator the wrong way round", "added instead of subtracting", "forgot to multiply u' by v"], source=SRC)

q("y = x/(x + a) and dy/dx = 1/4 at x = 0. Find a.", ["4", "2", "1/4", "16"],
  checks=val_checks(1 / 4, [d(lambda t, a=a: t / (t + a), 0) for a in (4, 2, 0.25, 16)]),
  explain="dy/dx = a/((x + a)^2), which is 1/a at x = 0, so a = 4", difficulty=3, style="find the unknown",
  mis=[None, "took the denominator a² = 4 only", "took the gradient to be a", "squared instead of inverting"], source=SRC)

q("Raj says d/dx(x/(x + 1)) = 1/(x + 1). What should his answer be multiplied by?", ["1/(x + 1)", "x + 1", "−1", "x/(x + 1)"],
  checks=fn_checks(lambda x: (1 / (x + 1) ** 2) / (1 / (x + 1)), [lambda x: 1 / (x + 1), lambda x: x + 1, lambda x: -1 + 0 * x, lambda x: x / (x + 1)]),
  explain="The correct answer is 1/((x + 1)^2): Raj forgot to square the denominator", difficulty=3, style="spot the error",
  mis=[None, "multiplied by the denominator instead of dividing", "thought it was a sign error", "multiplied by u/v"], source=SRC)

D("Differentiate y = (x^2 + 1)/x, using the quotient rule", lambda x: (x ** 2 + 1) / x,
  [("(x^2 − 1)/(x^2)", lambda x: (x ** 2 - 1) / x ** 2), ("(x^2 + 1)/(x^2)", lambda x: (x ** 2 + 1) / x ** 2), ("(x^2 − 1)/x", lambda x: (x ** 2 - 1) / x), ("(1 − x^2)/(x^2)", lambda x: (1 - x ** 2) / x ** 2)],
  "(2x × x − (x^2 + 1) × 1)/(x^2) = (x^2 − 1)/(x^2)", 2, "simplify the answer",
  [None, "added instead of subtracting in the numerator", "forgot to square the denominator", "numerator the wrong way round"])

D("Differentiate y = x/(cos x)", lambda x: x / cos(x),
  [("(cos x + x sin x)/(cos^2 x)", lambda x: (cos(x) + x * sin(x)) / cos(x) ** 2), ("(cos x − x sin x)/(cos^2 x)", lambda x: (cos(x) - x * sin(x)) / cos(x) ** 2),
   ("(x sin x − cos x)/(cos^2 x)", lambda x: (x * sin(x) - cos(x)) / cos(x) ** 2), ("(cos x + x sin x)/(cos x)", lambda x: (cos(x) + x * sin(x)) / cos(x))],
  "(1 × cos x − x(−sin x))/(cos^2 x)", 2, "trig, exp or ln quotient",
  [None, "sign error: d/dx(cos x) = sin x", "numerator the wrong way round", "forgot to square the denominator"])

f = lambda x: x ** 2 / exp(x)
q("Find the gradient of y = (x^2)/(e^x) at x = 1.", ["1/e", "−1/e", "1/(e^2)", "2/e"],
  checks=val_checks(d(f, 1), [1 / math.e, -1 / math.e, 1 / math.e ** 2, 2 / math.e]),
  explain="dy/dx = (2x − x^2)/(e^x), which is 1/e at x = 1", difficulty=2, style="value at a point",
  mis=[None, "numerator the wrong way round", "didn't cancel the common factor e^x", "dropped the x^2 e^x term"], source=SRC)

q("y = (e^x)/x has a stationary point. At which x?", ["x = 1", "x = −1", "x = 2", "x = 1/2"],
  checks=val_checks(0, [d(lambda t: exp(t) / t, v) for v in (1, -1, 2, 0.5)]),
  explain="dy/dx = ((x − 1)e^x)/(x^2) = 0 when x = 1", difficulty=2, style="where is the gradient",
  mis=[None, "sign error: solved x + 1 = 0", "took the numerator as x eˣ − eˣ = 0 wrongly: x = 2", "took the reciprocal of the root"], source=SRC)

D("Differentiate y = (e^{2x})/x", lambda x: exp(2 * x) / x,
  [("((2x − 1)e^{2x})/(x^2)", lambda x: (2 * x - 1) * exp(2 * x) / x ** 2), ("((1 − 2x)e^{2x})/(x^2)", lambda x: (1 - 2 * x) * exp(2 * x) / x ** 2),
   ("((x − 1)e^{2x})/(x^2)", lambda x: (x - 1) * exp(2 * x) / x ** 2), ("((2x − 1)e^{2x})/x", lambda x: (2 * x - 1) * exp(2 * x) / x)],
  "u' = 2e^{2x}: (2x e^{2x} − e^{2x})/(x^2)", 3, "with the chain rule",
  [None, "numerator the wrong way round", "forgot the factor 2 from d/dx(e^(2x))", "forgot to square the denominator"])

q("y = x/(x^2 + 1) has stationary points where?", ["x = 1 and x = −1", "x = 0 only", "x = 1 only", "x = 1/2 and x = −1/2"],
  checks=val_checks({1, -1}, [{1, -1}, {0}, {1}, {0.5, -0.5}]),
  explain="dy/dx = (1 − x^2)/((x^2 + 1)^2) = 0 when x^2 = 1, so x = ±1", difficulty=3, style="where is the gradient",
  mis=[None, "took the denominator's value instead: set x = 0", "lost the negative root of x² = 1", "solved 2x = 1"], source=SRC)
