from bank import *
SECTION = "9.2"
exp, ln = math.exp, math.log
SRC = "style of Pure Year 2 Ex 9B"


def D(text, f, opts, explain, diff, style, mis, xs=XS, **kw):
    q(text, [o[0] for o in opts], fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs), explain, diff, style, mis,
      source=SRC, **kw)


D("Differentiate y = e^{4x}", lambda x: exp(4 * x),
  [("4e^{4x}", lambda x: 4 * exp(4 * x)), ("e^{4x}", lambda x: exp(4 * x)), ("4x e^{4x − 1}", lambda x: 4 * x * exp(4 * x - 1)), ("(e^{4x})/4", lambda x: exp(4 * x) / 4)],
  "d/dx(e^{kx}) = k e^{kx}", 1, "differentiate",
  [None, "forgot to multiply by k", "used the power rule on e^(4x)", "divided by k instead of multiplying"])

D("Differentiate y = 5e^{−2x}", lambda x: 5 * exp(-2 * x),
  [("−10e^{−2x}", lambda x: -10 * exp(-2 * x)), ("10e^{−2x}", lambda x: 10 * exp(-2 * x)), ("−5e^{−2x}", lambda x: -5 * exp(-2 * x)), ("−10e^{2x}", lambda x: -10 * exp(2 * x))],
  "Multiply by k = −2: 5 × (−2)e^{−2x}", 1, "differentiate",
  [None, "lost the minus sign from k = −2", "forgot to multiply by k", "changed the sign of the power"], xs=XS_ALL)

D("Differentiate y = 4 ln x", lambda x: 4 * ln(x),
  [("4/x", lambda x: 4 / x), ("1/(4x)", lambda x: 1 / (4 * x)), ("4/(x^2)", lambda x: 4 / x ** 2), ("−4/(x^2)", lambda x: -4 / x ** 2)],
  "d/dx(ln x) = 1/x, and the 4 stays", 1, "differentiate",
  [None, "inverted the coefficient: 1/(4x)", "differentiated 1/x again and lost the minus sign", "differentiated 1/x again"])

D("Differentiate y = ln(5x)", lambda x: ln(5 * x),
  [("1/x", lambda x: 1 / x), ("5/x", lambda x: 5 / x), ("1/(5x)", lambda x: 1 / (5 * x)), ("1/(x + 5)", lambda x: 1 / (x + 5))],
  "ln(5x) = ln 5 + ln x, so the derivative is 1/x", 2, "ln and a^x",
  [None, "treated like e^(5x): multiplied by 5", "put 1/(5x): the inner function in the denominator only", "treated ln(5x) like ln(x + 5)"])

D("Differentiate y = 3^x", lambda x: 3 ** x,
  [("3^x ln 3", lambda x: 3 ** x * ln(3)), ("3^x", lambda x: 3 ** x), ("x × 3^{x − 1}", lambda x: x * 3 ** (x - 1)), ("(3^x)/(ln 3)", lambda x: 3 ** x / ln(3))],
  "d/dx(a^x) = a^x ln a", 1, "ln and a^x",
  [None, "forgot the ln 3", "used the power rule on 3ˣ", "divided by ln 3 instead of multiplying"])

D("Differentiate y = 5^{2x}", lambda x: 5 ** (2 * x),
  [("2 ln 5 × 5^{2x}", lambda x: 2 * ln(5) * 5 ** (2 * x)), ("ln 5 × 5^{2x}", lambda x: ln(5) * 5 ** (2 * x)),
   ("2 × 5^{2x}", lambda x: 2 * 5 ** (2 * x)), ("2x × 5^{2x − 1}", lambda x: 2 * x * 5 ** (2 * x - 1))],
  "d/dx(a^{kx}) = k ln a × a^{kx}", 2, "ln and a^x",
  [None, "forgot the factor k = 2", "forgot the ln 5", "used the power rule"])

f = lambda x: exp(2 * x) - x
q("Given f(x) = e^{2x} − x, find f'(0).", ["1", "2", "0", "3"],
  checks=val_checks(d(f, 0), [1, 2, 0, 3]),
  explain="f'(x) = 2e^{2x} − 1, so f'(0) = 2 − 1 = 1", difficulty=1, style="value at a point",
  mis=[None, "forgot to differentiate −x", "forgot the factor 2 and the −x term: 1 − 1", "sign error: 2 + 1"], source=SRC)

f = lambda x: ln(2 * x) + x ** 2
q("Find the gradient of y = ln(2x) + x^2 at x = 1/2.", ["3", "5", "2", "1"],
  checks=val_checks(d(f, 0.5), [3, 5, 2, 1]),
  explain="dy/dx = 1/x + 2x, which is 2 + 1 = 3 at x = 1/2", difficulty=2, style="value at a point",
  mis=[None, "differentiated ln(2x) as 2/x", "differentiated ln(2x) as 1/(2x)", "forgot to differentiate x²"], source=SRC)

q("Which function has derivative 6e^{3x}?", ["2e^{3x}", "18e^{3x}", "6e^{3x}", "(e^{3x})/2"],
  checks=fn_checks(lambda x: 6 * exp(3 * x), [lambda x, v=v: d(lambda t: v * exp(3 * t), x) for v in (2, 18, 6, 0.5)]),
  explain="Differentiating e^{3x} brings down a 3, so start from 2e^{3x}", difficulty=2, style="which function has this derivative",
  mis=[None, "multiplied by 3 instead of dividing", "forgot the factor 3 from differentiating e^(3x)", "divided by 12 instead of 3"], source=SRC)

q("dy/dx = 3 × 5^x ln 5. Which could be y?", ["3 × 5^x", "3 × 5^x ln 5", "(3 × 5^x)/(ln 5)", "3x × 5^{x − 1}"],
  checks=fn_checks(lambda x: 3 * 5 ** x * ln(5), [lambda x: d(lambda t: 3 * 5 ** t, x), lambda x: d(lambda t: 3 * 5 ** t * ln(5), x),
                                                  lambda x: d(lambda t: 3 * 5 ** t / ln(5), x), lambda x: d(lambda t: 3 * t * 5 ** (t - 1), x)]),
  explain="d/dx(5^x) = 5^x ln 5, so y = 3 × 5^x", difficulty=3, style="which function has this derivative",
  mis=[None, "kept the ln 5 in y", "divided by ln 5 instead of removing it", "undid the power rule"], source=SRC)

q("y = 3e^{kx} and dy/dx = 12e^{kx}. Find k.", ["4", "12", "9", "36"],
  checks=fn_checks(lambda x: 12 * exp(2.5 * x), [lambda x, k=k: d(lambda t: 3 * exp(k * t), x) * exp(2.5 * x) / exp(k * x) for k in (4, 12, 9, 36)]),
  explain="dy/dx = 3k e^{kx}, so 3k = 12 and k = 4", difficulty=3, style="find the unknown",
  mis=[None, "took the 12 to be k", "subtracted 3 instead of dividing", "multiplied by 3 instead of dividing"], source=SRC)

q("Tom says d/dx(2^x) = 2^{x}. By what should his answer be multiplied?", ["ln 2", "2", "1/(ln 2)", "x"],
  checks=val_checks(d(lambda t: 2 ** t, 1.3) / 2 ** 1.3, [ln(2), 2, 1 / ln(2), 1.3]),
  explain="d/dx(a^x) = a^x ln a, so Tom forgot to multiply by ln 2", difficulty=3, style="spot the error",
  mis=[None, "multiplied by the base instead of ln of the base", "divided by ln 2 instead of multiplying", "multiplied by x from the power rule"], source=SRC)

q("Find d²y/dx² when y = 3 ln x + e^{2x}", ["4e^{2x} − 3/(x^2)", "4e^{2x} + 3/(x^2)", "2e^{2x} − 3/(x^2)", "4e^{2x} − 3/x"],
  checks=fn_checks(lambda x: d2(lambda t: 3 * ln(t) + exp(2 * t), x), [lambda x: 4 * exp(2 * x) - 3 / x ** 2, lambda x: 4 * exp(2 * x) + 3 / x ** 2,
                                                                       lambda x: 2 * exp(2 * x) - 3 / x ** 2, lambda x: 4 * exp(2 * x) - 3 / x]),
  explain="dy/dx = 3/x + 2e^{2x}; differentiating again gives −3/x^2 + 4e^{2x}", difficulty=3, style="second derivative",
  mis=[None, "sign error: d/dx(3x⁻¹) = +3x⁻²", "forgot the factor 2 the second time", "didn't change the power of 3/x"], source=SRC)

q("Differentiate y = ln(x^4)", ["4/x", "1/(x^4)", "4x^3", "4/(x^3)"],
  checks=fn_checks(lambda x: d(lambda t: ln(t ** 4), x), [lambda x: 4 / x, lambda x: 1 / x ** 4, lambda x: 4 * x ** 3, lambda x: 4 / x ** 3]),
  explain="ln(x^4) = 4 ln x, so dy/dx = 4/x", difficulty=2, style="rewrite first",
  mis=[None, "used 1/u without the inner derivative", "differentiated the inside only", "mixed 1/u with the power rule on x⁴"], source=SRC)

q("Differentiate y = 1/(e^{2x})", ["−2e^{−2x}", "2e^{−2x}", "−e^{−2x}", "−2x e^{−2x − 1}"],
  checks=fn_checks(lambda x: d(lambda t: 1 / exp(2 * t), x), [lambda x: -2 * exp(-2 * x), lambda x: 2 * exp(-2 * x), lambda x: -exp(-2 * x), lambda x: -2 * x * exp(-2 * x - 1)], xs=XS_ALL),
  explain="1/e^{2x} = e^{−2x}, so dy/dx = −2e^{−2x}", difficulty=2, style="rewrite first",
  mis=[None, "lost the minus sign from k = −2", "forgot the factor 2", "used the power rule on e^(−2x)"], source=SRC)

q("y = 2 ln x. Where on the curve is the gradient 4?", ["x = 1/2", "x = 2", "x = 1/8", "x = 8"],
  checks=val_checks(4, [d(lambda t: 2 * ln(t), v) for v in (0.5, 2, 0.125, 8)]),
  explain="dy/dx = 2/x = 4, so x = 1/2", difficulty=2, style="where is the gradient",
  mis=[None, "solved 2/x = 4 as x = 2", "solved as x = 1/(2 × 4)", "solved as x = 2 × 4"], source=SRC)

q("Find the gradient of y = 3^x at x = 0.", ["ln 3", "1", "3", "0"],
  checks=val_checks(d(lambda t: 3 ** t, 0), [ln(3), 1, 3, 0]),
  explain="dy/dx = 3^x ln 3, and 3^0 = 1, so the gradient is ln 3", difficulty=1, style="value at a point",
  mis=[None, "forgot the ln 3 (or assumed 3⁰ ln 3 = 1)", "thought the gradient was the base", "used the power rule: x 3ˣ⁻¹ = 0"], source=SRC)

D("Differentiate y = 4e^{x/2}", lambda x: 4 * exp(x / 2),
  [("2e^{x/2}", lambda x: 2 * exp(x / 2)), ("8e^{x/2}", lambda x: 8 * exp(x / 2)), ("4e^{x/2}", lambda x: 4 * exp(x / 2)), ("(e^{x/2})/2", lambda x: exp(x / 2) / 2)],
  "k = 1/2, so 4 × 1/2 = 2", 2, "differentiate",
  [None, "multiplied by 2 instead of 1/2", "forgot the factor k = 1/2", "dropped the 4 and kept only k"])
