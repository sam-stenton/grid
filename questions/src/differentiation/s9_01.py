from bank import *
SECTION = "9.1"
sin, cos = math.sin, math.cos
SRC = "style of Pure Year 2 Ex 9A"


def D(text, f, opts, explain, diff, style, mis, xs=XS, **kw):
    q(text, [o[0] for o in opts], fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs), explain, diff, style, mis,
      source=SRC, **kw)


D("Differentiate y = 3 sin x", lambda x: 3 * sin(x),
  [("3cos x", lambda x: 3 * cos(x)), ("−3cos x", lambda x: -3 * cos(x)), ("3 sin x", lambda x: 3 * sin(x)), ("cos x", lambda x: cos(x))],
  "The derivative of sin x is cos x, and the 3 stays", 1, "differentiate",
  [None, "sign error: thought sin x differentiates to −cos x", "didn't differentiate sin x", "dropped the coefficient 3"])

D("Differentiate y = 5 cos x", lambda x: 5 * cos(x),
  [("−5 sin x", lambda x: -5 * sin(x)), ("5 sin x", lambda x: 5 * sin(x)), ("−5cos x", lambda x: -5 * cos(x)), ("−sin x", lambda x: -sin(x))],
  "The derivative of cos x is −sin x, and the 5 stays", 1, "differentiate",
  [None, "lost the minus sign: d/dx(cos x) = sin x", "didn't differentiate cos x", "dropped the coefficient 5"], xs=XS_ALL)

D("Find dy/dx when y = sin 4x", lambda x: sin(4 * x),
  [("4cos 4x", lambda x: 4 * cos(4 * x)), ("cos 4x", lambda x: cos(4 * x)), ("−4cos 4x", lambda x: -4 * cos(4 * x)), ("4cos x", lambda x: 4 * cos(x))],
  "d/dx(sin kx) = k cos kx, so multiply by 4", 1, "differentiate",
  [None, "forgot to multiply by k", "sign error: sin differentiates to −cos", "dropped the 4x inside the cosine"])

D("Find dy/dx when y = cos 2x", lambda x: cos(2 * x),
  [("−2 sin 2x", lambda x: -2 * sin(2 * x)), ("2 sin 2x", lambda x: 2 * sin(2 * x)), ("−sin 2x", lambda x: -sin(2 * x)), ("−2 sin x", lambda x: -2 * sin(x))],
  "d/dx(cos kx) = −k sin kx", 1, "differentiate",
  [None, "lost the minus sign", "forgot to multiply by k", "dropped the 2x inside the sine"], xs=XS_ALL)

D("Differentiate y = x^3 + 2 sin x", lambda x: x ** 3 + 2 * sin(x),
  [("3x^2 + 2cos x", lambda x: 3 * x ** 2 + 2 * cos(x)), ("3x^2 − 2cos x", lambda x: 3 * x ** 2 - 2 * cos(x)),
   ("(x^4)/4 − 2cos x", lambda x: x ** 4 / 4 - 2 * cos(x)), ("x^3 + 2cos x", lambda x: x ** 3 + 2 * cos(x))],
  "Differentiate each term: x^3 → 3x^2 and 2 sin x → 2cos x", 2, "mixed terms",
  [None, "sign error on the sin term", "integrated instead of differentiating", "didn't differentiate x³"])

D("Differentiate y = 4 sin x − cos x", lambda x: 4 * sin(x) - cos(x),
  [("4cos x + sin x", lambda x: 4 * cos(x) + sin(x)), ("4cos x − sin x", lambda x: 4 * cos(x) - sin(x)),
   ("−4cos x + sin x", lambda x: -4 * cos(x) + sin(x)), ("−4cos x − sin x", lambda x: -4 * cos(x) - sin(x))],
  "4 sin x → 4cos x, and −cos x → −(−sin x) = +sin x", 1, "mixed terms",
  [None, "kept −sin x for the cos term: forgot the double negative", "sign error on the sin term only", "both signs wrong"], xs=XS_ALL)

D("Find dy/dx when y = sin 3x + x^2", lambda x: sin(3 * x) + x ** 2,
  [("3cos 3x + 2x", lambda x: 3 * cos(3 * x) + 2 * x), ("cos 3x + 2x", lambda x: cos(3 * x) + 2 * x),
   ("3cos 3x + x", lambda x: 3 * cos(3 * x) + x), ("−3cos 3x + 2x", lambda x: -3 * cos(3 * x) + 2 * x)],
  "d/dx(sin 3x) = 3cos 3x and d/dx(x^2) = 2x", 2, "mixed terms",
  [None, "forgot to multiply by 3", "x² → x: forgot to multiply by the power", "sign error on the sin term"])

D("Differentiate y = 6 cos (x/3)", lambda x: 6 * cos(x / 3),
  [("−2 sin (x/3)", lambda x: -2 * sin(x / 3)), ("2 sin (x/3)", lambda x: 2 * sin(x / 3)),
   ("−18 sin (x/3)", lambda x: -18 * sin(x / 3)), ("−6 sin (x/3)", lambda x: -6 * sin(x / 3))],
  "k = 1/3, so 6 × (−1/3) sin (x/3) = −2 sin (x/3)", 2, "differentiate",
  [None, "lost the minus sign", "multiplied by 3 instead of 1/3", "forgot to multiply by k = 1/3"], xs=XS_ALL)

D("Differentiate y = 6/(x^2) + cos 3x", lambda x: 6 / x ** 2 + cos(3 * x),
  [("−12/(x^3) − 3 sin 3x", lambda x: -12 / x ** 3 - 3 * sin(3 * x)), ("−12/(x^3) + 3 sin 3x", lambda x: -12 / x ** 3 + 3 * sin(3 * x)),
   ("−12/(x^3) − sin 3x", lambda x: -12 / x ** 3 - sin(3 * x)), ("12/x − 3 sin 3x", lambda x: 12 / x - 3 * sin(3 * x))],
  "6x^{−2} → −12x^{−3}, and cos 3x → −3 sin 3x", 2, "rewrite first",
  [None, "lost the minus sign on the cos term", "forgot to multiply by 3", "added 1 to the power instead of subtracting"])

f4 = lambda x: 4 * sin(x)
q("Given f(x) = 4 sin x, find the exact value of f'(π/3).", ["2", "2√3", "−2", "4"],
  checks=val_checks(d(f4, math.pi / 3), [2, 2 * math.sqrt(3), -2, 4]),
  explain="f'(x) = 4cos x and cos(π/3) = 1/2, so f'(π/3) = 2", difficulty=1, style="value at a point",
  mis=[None, "found f(π/3), not f'(π/3)", "sign error in the derivative", "used cos(π/3) = 1"], source=SRC)

f5 = lambda x: sin(2 * x)
q("Given f(x) = sin 2x, find f'(0).", ["2", "0", "1", "−2"],
  checks=val_checks(d(f5, 0), [2, 0, 1, -2]),
  explain="f'(x) = 2cos 2x, and cos 0 = 1, so f'(0) = 2", difficulty=2, style="value at a point",
  mis=[None, "evaluated f(0) = sin 0", "forgot the factor 2", "sign error in the derivative"], source=SRC)

f6 = lambda x: cos(2 * x)
q("Find the gradient of y = cos 2x at x = π/4.", ["−2", "2", "0", "−1"],
  checks=val_checks(d(f6, math.pi / 4), [-2, 2, 0, -1]),
  explain="dy/dx = −2 sin 2x, and sin(π/2) = 1, so the gradient is −2", difficulty=2, style="value at a point",
  mis=[None, "lost the minus sign", "evaluated cos(π/2) in the derivative", "forgot the factor 2"], source=SRC)

q("Which function has derivative 6cos 2x?", ["3 sin 2x", "12 sin 2x", "−3 sin 2x", "6 sin 2x"],
  checks=fn_checks(lambda x: 6 * cos(2 * x), [lambda x: d(lambda t: 3 * sin(2 * t), x), lambda x: d(lambda t: 12 * sin(2 * t), x),
                                               lambda x: d(lambda t: -3 * sin(2 * t), x), lambda x: d(lambda t: 6 * sin(2 * t), x)], xs=XS_ALL),
  explain="Differentiating sin 2x gives a factor 2, so divide 6 by 2 to get 3 sin 2x", difficulty=2, style="which function has this derivative",
  mis=[None, "multiplied by 2 instead of dividing", "sign error", "forgot the factor 2 from differentiating sin 2x"], source=SRC)

q("dy/dx = −8 sin 4x. Which could be y?", ["2cos 4x", "−2cos 4x", "8cos 4x", "−32cos 4x"],
  checks=fn_checks(lambda x: -8 * sin(4 * x), [lambda x: d(lambda t: 2 * cos(4 * t), x), lambda x: d(lambda t: -2 * cos(4 * t), x),
                                                lambda x: d(lambda t: 8 * cos(4 * t), x), lambda x: d(lambda t: -32 * cos(4 * t), x)], xs=XS_ALL),
  explain="d/dx(cos 4x) = −4 sin 4x, so y = 2cos 4x gives −8 sin 4x", difficulty=3, style="which function has this derivative",
  mis=[None, "sign error: cos differentiates to +sin", "forgot the factor 4 from the chain", "multiplied by 4 instead of dividing"], source=SRC)

q("y = a sin 3x and dy/dx = 12cos 3x. Find a.", ["4", "12", "36", "3"],
  checks=fn_checks(lambda x: 12 * cos(3 * x), [lambda x, v=v: d(lambda t: v * sin(3 * t), x) for v in (4, 12, 36, 3)]),
  explain="dy/dx = 3a cos 3x, so 3a = 12 and a = 4", difficulty=3, style="find the unknown",
  mis=[None, "forgot the factor 3 from sin 3x", "multiplied by 3 instead of dividing", "took a to be the factor 3"], source=SRC)

q("Sam says d/dx(2 sin 3x) = 2cos 3x. What did Sam forget to multiply by?", ["3", "−3", "1/3", "2"],
  checks=val_checks(d(lambda t: 2 * sin(3 * t), 0.7) / (2 * cos(2.1)), [3, -3, 1 / 3, 2]),
  explain="d/dx(sin 3x) = 3cos 3x, so Sam forgot the factor 3: the answer is 6cos 3x", difficulty=3, style="spot the error",
  mis=[None, "thought the error was a sign error", "divided by 3 instead of multiplying", "repeated the coefficient 2"], source=SRC)

f7 = lambda x: sin(2 * x)
q("Find d²y/dx² when y = sin 2x", ["−4 sin 2x", "−2 sin 2x", "4 sin 2x", "−4cos 2x"],
  checks=fn_checks(lambda x: d2(f7, x), [lambda x: -4 * sin(2 * x), lambda x: -2 * sin(2 * x), lambda x: 4 * sin(2 * x), lambda x: -4 * cos(2 * x)], xs=XS),
  explain="dy/dx = 2cos 2x, then differentiate again: −4 sin 2x", difficulty=2, style="second derivative",
  mis=[None, "forgot the factor 2 the second time", "sign error: cos differentiates to +sin", "second derivative still has cos"], source=SRC)

f8 = lambda x: 2 * x + 4 * cos(x)
q("Given f(x) = 2x + 4cos x, find f'(π/6).", ["0", "4", "2 − 2√3", "2"],
  checks=val_checks(d(f8, math.pi / 6), [0, 4, 2 - 2 * math.sqrt(3), 2]),
  explain="f'(x) = 2 − 4 sin x, and sin(π/6) = 1/2, so f'(π/6) = 2 − 2 = 0", difficulty=3, style="value at a point",
  mis=[None, "sign error: used +4 sin x", "used cos(π/6) = √3/2 in place of sin(π/6)", "dropped the trig term"], source=SRC)

q("y = sin x for 0 ≤ x ≤ π. At which x is the gradient −1?", ["π", "π/2", "0", "3π/2"],
  checks=val_checks(-1, [d(sin, v) for v in (math.pi, math.pi / 2, 0, 3 * math.pi / 2)]),
  explain="dy/dx = cos x, and cos x = −1 when x = π", difficulty=3, style="where is the gradient",
  mis=[None, "used sin x = 1 instead of cos x = −1", "used cos x = 1", "solved sin x = −1 instead of cos x = −1"], source=SRC)
