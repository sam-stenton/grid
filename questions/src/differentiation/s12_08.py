from bank import *

SECTION = "12.8"
SRC = "style of Pure Year 1 Ex 12H"


def solve(g, lo, hi):
    a, b = lo, hi
    for _ in range(200):
        m = (a + b) / 2
        if (g(a) <= 0) == (g(m) <= 0):
            a = m
        else:
            b = m
    return (a + b) / 2


def second(f, opts, xs=XS_ALL):
    return fn_checks(lambda x: d2(f, x), opts, xs)


# 1
f = lambda x: x**4 - 3*x**2 + 5
q("Find d²y/dx² when y = x^4 − 3x^2 + 5", ["12x^2 − 6", "4x^3 − 6x", "12x^2 − 6x", "12x^2 + 6"],
  checks=second(f, [lambda x: 12*x**2 - 6, lambda x: 4*x**3 - 6*x, lambda x: 12*x**2 - 6*x, lambda x: 12*x**2 + 6]),
  explain="dy/dx = 4x^3 − 6x, then d²y/dx² = 12x^2 − 6", difficulty=1, style="second derivative",
  mis=[None, "stopped after one differentiation", "didn't differentiate the −6x term the second time", "sign slip on the constant"], source=SRC)

# 2
f = lambda x: 2*x**3 - 5*x**2 + x
q("Find f''(x) when f(x) = 2x^3 − 5x^2 + x", ["12x − 10", "6x^2 − 10x + 1", "12x − 5", "12x + 10"],
  checks=second(f, [lambda x: 12*x - 10, lambda x: 6*x**2 - 10*x + 1, lambda x: 12*x - 5, lambda x: 12*x + 10]),
  explain="f'(x) = 6x^2 − 10x + 1, so f''(x) = 12x − 10", difficulty=1, style="second derivative",
  mis=[None, "stopped after one differentiation", "differentiated −5x^2 as −5x", "sign slip"], source=SRC)

# 3
f = lambda x: x**3 - 4*x
q("Find f''(2) when f(x) = x^3 − 4x", ["12", "8", "6", "0"],
  checks=val_checks(d2(f, 2), [12, 8, 6, 0]),
  explain="f'(x) = 3x^2 − 4, f''(x) = 6x, so f''(2) = 12", difficulty=1, style="value of f''(a)",
  mis=[None, "found f'(2) instead", "forgot to substitute x = 2", "substituted into f(x)"], source=SRC)

# 4
f = lambda x: 6 / x
q("Find d²y/dx² when y = 6/x", ["12/x^3", "−6/x^2", "−12/x^3", "12/x^2"],
  checks=second(f, [lambda x: 12/x**3, lambda x: -6/x**2, lambda x: -12/x**3, lambda x: 12/x**2]),
  explain="y = 6x^{−1}, dy/dx = −6x^{−2}, d²y/dx² = 12x^{−3}", difficulty=2, style="rewrite first",
  mis=[None, "stopped after one differentiation", "lost a minus sign in the second step", "didn't reduce the power"], source=SRC)

# 5
f = lambda x: 4 * x**0.5
q("Find f''(x) when f(x) = 4√x", ["−1/(x√x)", "1/(x√x)", "−1/(2x√x)", "−1/√x"],
  checks=second(f, [lambda x: -x**-1.5, lambda x: x**-1.5, lambda x: -0.5*x**-1.5, lambda x: -x**-0.5], XS),
  explain="f = 4x^{1/2}, f' = 2x^{−1/2}, f'' = −x^{−3/2}", difficulty=3, style="rewrite first",
  mis=[None, "lost the minus sign (−1/2 × 2)", "multiplied by −1/2 but forgot the 2 in f'", "didn't reduce the power the second time"], source=SRC)

# 6
f = lambda x: x**4 - 2*x**3
q("Find f''(−1) when f(x) = x^4 − 2x^3", ["24", "0", "−24", "12"],
  checks=val_checks(d2(f, -1), [24, 0, -24, 12]),
  explain="f''(x) = 12x^2 − 12x, so f''(−1) = 12 + 12 = 24", difficulty=2, style="value of f''(a)",
  mis=[None, "treated −12x as −12 at x = −1", "took (−1)^2 as −1", "forgot the second term"], source=SRC)

# 7
fs = [lambda x: 6*x**2 + 3, lambda x: 12 + 0*x, lambda x: 12*x**2, lambda x: 24*x]
q("f''(x) = 12x. Which could be f'(x)?", ["6x^2 + 3", "12", "12x^2", "24x"],
  checks=[lambda g=g: all(close(d(g, x), 12*x, 1e-4) for x in XS_ALL) for g in fs],
  explain="Differentiating f'(x) must give 12x: 6x^2 + 3 does", difficulty=2, style="reverse",
  mis=[None, "differentiated 12x instead of reversing", "reversed without dividing by 2", "differentiated the wrong way: doubled"], source=SRC)

# 8
q("What does d²y/dx² mean?", ["Differentiate y twice with respect to x", "Square dy/dx", "Differentiate y^2 with respect to x", "Differentiate y once, then halve it"],
  checks=is_checks(0), reason="verbal notation question: d²y/dx² is the second derivative of y with respect to x",
  explain="d²y/dx² is the derivative of dy/dx, the second derivative", difficulty=2, style="notation",
  mis=[None, "reads the 2 as squaring dy/dx", "reads the 2 as squaring y", "reads the 2 as dividing by 2"], source=SRC)

# 9
f = lambda x: x**3 + 2*x**2
q("Ana says d²y/dx² = 6x^2 + 4 for y = x^3 + 2x^2. What is the correct d²y/dx²?",
  ["6x + 4", "6x^2 + 4", "3x^2 + 4x", "6x + 2"],
  checks=second(f, [lambda x: 6*x + 4, lambda x: 6*x**2 + 4, lambda x: 3*x**2 + 4*x, lambda x: 6*x + 2]),
  explain="dy/dx = 3x^2 + 4x, so d²y/dx² = 6x + 4: the power of 3x^2 must reduce", difficulty=2, style="spot the error",
  mis=[None, "Ana's answer: didn't reduce the power of 3x^2", "stopped after one differentiation", "differentiated 4x as 2"], source=SRC)

# 10
f = lambda x: 7*x**5
q("Find d²y/dx² when y = 7x^5", ["140x^3", "35x^4", "140x^4", "70x^3"],
  checks=second(f, [lambda x: 140*x**3, lambda x: 35*x**4, lambda x: 140*x**4, lambda x: 70*x**3]),
  explain="dy/dx = 35x^4, d²y/dx² = 140x^3", difficulty=1, style="second derivative",
  mis=[None, "stopped after one differentiation", "didn't reduce the power the second time", "multiplied by 2 for 'second'"], source=SRC)

# 11
f = lambda x: x**1.5
q("Find f''(4) when f(x) = x^{3/2}", ["3/8", "3/4", "3", "3/16"],
  checks=val_checks(d2(f, 4), [3/8, 3/4, 3, 3/16]),
  explain="f' = (3/2)x^{1/2}, f'' = (3/4)x^{−1/2} = (3/4) ÷ 2 = 3/8", difficulty=3, style="value of f''(a)",
  mis=[None, "forgot that 4^{−1/2} = 1/2", "found f'(4) instead", "treated x^{−1/2} as 1/x"], source=SRC)

# 12
a12 = solve(lambda a: d2(lambda t: a*t**3 + 2*t, 2) - 24, -50, 50)
q("y = ax^3 + 2x and d²y/dx² = 24 when x = 2. Find a", ["2", "4", "3", "1"],
  checks=val_checks(a12, [2, 4, 3, 1]),
  explain="d²y/dx² = 6ax = 12a = 24, so a = 2", difficulty=3, style="find the unknown",
  mis=[None, "forgot to substitute x: 6a = 24", "used x^3 = 8 instead of x = 2: 8a = 24", "treated 6ax as 24a"], source=SRC)

# 13
f = lambda x: 2*x**3 - 12*x**2 + x
x13 = solve(lambda x: d2(f, x), -20, 20)
q("For y = 2x^3 − 12x^2 + x, at which value of x is d²y/dx² = 0?", ["x = 2", "x = 4", "x = 1", "x = −2"],
  checks=val_checks(x13, [2, 4, 1, -2]),
  explain="d²y/dx² = 12x − 24 = 0, so x = 2", difficulty=2, style="find x for f''",
  mis=[None, "solved 12x − 24 = 0 as 12x = 48", "arithmetic slip: 12x = 12", "sign slip: 12x = −24"], source=SRC)

# 14
f = lambda x: 5*x**2 - 7*x + 1
q("Find f''(3) when f(x) = 5x^2 − 7x + 1", ["10", "23", "5", "30"],
  checks=val_checks(d2(f, 3), [10, 23, 5, 30]),
  explain="f'(x) = 10x − 7, so f''(x) = 10 for every x", difficulty=1, style="value of f''(a)",
  mis=[None, "found f'(3) instead", "halved instead of differentiating", "kept the x: 10x at x = 3"], source=SRC)

# 15
f = lambda x: (2*x + 1)**2
q("Expand y = (2x + 1)^2 and find d²y/dx²", ["8", "4", "8x + 4", "2"],
  checks=second(f, [lambda x: 8 + 0*x, lambda x: 4 + 0*x, lambda x: 8*x + 4, lambda x: 2 + 0*x]),
  explain="y = 4x^2 + 4x + 1, dy/dx = 8x + 4, d²y/dx² = 8", difficulty=2, style="expand first",
  mis=[None, "differentiated the bracket as 2(2x + 1) = 4x + 2", "stopped after one differentiation", "differentiated the inside twice"], source=SRC)

# 16
f = lambda x: x**2 + 16 / x
q("Find d²y/dx² at x = 2 when y = x^2 + 16/x", ["6", "−2", "10", "4"],
  checks=val_checks(d2(f, 2), [6, -2, 10, 4]),
  explain="y = x^2 + 16x^{−1}, y'' = 2 + 32x^{−3} = 2 + 4 = 6", difficulty=3, style="value of f''(a)",
  mis=[None, "sign slip: 32x^{−3} taken as negative", "used x^{−2} in the second term", "forgot to multiply by −2 in the second step"], source=SRC)

# 17
q("f''(x) > 0 for all x in an interval. What does that tell you about the curve there?",
  ["The gradient is increasing", "The curve is increasing", "The curve has a maximum", "The gradient is positive"],
  checks=is_checks(0), reason="verbal: f'' is the rate of change of the gradient, so f'' > 0 means the gradient is increasing",
  explain="f'' is the rate of change of the gradient, so f'' > 0 means the gradient is increasing", difficulty=2, style="interpret",
  mis=[None, "confuses f'' > 0 with f' > 0", "thinks f'' > 0 gives a maximum", "confuses f'' > 0 with f' > 0 (gradient positive)"], source=SRC)
