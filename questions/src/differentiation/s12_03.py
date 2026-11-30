from bank import *
SECTION = "12.3"
SRC = "style of Pure Year 1 Ex 12C"
R = math.sqrt


def D(text, f, opts, explain, difficulty, style, mis, xs=XS_ALL):
    """Differentiate f: opts is a list of (text, function); each compared with the numerical derivative of f."""
    q(text, [o[0] for o in opts], checks=fn_checks(lambda x: d(f, x), [o[1] for o in opts], xs),
      explain=explain, difficulty=difficulty, style=style, mis=mis, source=SRC)


def solve(g, lo, hi):
    """Root of g on [lo, hi] by bisection (g changes sign)."""
    for _ in range(200):
        mid = (lo + hi) / 2
        if (g(lo) < 0) == (g(mid) < 0):
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# 1
D("Differentiate y = x^5", lambda x: x ** 5,
  [("5x^4", lambda x: 5 * x ** 4), ("x^4", lambda x: x ** 4), ("5x^5", lambda x: 5 * x ** 5), ("(x^6)/6", lambda x: x ** 6 / 6)],
  "Multiply by the power, then reduce the power by 1", 1, "differentiate",
  [None, "forgot to multiply by the power", "didn't reduce the power", "integrated instead"])

# 2
D("Find dy/dx when y = x^{-2}", lambda x: x ** -2,
  [("−2x^{-3}", lambda x: -2 * x ** -3), ("−2x^{-1}", lambda x: -2 * x ** -1), ("−x^{-3}", lambda x: -x ** -3), ("2x^{-3}", lambda x: 2 * x ** -3)],
  "−2 × x^{−2−1} = −2x^{−3}", 1, "differentiate",
  [None, "added 1 to the power", "forgot to multiply by −2", "lost the minus sign"])

# 3 rewrite: 1/x^3
D("Differentiate y = 1/(x^3)", lambda x: x ** -3,
  [("−3/(x^4)", lambda x: -3 * x ** -4), ("−3/(x^2)", lambda x: -3 * x ** -2), ("3/(x^4)", lambda x: 3 * x ** -4), ("−1/(2x^2)", lambda x: -1 / (2 * x ** 2))],
  "1/(x^3) = x^{−3}, so dy/dx = −3x^{−4}", 2, "rewrite first",
  [None, "added 1 to the power", "lost the minus sign", "integrated instead"])

# 4 sqrt x
D("Differentiate y = √x", lambda x: math.sqrt(x),
  [("1/(2√x)", lambda x: 1 / (2 * R(x))), ("1/√x", lambda x: 1 / R(x)), ("2√x", lambda x: 2 * R(x)), ("1/(2x√x)", lambda x: 1 / (2 * x * R(x)))],
  "√x = x^{1/2}, so dy/dx = (1/2)x^{−1/2}", 1, "rewrite first",
  [None, "forgot the factor 1/2", "inverted the power", "took the power to −3/2"], xs=XS)

# 5 1/sqrt x
D("Differentiate y = 1/√x", lambda x: x ** -0.5,
  [("−1/(2x√x)", lambda x: -0.5 * x ** -1.5), ("1/(2x√x)", lambda x: 0.5 * x ** -1.5), ("−1/(2√x)", lambda x: -0.5 * x ** -0.5), ("−1/(x√x)", lambda x: -x ** -1.5)],
  "1/√x = x^{−1/2}, so dy/dx = −(1/2)x^{−3/2}", 2, "rewrite first",
  [None, "lost the minus sign", "didn't reduce the power", "forgot the factor 1/2"], xs=XS)

# 6 f'(2) for x^4
f6 = lambda x: x ** 4
q("f(x) = x^{4}. Find f'(2).", ["32", "16", "8", "64"],
  checks=val_checks(d(f6, 2), [32, 16, 8, 64], tol=1e-5),
  explain="f'(x) = 4x^3, so f'(2) = 4 × 8 = 32", difficulty=1, style="find f'(a)",
  mis=[None, "found f(2)", "forgot to multiply by the power", "didn't reduce the power"], source=SRC)

# 7 f'(2) for 3/x^2
f7 = lambda x: 3 / x ** 2
q("f(x) = 3/(x^2). Find f'(2).", ["−3/4", "3/4", "−3", "3/8"],
  checks=val_checks(d(f7, 2), [-0.75, 0.75, -3, 0.375], tol=1e-5),
  explain="f(x) = 3x^{−2}, f'(x) = −6x^{−3} = −6/(x^3), so f'(2) = −6/8", difficulty=2, style="find f'(a)",
  mis=[None, "lost the minus sign", "added 1 to the power", "forgot to multiply by −2"], source=SRC)

# 8 which function has derivative
q("Which function has derivative 5x^4?", ["x^5", "5x^5", "(x^5)/5", "20x^3"],
  checks=[lambda g=g: same(lambda x: 5 * x ** 4, lambda x: d(g, x), XS_ALL) for g in
          [lambda x: x ** 5, lambda x: 5 * x ** 5, lambda x: x ** 5 / 5, lambda x: 20 * x ** 3]],
  explain="d/dx (x^5) = 5x^4", difficulty=2, style="recognise",
  mis=[None, "kept the 5 as a coefficient", "divided by the power twice", "differentiated again"], source=SRC)

# 9 find a
a_true = 5
q("y = ax^3 and dy/dx = 15x^{2}. Find a.", ["5", "15", "3", "45"],
  checks=[lambda a=a: same(lambda x: 15 * x ** 2, lambda x, a=a: d(lambda t: a * t ** 3, x), XS_ALL) for a in (5, 15, 3, 45)],
  explain="dy/dx = 3ax^2, so 3a = 15 and a = 5", difficulty=2, style="find the unknown",
  mis=[None, "took a as the coefficient of the derivative", "took a as the power", "multiplied 15 by 3"], source=SRC)

# 10 find n
q("y = 2x^n and dy/dx = 10x^{4}. Find n.", ["5", "4", "10", "6"],
  checks=[lambda n=n: same(lambda x: 10 * x ** 4, lambda x, n=n: d(lambda t: 2 * t ** n, x), XS_ALL) for n in (5, 4, 10, 6)],
  explain="dy/dx = 2n x^{n−1}: n − 1 = 4 so n = 5 (and 2n = 10)", difficulty=3, style="find the unknown",
  mis=[None, "took n as the power in dy/dx", "took n from the coefficient", "added 2 to the power"], source=SRC)

# 11 spot the error
q("Sam says d/dx (x^{-3}) = −3x^{-2}. What is Sam's mistake?",
  ["Added 1 to the power", "Forgot to multiply by −3", "Should have been +3x^{-2}", "Didn't change the power"],
  checks=[lambda: (-3) + 1 == -2, lambda: -3 == 1, lambda: d(lambda t: t ** -3, 2) > 0, lambda: -2 == -3],
  explain="The power should become −3 − 1 = −4, giving −3x^{−4}", difficulty=3, style="spot the error",
  mis=[None, "blames the coefficient, which Sam got right", "blames the sign, which is right", "claims the power stayed the same"], source=SRC)

# 12 find x where gradient is k
f12 = lambda x: 2 * x ** 3
x12 = solve(lambda x: d(f12, x) - 24, 0.1, 10)
q("y = 2x^{3}. Find the positive value of x where the gradient is 24.", ["2", "4", "2√2", "12"],
  checks=val_checks(x12, [2, 4, 2 * R(2), 12], tol=1e-4),
  explain="dy/dx = 6x^2 = 24, so x^2 = 4 and x = 2", difficulty=3, style="find x",
  mis=[None, "forgot to square root", "differentiated 2x^3 as 3x^2", "divided 24 by 2 only"], source=SRC)

# 13 fractional power value
f13 = lambda x: x ** 1.5
q("f(x) = x^{3/2}. Find f'(4).", ["3", "6", "8", "3/4"],
  checks=val_checks(d(f13, 4), [3, 6, 8, 0.75], tol=1e-5),
  explain="f'(x) = (3/2)x^{1/2}, so f'(4) = (3/2) × 2 = 3", difficulty=2, style="find f'(a)",
  mis=[None, "didn't take the square root of 4", "found f(4)", "used the power −1/2"], source=SRC)

# 14 reciprocal with coefficient
D("Differentiate y = 5/x", lambda x: 5 / x,
  [("−5/(x^2)", lambda x: -5 / x ** 2), ("5/(x^2)", lambda x: 5 / x ** 2), ("−5/x", lambda x: -5 / x), ("−1/(5x^2)", lambda x: -1 / (5 * x ** 2))],
  "5/x = 5x^{−1}, so dy/dx = −5x^{−2}", 1, "rewrite first",
  [None, "lost the minus sign", "didn't reduce the power", "put the 5 in the denominator"])

# 15 x sqrt x
D("Differentiate y = 2x√x", lambda x: 2 * x * math.sqrt(x),
  [("3√x", lambda x: 3 * R(x)), ("2√x", lambda x: 2 * R(x)), ("3x√x", lambda x: 3 * x * R(x)), ("(4√x)/3", lambda x: 4 * R(x) / 3)],
  "2x√x = 2x^{3/2}, so dy/dx = 3x^{1/2}", 3, "rewrite first",
  [None, "differentiated x and √x separately", "didn't reduce the power", "divided by the power instead"], xs=XS)

# 16 f'(-2) for 1/x
f16 = lambda x: 1 / x
q("f(x) = 1/x. Find f'(−2).", ["−1/4", "1/4", "1/2", "−1"],
  checks=val_checks(d(f16, -2), [-0.25, 0.25, 0.5, -1], tol=1e-5),
  explain="f(x) = x^{−1}, f'(x) = −x^{−2} = −1/(x^2), so f'(−2) = −1/4", difficulty=1, style="find f'(a)",
  mis=[None, "lost the minus sign", "didn't reduce the power", "added 1 to the power"], source=SRC)

# 17 x^{2/3}
D("Differentiate y = x^{2/3}", lambda x: x ** (2 / 3),
  [("(2x^{-1/3})/3", lambda x: 2 * x ** (-1 / 3) / 3), ("(2x^{1/3})/3", lambda x: 2 * x ** (1 / 3) / 3), ("(3x^{-1/3})/2", lambda x: 3 * x ** (-1 / 3) / 2), ("(2x^{-2/3})/3", lambda x: 2 * x ** (-2 / 3) / 3)],
  "Multiply by 2/3 and subtract 1 from the power: 2/3 − 1 = −1/3", 2, "differentiate",
  [None, "added 1 to the power", "used 3/2 instead of 2/3", "didn't reduce the power"], xs=XS)
