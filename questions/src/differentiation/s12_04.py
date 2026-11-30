from bank import *
SECTION = "12.4"
SRC = "style of Pure Year 1 Ex 12D"


def D(text, f, opts, explain, difficulty, style, mis):
    q(text, [o[0] for o in opts], checks=fn_checks(lambda x: d(f, x), [o[1] for o in opts], XS_ALL),
      explain=explain, difficulty=difficulty, style=style, mis=mis, source=SRC)


def solve(g, lo, hi):
    for _ in range(200):
        mid = (lo + hi) / 2
        if (g(lo) < 0) == (g(mid) < 0):
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def V(text, truth, vals, texts, explain, difficulty, style, mis):
    q(text, texts, checks=val_checks(truth, vals, tol=1e-5), explain=explain, difficulty=difficulty, style=style, mis=mis, source=SRC)


# 1
D("Differentiate y = 3x^2 − 5x + 2", lambda x: 3 * x ** 2 - 5 * x + 2,
  [("6x − 5", lambda x: 6 * x - 5), ("6x − 5 + 2", lambda x: 6 * x - 3), ("3x − 5", lambda x: 3 * x - 5), ("6x + 2", lambda x: 6 * x + 2)],
  "3x^2 gives 6x, −5x gives −5, and the constant gives 0", 1, "differentiate",
  [None, "kept the constant 2", "forgot to multiply by the power", "dropped the −5x term and kept the constant"])

# 2
D("Differentiate y = 4x^2 − x", lambda x: 4 * x ** 2 - x,
  [("8x − 1", lambda x: 8 * x - 1), ("8x", lambda x: 8 * x), ("4x − 1", lambda x: 4 * x - 1), ("8x + 1", lambda x: 8 * x + 1)],
  "4x^2 gives 8x and −x gives −1", 1, "differentiate",
  [None, "lost the −x term", "forgot to multiply by the power", "sign error on the x term"])

# 3
f3 = lambda x: 2 * x ** 2 - 3 * x + 1
V("f(x) = 2x^2 − 3x + 1. Find f'(4).", d(f3, 4), [13, 21, 16, 5], ["13", "21", "16", "5"],
  "f'(x) = 4x − 3, so f'(4) = 16 − 3 = 13", 1, "find f'(a)",
  [None, "found f(4)", "dropped the −3", "used 2x − 3"])

# 4 expand brackets
D("Differentiate y = (x + 3)(x − 2)", lambda x: (x + 3) * (x - 2),
  [("2x + 1", lambda x: 2 * x + 1), ("2x − 1", lambda x: 2 * x - 1), ("1", lambda x: 1), ("2x − 5", lambda x: 2 * x - 5)],
  "Expand to x^2 + x − 6, then differentiate: 2x + 1", 2, "expand brackets",
  [None, "sign slip when expanding", "differentiated each bracket and multiplied", "kept the constant −6"])

# 5
D("Differentiate y = (2x − 1)^2 by expanding first", lambda x: (2 * x - 1) ** 2,
  [("8x − 4", lambda x: 8 * x - 4), ("8x", lambda x: 8 * x), ("8x + 4", lambda x: 8 * x + 4), ("4x − 4", lambda x: 4 * x - 4)],
  "(2x − 1)^2 = 4x^2 − 4x + 1, which differentiates to 8x − 4", 2, "expand brackets",
  [None, "missed the middle term when expanding", "sign error on the middle term", "forgot to multiply 4x^2 by 2"])

# 6
f6 = lambda x: x ** 2 - 6 * x + 5
V("The point (2, −3) lies on y = x^2 − 6x + 5. What is the gradient there?", d(f6, 2), [-2, 2, -3, -6], ["−2", "2", "−3", "−6"],
  "dy/dx = 2x − 6, so at x = 2 it is 4 − 6 = −2", 1, "gradient at a point",
  [None, "sign error", "gave the y-value", "dropped the 2x term"])

# 7
f7 = lambda x: x ** 2 - 10 * x + 3
V("Find the value of x where the gradient of y = x^2 − 10x + 3 is zero.", solve(lambda x: d(f7, x), -50, 50),
  [5, 10, -5, 2], ["5", "10", "−5", "2"],
  "dy/dx = 2x − 10 = 0, so x = 5", 2, "find x",
  [None, "forgot to divide by 2", "sign error", "divided 10 by 5"])

# 8
f8 = lambda x: 3 * x ** 2 - 2 * x
V("Find x where the gradient of y = 3x^2 − 2x equals 10.", solve(lambda x: d(f8, x) - 10, -50, 50),
  [2, 4, 5 / 3, 4 / 3], ["2", "4", "5/3", "4/3"],
  "6x − 2 = 10, so 6x = 12 and x = 2", 2, "find x",
  [None, "differentiated 3x^2 as 3x", "forgot the −2 when solving", "sign error moving the −2"])

# 9
D("Differentiate y = 5 − 2x^2", lambda x: 5 - 2 * x ** 2,
  [("−4x", lambda x: -4 * x), ("5 − 4x", lambda x: 5 - 4 * x), ("4x", lambda x: 4 * x), ("−2x", lambda x: -2 * x)],
  "The constant 5 disappears and −2x^2 gives −4x", 1, "differentiate",
  [None, "kept the constant", "sign error", "forgot to multiply by the power"])

# 10
D("Differentiate y = x(3x − 2)", lambda x: x * (3 * x - 2),
  [("6x − 2", lambda x: 6 * x - 2), ("6x^2 − 2x", lambda x: 6 * x ** 2 - 2 * x), ("3x − 2", lambda x: 3 * x - 2), ("3", lambda x: 3 + 0 * x)],
  "Expand to 3x^2 − 2x, then differentiate: 6x − 2", 2, "expand brackets",
  [None, "expanded but didn't differentiate", "forgot to multiply by the power", "differentiated each factor and multiplied"])

# 11 recognise
q("Which function has gradient function 4x − 3?", ["2x^2 − 3x", "4x^2 − 3x", "2x^2 − 3", "4"],
  checks=[lambda g=g: same(lambda x: 4 * x - 3, lambda x: d(g, x), XS_ALL) for g in
          [lambda x: 2 * x ** 2 - 3 * x, lambda x: 4 * x ** 2 - 3 * x, lambda x: 2 * x ** 2 - 3, lambda x: 4 + 0 * x]],
  explain="d/dx (2x^2 − 3x) = 4x − 3", difficulty=2, style="recognise",
  mis=[None, "kept the coefficient 4 of x", "differentiated −3 wrongly", "differentiated again"], source=SRC)

# 12 find b
q("The gradient of y = x^2 + bx + 3 is 7 at x = 2. Find b.", ["3", "5", "7", "11"],
  checks=val_checks(7, [d(lambda t, b=b: t ** 2 + b * t + 3, 2) for b in (3, 5, 7, 11)], tol=1e-5),
  explain="dy/dx = 2x + b, so 4 + b = 7 and b = 3", difficulty=3, style="find the unknown",
  mis=[None, "used x instead of 2x", "forgot to subtract 4", "added 4 instead of subtracting"], source=SRC)

# 13 find a
q("The gradient of y = ax^2 − 5x is 3 at x = 2. Find a.", ["2", "4", "8", "1/2"],
  checks=val_checks(3, [d(lambda t, a=a: a * t ** 2 - 5 * t, 2) for a in (2, 4, 8, 0.5)], tol=1e-5),
  explain="dy/dx = 2ax − 5, so 4a − 5 = 3 and a = 2", difficulty=3, style="find the unknown",
  mis=[None, "used a·x − 5 for the gradient", "forgot to divide by 4", "inverted a"], source=SRC)

# 14
f14 = lambda x: 2 * x ** 2 + 3 * x - 1
V("Find the gradient of y = 2x^2 + 3x − 1 at x = −1.", d(f14, -1), [-1, 7, -2, 3], ["−1", "7", "−2", "3"],
  "dy/dx = 4x + 3, so at x = −1 it is −4 + 3 = −1", 1, "gradient at a point",
  [None, "ignored the sign of x", "gave the y-value", "gave the coefficient of x"])

# 15 spot the error
q("Sam differentiates y = 3x^2 − 4x + 7 and writes dy/dx = 6x − 4 + 7. What is the mistake?",
  ["The constant 7 should disappear", "The constant 7 should become 1", "The −4 should disappear", "The 6x should be 6x + 1"],
  checks=[lambda: d(lambda t: 7 + 0 * t, 1) == 0, lambda: d(lambda t: 7 + 0 * t, 1) == 1,
          lambda: d(lambda t: -4 * t, 1) == 0, lambda: d(lambda t: 3 * t ** 2, 1) == 6 + 1],
  explain="The derivative of a constant is 0, so dy/dx = 6x − 4", difficulty=2, style="spot the error",
  mis=[None, "thinks the derivative of a constant is 1", "treats −4x as a constant", "adds 1 for the constant"], source=SRC)

# 16
D("Differentiate y = (x + 1)(x − 4) + 2x^2", lambda x: (x + 1) * (x - 4) + 2 * x ** 2,
  [("6x − 3", lambda x: 6 * x - 3), ("4x − 3", lambda x: 4 * x - 3), ("6x − 7", lambda x: 6 * x - 7), ("6x + 3", lambda x: 6 * x + 3)],
  "Expand to 3x^2 − 3x − 4, then differentiate: 6x − 3", 3, "expand brackets",
  [None, "differentiated 2x^2 as 2x", "kept the constant −4", "sign error expanding"])

# 17
q("y = x^2 + kx has the same gradient at x = 3 as y = 2x^2 has at x = 1. Find k.", ["−2", "2", "−10", "10"],
  checks=val_checks(d(lambda t: 2 * t ** 2, 1), [d(lambda t, k=k: t ** 2 + k * t, 3) for k in (-2, 2, -10, 10)], tol=1e-5),
  explain="6 + k = 4, so k = −2", difficulty=3, style="find the unknown",
  mis=[None, "worked out 6 − 4", "set 6 + k = −4", "worked out 6 + 4"], source=SRC)
