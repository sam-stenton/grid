from bank import *
SECTION = "12.5"
SRC = "style of Pure Year 1 Ex 12E"
R = math.sqrt


def D(text, f, opts, explain, difficulty, style, mis, xs=XS_ALL):
    q(text, [o[0] for o in opts], checks=fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs),
      explain=explain, difficulty=difficulty, style=style, mis=mis, source=SRC)


def solve(g, lo, hi):
    for _ in range(200):
        mid = (lo + hi) / 2
        if (g(lo) < 0) == (g(mid) < 0):
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# 1
D("Differentiate y = x^3 + 4x^2 − 7x", lambda x: x ** 3 + 4 * x ** 2 - 7 * x,
  [("3x^2 + 8x − 7", lambda x: 3 * x ** 2 + 8 * x - 7), ("3x^2 + 4x − 7", lambda x: 3 * x ** 2 + 4 * x - 7),
   ("3x^2 + 8x", lambda x: 3 * x ** 2 + 8 * x), ("3x^2 + 8x + 7", lambda x: 3 * x ** 2 + 8 * x + 7)],
  "Differentiate each term separately", 1, "differentiate",
  [None, "forgot to multiply 4x^2 by the power", "lost the −7x term", "sign error on the last term"])

# 2
D("Find f'(x) when f(x) = 2x^4 − 5x^2 + 9", lambda x: 2 * x ** 4 - 5 * x ** 2 + 9,
  [("8x^3 − 10x", lambda x: 8 * x ** 3 - 10 * x), ("8x^3 − 10x + 9", lambda x: 8 * x ** 3 - 10 * x + 9),
   ("2x^3 − 5x", lambda x: 2 * x ** 3 - 5 * x), ("8x^3 − 5x", lambda x: 8 * x ** 3 - 5 * x)],
  "2x^4 gives 8x^3, −5x^2 gives −10x, and 9 gives 0", 1, "differentiate",
  [None, "kept the constant", "forgot to multiply by the powers", "forgot to multiply the second term by 2"])

# 3 split fraction
D("Differentiate y = (x^3 + 6x)/x", lambda x: (x ** 3 + 6 * x) / x,
  [("2x", lambda x: 2 * x), ("3x^2 + 6", lambda x: 3 * x ** 2 + 6), ("x^2 + 6", lambda x: x ** 2 + 6), ("2x + 6", lambda x: 2 * x + 6)],
  "Divide through first: y = x^2 + 6, so dy/dx = 2x", 1, "split a fraction",
  [None, "differentiated the numerator only", "simplified but didn't differentiate", "kept the constant 6"])

# 4 split fraction with negative power
D("Differentiate y = (4x^2 − 3)/x", lambda x: (4 * x ** 2 - 3) / x,
  [("4 + 3/(x^2)", lambda x: 4 + 3 / x ** 2), ("4 − 3/(x^2)", lambda x: 4 - 3 / x ** 2), ("8x", lambda x: 8 * x), ("4 + 3/x", lambda x: 4 + 3 / x)],
  "y = 4x − 3x^{−1}, so dy/dx = 4 + 3x^{−2}", 3, "split a fraction",
  [None, "sign error differentiating −3x^{−1}", "differentiated the numerator only", "didn't reduce the power"])

# 5 expand
D("Differentiate y = (x + 2)(x^2 − 1)", lambda x: (x + 2) * (x ** 2 - 1),
  [("3x^2 + 4x − 1", lambda x: 3 * x ** 2 + 4 * x - 1), ("3x^2 + 4x − 3", lambda x: 3 * x ** 2 + 4 * x - 3),
   ("2x", lambda x: 2 * x), ("3x^2 + 4x + 1", lambda x: 3 * x ** 2 + 4 * x + 1)],
  "Expand to x^3 + 2x^2 − x − 2, then differentiate", 2, "expand brackets",
  [None, "kept the constant −2", "differentiated each bracket and multiplied", "sign error on the x term"])

# 6 root
D("Differentiate y = x^2 − 6√x", lambda x: x ** 2 - 6 * math.sqrt(x),
  [("2x − 3/√x", lambda x: 2 * x - 3 / R(x)), ("2x − 3√x", lambda x: 2 * x - 3 * R(x)), ("2x − 6/√x", lambda x: 2 * x - 6 / R(x)), ("2x + 3/√x", lambda x: 2 * x + 3 / R(x))],
  "−6x^{1/2} gives −3x^{−1/2} = −3/√x", 2, "rewrite roots and reciprocals",
  [None, "didn't change the sign of the power", "forgot the factor 1/2", "sign error"], xs=XS)

# 7 reciprocal
D("Differentiate y = 3x^2 + 4/x", lambda x: 3 * x ** 2 + 4 / x,
  [("6x − 4/(x^2)", lambda x: 6 * x - 4 / x ** 2), ("6x + 4/(x^2)", lambda x: 6 * x + 4 / x ** 2), ("6x − 4/x", lambda x: 6 * x - 4 / x), ("6x + 4", lambda x: 6 * x + 4)],
  "4/x = 4x^{−1}, which differentiates to −4x^{−2}", 2, "rewrite roots and reciprocals",
  [None, "lost the minus sign", "didn't reduce the power", "treated 4/x as 4x"])

# 8 f'(2)
f8 = lambda x: x ** 3 - 2 * x ** 2 + 5 * x
q("f(x) = x^3 − 2x^2 + 5x. Find f'(2).", ["9", "25", "10", "4"],
  checks=val_checks(d(f8, 2), [9, 25, 10, 4], tol=1e-5),
  explain="f'(x) = 3x^2 − 4x + 5, so f'(2) = 12 − 8 + 5 = 9", difficulty=1, style="find f'(a)",
  mis=[None, "sign error on the −4x term", "found f(2)", "dropped the constant 5"], source=SRC)

# 9 gradient zero
f9 = lambda x: x ** 3 - 12 * x
x9 = solve(lambda x: d(f9, x), 0.1, 10)
q("Find the positive x where the gradient of y = x^3 − 12x is zero.", ["2", "4", "2√3", "12"],
  checks=val_checks(x9, [2, 4, 2 * R(3), 12], tol=1e-4),
  explain="3x^2 − 12 = 0, so x^2 = 4 and x = 2", difficulty=2, style="find x",
  mis=[None, "forgot to square root", "differentiated x^3 as x^2", "took x^2 = 12 as x = 12"], source=SRC)

# 10 reverse
q("dy/dx = 6x^2 + 4x − 5. Which could be y?", ["2x^3 + 2x^2 − 5x", "6x^3 + 4x^2 − 5x", "2x^3 + 2x^2 − 5", "2x^3 + 4x^2 − 5x"],
  checks=[lambda g=g: same(lambda x: 6 * x ** 2 + 4 * x - 5, lambda x: d(g, x), XS_ALL) for g in
          [lambda x: 2 * x ** 3 + 2 * x ** 2 - 5 * x, lambda x: 6 * x ** 3 + 4 * x ** 2 - 5 * x, lambda x: 2 * x ** 3 + 2 * x ** 2 - 5, lambda x: 2 * x ** 3 + 4 * x ** 2 - 5 * x]],
  explain="Each term of 2x^3 + 2x^2 − 5x differentiates to the matching term", difficulty=1, style="recognise",
  mis=[None, "kept the coefficients", "left −5 unchanged", "raised the power of 4x but didn't divide"], source=SRC)

# 11 find a
q("y = ax^3 + 3x has gradient 27 at x = 2. Find a.", ["2", "6", "9/4", "3"],
  checks=val_checks(27, [d(lambda t, a=a: a * t ** 3 + 3 * t, 2) for a in (2, 6, 9 / 4, 3)], tol=1e-5),
  explain="dy/dx = 3ax^2 + 3, so 12a + 3 = 27 and a = 2", difficulty=3, style="find the unknown",
  mis=[None, "forgot to multiply by 3 from the power", "dropped the +3", "used 8a for the gradient"], source=SRC)

# 12 spot the error
q("A student writes d/dx (x^2 − 3/x) = 2x − 3x^{-2}. What is the mistake?",
  ["Sign of the second term", "2x should be x", "x^2 shouldn't be differentiated", "The power should be −1"],
  checks=[lambda: d(lambda t: -3 / t, 2) > 0, lambda: d(lambda t: t ** 2, 2) == 2, lambda: d(lambda t: t ** 2, 2) == 0,
          lambda: d(lambda t: -3 / t, 2) == -3 * 2 ** -1],
  explain="−3x^{−1} differentiates to +3x^{−2}, since −3 × −1 = +3", difficulty=2, style="spot the error",
  mis=[None, "blames 2x, which is right", "blames x^2, which should be differentiated", "blames the power, which is right"], source=SRC)

# 13
D("Differentiate y = 5 − 3x + x^3", lambda x: 5 - 3 * x + x ** 3,
  [("3x^2 − 3", lambda x: 3 * x ** 2 - 3), ("3x^2 − 3x", lambda x: 3 * x ** 2 - 3 * x), ("3x^2 − 3 + 5", lambda x: 3 * x ** 2 + 2), ("3x^2 + 3", lambda x: 3 * x ** 2 + 3)],
  "5 gives 0, −3x gives −3, x^3 gives 3x^2", 1, "differentiate",
  [None, "didn't differentiate −3x", "kept the constant 5", "sign error"])

# 14
D("Differentiate y = (x + 4)√x", lambda x: math.sqrt(x) * (x + 4),
  [("(3√x)/2 + 2/√x", lambda x: 1.5 * R(x) + 2 / R(x)), ("(3√x)/2 + 4/√x", lambda x: 1.5 * R(x) + 4 / R(x)),
   ("(3√x)/2 + 2√x", lambda x: 1.5 * R(x) + 2 * R(x)), ("1/(2√x)", lambda x: 1 / (2 * R(x)))],
  "Expand: x^{3/2} + 4x^{1/2}, so dy/dx = (3/2)x^{1/2} + 2x^{−1/2}", 3, "expand brackets",
  [None, "forgot the factor 1/2", "didn't make the power negative", "differentiated each factor and multiplied"], xs=XS)

# 15
D("Differentiate y = (x^2 + 5)/(x^2)", lambda x: (x ** 2 + 5) / x ** 2,
  [("−10/(x^3)", lambda x: -10 / x ** 3), ("−10/x", lambda x: -10 / x), ("1 − 10/(x^3)", lambda x: 1 - 10 / x ** 3), ("10/(x^3)", lambda x: 10 / x ** 3)],
  "y = 1 + 5x^{−2}, so dy/dx = −10x^{−3}", 2, "split a fraction",
  [None, "didn't reduce the power correctly", "kept the constant 1", "lost the minus sign"])

# 16
f16 = lambda x: x ** 2 - 4 / x
q("Find the gradient of y = x^2 − 4/x at x = 2.", ["5", "3", "2", "4"],
  checks=val_checks(d(f16, 2), [5, 3, 2, 4], tol=1e-5),
  explain="dy/dx = 2x + 4/(x^2), so at x = 2 it is 4 + 1 = 5", difficulty=2, style="find f'(a)",
  mis=[None, "sign error on the 4/x term", "gave the y-value", "forgot to differentiate −4/x"], source=SRC)

# 17
q("Which function has derivative 3x^2 − 4/(x^2)?", ["x^3 + 4/x", "x^3 − 4/x", "x^3 − 4/(x^3)", "6x + 8/(x^3)"],
  checks=[lambda g=g: same(lambda x: 3 * x ** 2 - 4 / x ** 2, lambda x: d(g, x), XS_ALL) for g in
          [lambda x: x ** 3 + 4 / x, lambda x: x ** 3 - 4 / x, lambda x: x ** 3 - 4 / x ** 3, lambda x: 6 * x + 8 / x ** 3]],
  explain="d/dx (4x^{−1}) = −4x^{−2}, and d/dx (x^3) = 3x^2", difficulty=3, style="recognise",
  mis=[None, "sign error", "left the power unchanged in the reciprocal", "differentiated again"], source=SRC)
