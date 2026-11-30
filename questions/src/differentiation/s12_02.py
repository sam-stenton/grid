from bank import *
SECTION = "12.2"
SRC = "style of Pure Year 1 Ex 12B"
H = [0.05, 0.1, 0.2, 0.4, 0.7]          # sample values of h


def lim(g, h=1e-7):
    """Value of an expression in h as h -> 0 (evaluated at a tiny h)."""
    return g(h)


def hq(text, options, truth, fns, explain, difficulty, style, mis):
    """Options that are expressions in h: compared with the true expression at several h."""
    q(text, options, checks=fn_checks(truth, fns, H), explain=explain, difficulty=difficulty, style=style, mis=mis, source=SRC)


# 1 recognise the definition (limit of each option compared with f'(x) for f = x^2 at x = 1.5)
f2 = lambda x: x ** 2
x0 = 1.5
q("Which expression, as h → 0, gives the gradient of y = f(x) at x?",
  ["(f(x + h) − f(x))/h", "(f(x + h) − f(x))/(x + h)", "(f(x) − f(x + h))/h", "(f(x + h) + f(x))/h"],
  checks=val_checks(d(f2, x0), [lim(lambda h: (f2(x0 + h) - f2(x0)) / h), lim(lambda h: (f2(x0 + h) - f2(x0)) / (x0 + h)),
                                lim(lambda h: (f2(x0) - f2(x0 + h)) / h), lim(lambda h: (f2(x0 + h) + f2(x0)) / h)], tol=1e-4),
  explain="Change in y over change in x, with the x-change h tending to 0", difficulty=1, style="recognise the limit",
  mis=[None, "divided by x + h instead of h", "subtracted the wrong way round", "added the y-values"], source=SRC)

# 2 expand f(x+h) - f(x) for x^2
xa = 1.7
hq("For f(x) = x^2, simplify f(x + h) − f(x).",
   ["2xh + h^2", "h^2", "2xh", "2x + h"],
   lambda h: (xa + h) ** 2 - xa ** 2,
   [lambda h: 2 * xa * h + h ** 2, lambda h: h ** 2, lambda h: 2 * xa * h, lambda h: 2 * xa + h],
   "(x + h)^2 = x^2 + 2xh + h^2, so subtracting x^2 leaves 2xh + h^2", 2, "expand f(x + h)",
   [None, "(x + h)^2 taken as x^2 + h^2", "dropped the h^2 term", "had already divided by h"])

# 3 expand (x+h)^3
hq("Which is the expansion of (x + h)^3?",
   ["x^3 + 3x^2 h + 3xh^2 + h^3", "x^3 + h^3", "x^3 + 3x^2 h + h^3", "x^3 + 3xh + 3h^2 + h^3"],
   lambda h: (xa + h) ** 3,
   [lambda h: xa ** 3 + 3 * xa ** 2 * h + 3 * xa * h ** 2 + h ** 3, lambda h: xa ** 3 + h ** 3,
    lambda h: xa ** 3 + 3 * xa ** 2 * h + h ** 3, lambda h: xa ** 3 + 3 * xa * h + 3 * h ** 2 + h ** 3],
   "Binomial coefficients 1, 3, 3, 1 with powers of x falling and powers of h rising", 2, "expand f(x + h)",
   [None, "cubed each term separately", "missed the 3xh^2 term", "wrong powers of x and h in the middle terms"])

# 4 quotient for x^2 + 3x
fq = lambda x: x ** 2 + 3 * x
hq("f(x) = x^2 + 3x. Simplify (f(x + h) − f(x))/h.",
   ["2x + 3 + h", "2x + 3", "2x + h", "2xh + 3h + h^2"],
   lambda h: (fq(xa + h) - fq(xa)) / h,
   [lambda h: 2 * xa + 3 + h, lambda h: 2 * xa + 3, lambda h: 2 * xa + h, lambda h: 2 * xa * h + 3 * h + h ** 2],
   "Numerator is 2xh + h^2 + 3h; dividing by h gives 2x + h + 3", 2, "simplify the quotient",
   [None, "let h = 0 too early", "forgot the 3x term's contribution", "forgot to divide by h"])

# 5 limit of an expression
ex5 = lambda h: 6 * xa ** 2 + 4 * xa * h + h ** 2
q("As h → 0, what does 6x^2 + 4xh + h^2 tend to?",
  ["6x^2", "6x^2 + 4x", "4x", "6x^2 + h^2"],
  checks=val_checks(lim(ex5), [6 * xa ** 2, 6 * xa ** 2 + 4 * xa, 4 * xa, 6 * xa ** 2 + 0.3]),
  explain="Every term containing h tends to 0", difficulty=1, style="evaluate the limit",
  mis=[None, "treated 4xh as 4x", "kept only the terms with h", "left an h term in the limit"], source=SRC)

# 6 chord gradient from two points
f6 = lambda x: x ** 2
g6 = (f6(3.1) - f6(3)) / 0.1
q("A(3, 9) and B(3.1, 9.61) lie on y = x^{2}. What is the gradient of the chord AB?",
  ["6.1", "0.61", "6", "3.1"],
  checks=val_checks(g6, [6.1, 0.61, 6, 3.1]),
  explain="Change in y 0.61 over change in x 0.1 gives 6.1", difficulty=1, style="chord gradient",
  mis=[None, "divided by 1 instead of 0.1", "gave the tangent gradient, not the chord", "divided y by x for B"], source=SRC)

# 7 chords tending to the tangent
f7 = lambda x: x ** 2
chords = [(f7(1 + h) - f7(1)) / h for h in (0.5, 0.1, 0.01)]
q("Chords from x = 1 on y = x^2 have gradients 2.5, 2.1, 2.01 as B gets closer to A. Gradient of the tangent at x = 1?",
  ["2", "2.5", "1", "0"],
  checks=val_checks(d(f7, 1), [2, 2.5, 1, 0], tol=1e-5),
  explain="The chord gradients settle on 2, the gradient of the tangent at A", difficulty=1, style="chord gradient",
  mis=[None, "took the first chord gradient", "gave the y-value at x = 1", "thought the limit was 0"], source=SRC)

# 8 recognise limit expression at a point
f8 = lambda x: x ** 2
q("For f(x) = x^2, which limit as h → 0 gives f'(2)?",
  ["((2 + h)^2 − 4)/h", "((2 + h)^2 − 2)/h", "((2 + h)^2 − 4)/(2 + h)", "(4 + h^2 − 4)/h"],
  checks=val_checks(d(f8, 2), [lim(lambda h: ((2 + h) ** 2 - 4) / h), lim(lambda h: ((2 + h) ** 2 - 2) / h),
                               lim(lambda h: ((2 + h) ** 2 - 4) / (2 + h)), lim(lambda h: (4 + h ** 2 - 4) / h)], tol=1e-4),
  explain="Use (f(2 + h) − f(2))/h with f(2) = 4", difficulty=2, style="recognise the limit",
  mis=[None, "subtracted 2 instead of f(2) = 4", "divided by 2 + h instead of h", "(2 + h)^2 expanded as 4 + h^2"], source=SRC)

# 9 spot the error on a first principles line
fl = lambda x: x ** 2
hs = 0.3
q("Sam writes f'(x) = lim (2xh + h^2)/h = lim (2x + h) = 2x + h. What should the last step be?",
  ["Let h → 0 to give 2x", "Divide by 2 to give x + h/2", "Expand the numerator again", "Replace h by 2h to give 2x + 2h"],
  checks=[lambda: close(2 * xa + 1e-9, d(fl, xa), 1e-6), lambda: close((2 * xa + hs) / 2, d(fl, xa)),
          lambda: close((xa + hs) ** 2 - xa ** 2, 2 * xa * hs + hs ** 2) is False, lambda: close(2 * xa + 2 * hs, d(fl, xa))],
  explain="The limit as h → 0 of 2x + h is 2x, so f'(x) = 2x", difficulty=2, style="spot the error",
  mis=[None, "halved the answer for no reason", "the numerator was already correct", "changed h into 2h"], source=SRC)

# 10 constant multiple
f10 = lambda x: 5 * x
hq("For f(x) = 5x, simplify (f(x + h) − f(x))/h.",
   ["5", "5x", "5h", "0"],
   lambda h: (f10(xa + h) - f10(xa)) / h,
   [lambda h: 5, lambda h: 5 * xa, lambda h: 5 * h, lambda h: 0],
   "5(x + h) − 5x = 5h, and 5h/h = 5", 2, "simplify the quotient",
   [None, "left the x in the answer", "forgot to divide by h", "put h = 0 before dividing"])

# 11 3x^2 numerator
f11 = lambda x: 3 * x ** 2
hq("For f(x) = 3x^2, simplify f(x + h) − f(x).",
   ["6xh + 3h^2", "6xh + h^2", "3h^2", "6x + 3h"],
   lambda h: f11(xa + h) - f11(xa),
   [lambda h: 6 * xa * h + 3 * h ** 2, lambda h: 6 * xa * h + h ** 2, lambda h: 3 * h ** 2, lambda h: 6 * xa + 3 * h],
   "3(x^2 + 2xh + h^2) − 3x^2 = 6xh + 3h^2", 2, "expand f(x + h)",
   [None, "didn't multiply h^2 by 3", "dropped the cross term", "had already divided by h"])

# 12 reverse
f12 = lambda x: 4 * x ** 2
q("A first principles proof ends f'(x) = lim (8x + 4h) as h → 0. Which function was differentiated?",
  ["4x^2", "8x", "8x^2", "2x^2"],
  checks=[lambda g=g: same(lambda x: 8 * x, lambda x: d(g, x), XS_ALL) for g in [lambda x: 4 * x ** 2, lambda x: 8 * x, lambda x: 8 * x ** 2, lambda x: 2 * x ** 2]],
  explain="The limit is 8x, and 4x^2 is the function with derivative 8x", difficulty=3, style="reverse",
  mis=[None, "gave the derivative itself", "doubled the coefficient instead of halving", "halved 4 instead of 8"], source=SRC)

# 13 spot the error (verbal)
q("Sam: f(x) = x^2, so f(x + h) − f(x) = x^2 + h^2 − x^2 = h^2. What is Sam's mistake?",
  ["(x + h)^2 is not x^2 + h^2", "(x + h)^2 is x^2 + 2h^2", "He should have subtracted x^2 first", "He should have divided by h first"],
  checks=is_checks(0),
  explain="(x + h)^2 = x^2 + 2xh + h^2, so the middle term 2xh was missed", difficulty=3, style="spot the error",
  mis=[None, "wrong expansion offered", "blames the order of subtraction, which is fine", "blames the order of steps, which is fine"], source=SRC,
  reason="Conceptual: (x+h)^2 expands with a cross term; the other options are wrong expansions or blame correct steps.")

# 14 simplify (4xh + 2h^2)/h
hq("Simplify (4xh + 2h^2)/h.",
   ["4x + 2h", "4x + 2h^2", "4xh + 2h", "4x"],
   lambda h: (4 * xa * h + 2 * h ** 2) / h,
   [lambda h: 4 * xa + 2 * h, lambda h: 4 * xa + 2 * h ** 2, lambda h: 4 * xa * h + 2 * h, lambda h: 4 * xa],
   "Divide each term of the numerator by h", 3, "simplify the quotient",
   [None, "didn't divide the second term", "didn't divide the first term", "set h = 0 before dividing"])

# 15 meaning of f'(a)
q("What does f'(a) represent?",
  ["The gradient of the tangent at x = a", "The value of f at x = a", "Gradient of the chord from x = 0 to x = a", "The area under f up to x = a"],
  checks=is_checks(0),
  explain="f'(a) is the limit of chord gradients: the gradient of the curve at x = a", difficulty=1, style="interpret",
  mis=[None, "confused f' with f", "confused tangent with chord", "confused with integration"], source=SRC,
  reason="Definition of the derivative at a point; wrong options name other quantities.")

# 16 use the derivative of x^2
f16 = lambda x: x ** 2
q("By first principles f'(x) = 2x when f(x) = x^{2}. What is f'(−3)?",
  ["−6", "6", "9", "−3"],
  checks=val_checks(d(f16, -3), [-6, 6, 9, -3], tol=1e-5),
  explain="Substitute x = −3 into 2x", difficulty=1, style="evaluate the limit",
  mis=[None, "dropped the minus sign", "gave f(−3) instead of f'(−3)", "gave the x-value"], source=SRC)

# 17 chord on y = x^3 - 5x at A(-1, 4)
f17 = lambda x: x ** 3 - 5 * x
q("The chord from A(−1, 4) on y = x^3 − 5x to the point at x = −1 + h has gradient h^2 − 3h − 2. What is the gradient at A?",
  ["−2", "2", "0", "−3"],
  checks=val_checks(d(f17, -1), [-2, 2, 0, -3], tol=1e-5),
  explain="As h → 0 the terms in h vanish, leaving −2", difficulty=3, style="chord gradient",
  mis=[None, "sign slip", "dropped the constant too", "took the coefficient of h"], source=SRC)
