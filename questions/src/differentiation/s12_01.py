from bank import *
SECTION = "12.1"
SRC_A = "style of Pure Year 1 Ex 12A"
SRC_EX = "style of Pure Year 1 Section 12.1 Example 1"


def tangent(f, a):
    """The tangent to y = f(x) at x = a, from the numerical derivative (so the drawing is honest)."""
    m = d(f, a)
    m = round(m, 6)
    return m, (lambda x, m=m, c=f(a) - m * a: m * x + c)


def grid_plot(xlim, ylim, w=400, h=290):
    p = Plot(xlim=xlim, ylim=ylim, w=w, h=h, grid=True)
    p.xticks([k for k in range(math.ceil(xlim[0]), math.floor(xlim[1]) + 1) if k != 0])
    p.yticks([k for k in range(math.ceil(ylim[0]), math.floor(ylim[1]) + 1) if k != 0])
    return p


def tangent_question(f, a, xlim, ylim, label, stem, opts, vals, mis, explain, difficulty, alt, src=SRC_A, lpos="se"):
    m, t = tangent(f, a)
    p = grid_plot(xlim, ylim)
    p.curve(f).curve(t, style="tan").point(a, f(a), label, pos=lpos)
    q(stem, opts, checks=val_checks(d(f, a), vals), explain=explain, difficulty=difficulty,
      style="read tangent gradient", fig=Fig(p, alt), mis=mis, source=src)


# 1. tangent to y = x^2 - 2x at A(2, 0): gradient 2, through (1, -2) and (3, 2)
tangent_question(lambda x: x * x - 2 * x, 2, (-1.5, 4.5), (-3, 4), "A",
                 "The graph shows y = x^2 − 2x and its tangent at A(2, 0). Use the tangent to find the gradient of the curve at A.",
                 ["2", "1/2", "−2", "−4"], [2, 0.5, -2, -4],
                 [None, "did change in x ÷ change in y", "sign error: the tangent goes up to the right", "gave the tangent's y-intercept"],
                 "The tangent goes through (1, −2) and (3, 2): gradient = 4 ÷ 2 = 2", 1,
                 "A U-shaped curve through O and (2, 0) with a straight line touching it at A(2, 0), passing through (1, −2) and (3, 2)",
                 lpos="nw")

# 2. tangent to y = 8/x at A(2, 4): gradient -2, through (3, 2) and (4, 0)
tangent_question(lambda x: 8 / x, 2, (0, 6.5), (0, 8.5), "A",
                 "The graph shows y = 8/x for x > 0 and its tangent at A(2, 4). Use the tangent to find the gradient of the curve at A.",
                 ["−2", "2", "−1/2", "8"], [-2, 2, -0.5, 8],
                 [None, "ignored the sign: the tangent goes down to the right", "did change in x ÷ change in y", "gave the tangent's y-intercept"],
                 "The tangent goes through (2, 4) and (4, 0): gradient = −4 ÷ 2 = −2", 2,
                 "A decreasing curve y = 8/x with a straight line touching it at A(2, 4), passing through (3, 2) and (4, 0)", lpos="ne")

# 3. tangent to y = √x at A(4, 2): gradient 1/4, through (0, 1) and (8, 3)
tangent_question(lambda x: math.sqrt(x), 4, (-0.5, 9.5), (-0.5, 3.8), "A",
                 "The graph shows y = √x and its tangent at A(4, 2). Use the tangent to find the gradient of the curve at A.",
                 ["1/4", "4", "−1/4", "1/2"], [0.25, 4, -0.25, 0.5],
                 [None, "did change in x ÷ change in y", "sign error: the tangent goes up to the right", "did y ÷ x at A, as if the line went through O"],
                 "The tangent goes through (0, 1) and (4, 2): gradient = 1 ÷ 4 = 1/4", 3,
                 "The curve y = √x with a straight line touching it at A(4, 2), passing through (0, 1) and (8, 3)")

# 4. tangent to y = x^3 - 4x at A(1, -3): gradient -1, through (0, -2) and (-2, 0), where it meets the curve again
tangent_question(lambda x: x ** 3 - 4 * x, 1, (-3, 3), (-5, 4), "A",
                 "The graph shows y = x^3 − 4x and its tangent at A(1, −3). Use the tangent to find the gradient of the curve at A.",
                 ["−1", "1", "−3", "−2"], [-1, 1, -3, -2],
                 [None, "ignored the sign: the tangent goes down to the right", "gave the y-coordinate of A", "gave the tangent's y-intercept"],
                 "The tangent goes through (0, −2) and (1, −3): down 1 for every 1 across, so the gradient is −1", 2,
                 "A cubic curve with a straight line touching it at A(1, −3); the line passes through (0, −2) and meets the curve again at (−2, 0)",
                 src="style of Pure Year 1 Section 12.1 (tangent to y = x^3 − 2x + 1)", lpos="sw")

# 5. which line is the tangent at A? y = 4 - x^2 at A(1, 3)
f5 = lambda x: 4 - x * x
m5, t5 = tangent(f5, 1)
lines5 = [t5, lambda x: 3 - 3 * (x - 1), lambda x: 3.0 + 0 * x, lambda x: 3 - (x - 1)]
alts5 = ["The line through A touches the curve there and does not cross it",
         "The line through A also passes through (2, 0), crossing the curve again",
         "A horizontal line through A, crossing the curve again at (−1, 3)",
         "The line through A also passes through (0, 4), crossing the curve again"]
opts5 = []
for g, alt in zip(lines5, alts5):
    p = Plot(xlim=(-2.5, 3), ylim=(-2, 5), w=400, h=240)
    p.curve(f5).curve(g, style="tan").point(1, 3, "A", pos="ne")
    opts5.append(Fig(p, "The curve y = 4 − x^2 with a line through A(1, 3). " + alt))
q("Which diagram shows the tangent at A(1, 3) to the curve y = 4 − x^2?", opts5,
  checks=fn_checks(lambda x: f5(1) + d(f5, 1) * (x - 1), lines5, xs=XS_ALL),
  explain="A tangent just touches the curve at A; the other lines are chords that cut the curve again",
  difficulty=2, style="recognise the tangent",
  mis=[None, "chose a chord through A and (2, 0)", "thought a tangent is always horizontal", "chose a chord through A and (0, 4)"],
  source=SRC_EX)


# Lettered points on a curve: questions about the sign and size of the gradient
def lettered(f, xlim, ylim, pts, positions):
    p = Plot(xlim=xlim, ylim=ylim, w=400, h=270)
    p.curve(f)
    for (name, x), pos in zip(pts, positions):
        p.point(x, f(x), name, pos=pos)
    return p


# 6. gradient negative: y = x^3 - 3x with A increasing below axis, B decreasing above axis, C minimum, D increasing above
f6 = lambda x: x ** 3 - 3 * x
pts6 = [("A", -1.9), ("B", -0.5), ("C", 1.0), ("D", 2.0)]
fig6 = lettered(f6, (-2.4, 2.4), (-3, 3), pts6, ["e", "ne", "s", "w"])
q("At which marked point is the gradient of the curve negative?", ["B", "A", "C", "D"],
  checks=[lambda x=x: d(f6, x) < -1e-6 for x in (-0.5, -1.9, 1.0, 2.0)],
  explain="At B the curve is going down from left to right, so the gradient there is negative",
  difficulty=1, style="sign of gradient from a graph",
  fig=Fig(fig6, "A cubic curve with a maximum and a minimum. A is low on the left, rising; B is just right of the maximum, falling; C is the minimum; D is on the right, rising"),
  mis=[None, "chose a point below the x-axis (y negative, not the gradient)", "chose the minimum, where the gradient is zero", "chose a point where the curve is rising"],
  source=SRC_A)

# 7. gradient zero: y = x^3 - 3x + 1 with A near (not at) the max, B the y-intercept, C a root, D the minimum
f7 = lambda x: x ** 3 - 3 * x + 1
r7 = 0.0
lo, hi = 0.0, 1.0                     # the root between 0 and 1, by bisection
for _ in range(60):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if f7(lo) * f7(mid) > 0 else (lo, mid)
r7 = (lo + hi) / 2
xs7 = [1.0, -0.55, 0.0, r7]
fig7 = lettered(f7, (-2.2, 2.2), (-2.5, 4), [("A", -0.55), ("B", 0.0), ("C", r7), ("D", 1.0)], ["ne", "ne", "ne", "s"])
q("At which marked point is the gradient of the curve zero?", ["D", "A", "B", "C"],
  checks=[lambda x=x: abs(d(f7, x)) < 1e-6 for x in xs7],
  explain="D is a minimum point: the tangent there is horizontal, so the gradient is 0",
  difficulty=2, style="sign of gradient from a graph",
  fig=Fig(fig7, "A cubic curve. A is just to the right of the maximum, falling; B is where it crosses the y-axis; C is where it crosses the x-axis; D is the minimum"),
  mis=[None, "chose a point near the top, but the curve is already falling there", "chose where the curve crosses the y-axis", "thought the gradient is 0 where y = 0"],
  source=SRC_A)

# 8. greatest gradient: y = x^3 - 3x; A rising gently, B the maximum (highest point), C falling, D rising steeply
f8 = f6
xs8 = {"A": -1.5, "B": -1.0, "C": 0.0, "D": 1.9}
fig8 = lettered(f8, (-2.3, 2.3), (-3, 3), list(xs8.items()), ["w", "n", "ne", "w"])
order8 = ["D", "A", "B", "C"]
q("At which marked point does the curve have the greatest gradient?", order8,
  checks=[lambda k=k: all(d(f8, xs8[k]) > d(f8, xs8[j]) + 1e-6 for j in xs8 if j != k) for k in order8],
  explain="D is where the curve is rising most steeply; at B the curve is highest but the gradient is 0",
  difficulty=3, style="sign of gradient from a graph",
  fig=Fig(fig8, "A cubic curve. A is on the left, rising gently; B is the maximum; C is at O, falling; D is on the right, rising steeply"),
  mis=[None, "rising, but less steeply than at D", "chose the highest point, where the gradient is 0", "chose a steep part going down (negative gradient)"],
  source=SRC_A)

# 9. interval where the gradient is negative: y = x^3 - 3x, turning points at x = ±1, roots 0 and ±√3
f9 = f6
fig9 = Plot(xlim=(-2.4, 2.4), ylim=(-3, 3), w=400, h=260)
s3 = math.sqrt(3)
fig9.curve(f9).point(-1, 2).point(1, -2)
for x, lab, pos in [(-s3, "−√3", "se"), (-1, "−1", "s"), (1, "1", "n"), (s3, "√3", "se")]:   # labels clear of the curve
    fig9.xticks([x], [""]).text(x, 0, lab, pos=pos, size=13)


def same_region(pred, intervals, lo=-2.4, hi=2.4, n=480, eps=0.02):
    """True if pred(x) holds exactly on the union of the open intervals (skipping points close to any endpoint)."""
    ends = [e for iv in intervals for e in iv if abs(e) != math.inf]
    for k in range(n + 1):
        x = lo + (hi - lo) * k / n
        if any(abs(x - e) < eps for e in ends):
            continue
        inside = any(a < x < b for a, b in intervals)
        if pred(x) != inside:
            return False
    return True


neg9 = lambda x: d(f9, x) < 0
iv9 = [[(-1, 1)], [(-math.inf, -1), (1, math.inf)], [(-math.inf, -s3), (0, s3)], [(0, 1)]]
q("The graph shows y = f(x), with turning points at x = −1 and x = 1. For which values of x is the gradient negative?",
  ["−1 < x < 1", "x < −1 or x > 1", "x < −√3 or 0 < x < √3", "0 < x < 1"],
  checks=[lambda iv=iv: same_region(neg9, iv) for iv in iv9],
  explain="The curve goes down from the maximum at x = −1 to the minimum at x = 1",
  difficulty=2, style="sign of gradient from a graph",
  fig=Fig(fig9, "A cubic curve crossing the x-axis at −√3, 0 and √3, with a maximum at x = −1 and a minimum at x = 1"),
  mis=[None, "gave where the gradient is positive", "gave where the curve is below the x-axis", "only took the part below the x-axis"],
  source=SRC_A)

# 10. tangent through two points
f10 = lambda x: x * x + 1
q("The tangent to a curve at the point (2, 5) also passes through (4, 13). What is the gradient of the curve at (2, 5)?",
  ["4", "1/4", "8", "13/4"], checks=val_checks(d(f10, 2), [4, 0.25, 8, 13 / 4]),
  explain="Gradient of the tangent = (13 − 5) ÷ (4 − 2) = 4, and that is the gradient of the curve at (2, 5)",
  difficulty=1, style="gradient from the tangent line",
  mis=[None, "did change in x ÷ change in y", "forgot to divide by the change in x", "did y ÷ x for (4, 13)"], source=SRC_EX)

# 11. tangent equation given
f11 = lambda x: 6 - x * x
q("The line y = 7 − 2x is the tangent to the curve y = 6 − x^2 at (1, 5). What is the gradient of the curve at (1, 5)?",
  ["−2", "7", "2", "5"], checks=val_checks(d(f11, 1), [-2, 7, 2, 5]),
  explain="The gradient of the curve at a point is the gradient of the tangent there: y = 7 − 2x has gradient −2",
  difficulty=1, style="gradient from the tangent line",
  mis=[None, "took the constant term of the tangent", "dropped the minus sign", "gave the y-coordinate of the point"], source=SRC_EX)

# 12. chord gradient with decimals: y = x^3 from (1, 1) to (1.1, 1.331)
f12 = lambda x: x ** 3
ch12 = (f12(1.1) - f12(1)) / 0.1
q("Find the gradient of the chord joining (1, 1) and (1.1, 1.331) on the curve y = x^3.",
  ["3.31", "0.331", "33.1", "1.331"], checks=val_checks(ch12, [3.31, 0.331, 33.1, 1.331]),
  explain="(1.331 − 1) ÷ (1.1 − 1) = 0.331 ÷ 0.1 = 3.31",
  difficulty=1, style="chord gradient",
  mis=[None, "forgot to divide by the change in x", "divided by 0.01 instead of 0.1", "gave the y-coordinate of the second point"],
  source="style of Pure Year 1 Ex 12A Q3")

# 13. chords closing in on A: the limit is the gradient of the tangent
f13 = lambda x: x * x + x
chords13 = [(f13(2 + h) - f13(2)) / h for h in (0.5, 0.1, 0.01, 0.001)]
txt13 = ", ".join(f"{c:.4g}" for c in chords13)
q(f"Chords from A(2, 6) to points B on y = x^2 + x have gradients {txt13} as B moves closer to A. Estimate the gradient of the curve at A.",
  ["5", "5.001", "0", "5.5"], checks=val_checks(d(f13, 2), [5, 5.001, 0, 5.5]),
  explain="As B gets closer to A the chord gradients get closer to 5, the gradient of the tangent at A",
  difficulty=2, style="chords to tangent",
  mis=[None, "gave the last chord, not the value they approach", "thought the gradient shrinks to 0 as the chord shrinks", "used the longest chord"],
  source="style of Pure Year 1 Section 12.1 Example 1")

# 14. chord with h on y = x^2 from (2, 4)
f14 = lambda x: x * x
q("Points P(2, 4) and Q(2 + h, (2 + h)^2) lie on the curve y = x^2. Find the gradient of the chord PQ in terms of h.",
  ["4 + h", "4h + h^2", "4", "2 + h"],
  checks=fn_checks(lambda h: (f14(2 + h) - f14(2)) / h, [lambda h: 4 + h, lambda h: 4 * h + h * h, lambda h: 4 + 0 * h, lambda h: 2 + h]),
  explain="((2 + h)^2 − 4) ÷ h = (4h + h^2) ÷ h = 4 + h",
  difficulty=2, style="chord gradient",
  mis=[None, "forgot to divide by the change in x, h", "let h = 0 too soon: that's the tangent's gradient", "expanded (2 + h)^2 as 4 + 2h + h^2"],
  source="style of Pure Year 1 Ex 12A Q4")

# 15. spot the pattern in estimated gradients of y = x^2 - 2x
f15 = lambda x: x * x - 2 * x
ests15 = ", ".join(f"{round(d(f15, x))}".replace("-", "−") for x in (-1, 0, 1, 2, 3))
q(f"The gradients of y = x^2 − 2x at x = −1, 0, 1, 2, 3 are {ests15}. Which formula gives the gradient at x = p?",
  ["2p − 2", "p^2 − 2p", "2p", "2p + 2"],
  checks=fn_checks(lambda p: d(f15, p), [lambda p: 2 * p - 2, lambda p: p * p - 2 * p, lambda p: 2 * p, lambda p: 2 * p + 2], xs=XS_ALL),
  explain="The gradients go up by 2 each time and are −2 at p = 0, so the gradient is 2p − 2",
  difficulty=3, style="spot the pattern",
  mis=[None, "gave the curve's equation, not its gradient", "missed the −2: the gradient is 0 at p = 1", "sign slip on the constant"],
  source="style of Pure Year 1 Ex 12A Q1")

# 16. interpret a zero gradient (verbal)
q("The gradient of a curve at the point P is 0. What does this tell you about the tangent to the curve at P?",
  ["It is horizontal", "It is vertical", "It passes through O", "It meets the x-axis at P"],
  checks=is_checks(0),
  reason="A tangent with gradient 0 is a horizontal line y = k; it need not pass through O, and P need not be on the x-axis",
  explain="The gradient of the curve at P is the gradient of the tangent at P, and a line with gradient 0 is horizontal",
  difficulty=1, style="interpret",
  mis=[None, "mixed up gradient 0 with an undefined (vertical) gradient", "confused gradient 0 with y-intercept 0", "thought gradient 0 means y = 0 at P"],
  source="Pure Year 1 Section 12.1")

# 17. symmetry: y = x^2 at (3, 9) and (-3, 9)
f17 = lambda x: x * x
q("The gradient of y = x^2 at (3, 9) is 6. What is the gradient of y = x^2 at the point (−3, 9)?",
  ["−6", "6", "−9", "1/6"], checks=val_checks(d(f17, -3), [-6, 6, -9, 1 / 6]),
  explain="The curve is symmetrical about the y-axis: at x = −3 it is going down just as steeply as it goes up at x = 3",
  difficulty=2, style="use symmetry",
  mis=[None, "same height, so assumed the same gradient", "used the y-coordinate", "took the reciprocal"],
  source="style of Pure Year 1 Ex 12A")

# 18. reverse: find P from the chord gradient
f18 = lambda x: x * x
lo, hi = 1.0001, 10.0
for _ in range(80):                    # solve (f(p) - f(1)) / (p - 1) = 2.5 by bisection
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if (f18(mid) - 1) / (mid - 1) < 2.5 else (lo, mid)
q("The chord from A(1, 1) to a point P on y = x^2 has gradient 2.5. Find the x-coordinate of P.",
  ["1.5", "2.5", "1.25", "2.25"], checks=val_checks((lo + hi) / 2, [1.5, 2.5, 1.25, 2.25]),
  explain="Gradient = (p^2 − 1) ÷ (p − 1) = p + 1, which gives p + 1 = 2.5, so p = 1.5",
  difficulty=3, style="chord gradient",
  mis=[None, "gave the gradient, not the x-coordinate", "solved 2p = 2.5, using the tangent's gradient", "gave the y-coordinate of P"],
  source="style of Pure Year 1 Section 12.1 Example 1")
