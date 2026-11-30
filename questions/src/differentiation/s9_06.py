from bank import *
SECTION = "9.6"

sin, cos, tan, pi, sqrt, atan, asin, acos = math.sin, math.cos, math.tan, math.pi, math.sqrt, math.atan, math.asin, math.acos
sec = lambda x: 1 / cos(x)
cosec = lambda x: 1 / sin(x)
cot = lambda x: 1 / tan(x)
SRC = "style of Pure Year 2 Ex 9F"
XSM = [0.12, 0.31, 0.5, -0.2, -0.45, 0.6]      # |x| < 1 for arcsin / arccos
XT = [0.21, 0.4, 0.77, 1.1, 1.3, 2.0]          # away from asymptotes of tan 2x, tan 3x ... mostly; same() skips failures


def fc(f, opts, xs=XS):
    return fn_checks(lambda x: d(f, x), opts, xs)


# ---- differentiate the standard results with a coefficient k
f = lambda x: tan(3 * x)
q("Differentiate y = tan 3x",
  ["3 sec^2 3x", "sec^2 3x", "3 sec 3x tan 3x", "−3 cosec^2 3x"],
  checks=fc(f, [lambda x: 3 * sec(3 * x) ** 2, lambda x: sec(3 * x) ** 2, lambda x: 3 * sec(3 * x) * tan(3 * x), lambda x: -3 * cosec(3 * x) ** 2], XT),
  explain="d/dx (tan kx) = k sec^2 kx", difficulty=1, style="differentiate",
  mis=[None, "forgot the factor k", "used the derivative of sec", "used the derivative of cot"], source=SRC)

f = lambda x: sec(2 * x)
q("Differentiate y = sec 2x",
  ["2 sec 2x tan 2x", "sec 2x tan 2x", "2 sec^2 2x", "−2 sec 2x tan 2x"],
  checks=fc(f, [lambda x: 2 * sec(2 * x) * tan(2 * x), lambda x: sec(2 * x) * tan(2 * x), lambda x: 2 * sec(2 * x) ** 2, lambda x: -2 * sec(2 * x) * tan(2 * x)], XT),
  explain="d/dx (sec kx) = k sec kx tan kx", difficulty=1, style="differentiate",
  mis=[None, "forgot the factor k", "used the derivative of tan", "sign error (mixed with cosec)"], source=SRC)

q("Find the gradient of y = cosec x at x = π/6",
  ["−2√3", "2√3", "−4", "−2"],
  checks=val_checks(d(cosec, pi / 6), [-2 * sqrt(3), 2 * sqrt(3), -4, -2]),
  explain="dy/dx = −cosec x cot x = −2 × √3 at x = π/6", difficulty=2, style="quick value",
  mis=[None, "dropped the minus sign", "used −cosec^2 x (the cot result)", "forgot the cot x factor"], source=SRC)

# ---- recognise
q("Which function has derivative sec^2 x?",
  ["tan x", "sec x", "cot x", "−cosec x"],
  checks=[lambda g=g: same(lambda x: d(g, x), lambda x: sec(x) ** 2, XT) for g in [tan, sec, cot, lambda x: -cosec(x)]],
  explain="d/dx (tan x) = sec^2 x", difficulty=1, style="recognise",
  mis=[None, "chose sec x (derivative sec x tan x)", "chose cot x (derivative −cosec^2 x)", "chose −cosec x (derivative cosec x cot x)"], source=SRC)

q("Which function has derivative −cosec x cot x?",
  ["cosec x", "sec x", "cot x", "−cosec x"],
  checks=[lambda g=g: same(lambda x: d(g, x), lambda x: -cosec(x) * cot(x), XT) for g in [cosec, sec, cot, lambda x: -cosec(x)]],
  explain="d/dx (cosec x) = −cosec x cot x", difficulty=1, style="recognise",
  mis=[None, "chose sec x (derivative sec x tan x)", "chose cot x (derivative −cosec^2 x)", "sign error: derivative of −cosec x has a plus"], source=SRC)

# ---- quick values
f = lambda x: tan(2 * x)
q("f(x) = tan 2x. Find f'(π/8)",
  ["4", "2", "2√2", "√2"],
  checks=val_checks(d(f, pi / 8), [4, 2, 2 * sqrt(2), sqrt(2)]),
  explain="f'(x) = 2 sec^2 2x; at π/8, sec^2 (π/4) = 2, so f'(π/8) = 4", difficulty=1, style="quick value",
  mis=[None, "forgot the factor 2", "forgot to square the secant", "forgot the factor 2 and the square"], source=SRC)

f = lambda x: sec(x)
q("Find the gradient of y = sec x at x = π/3",
  ["2√3", "4", "√3", "−2√3"],
  checks=val_checks(d(f, pi / 3), [2 * sqrt(3), 4, sqrt(3), -2 * sqrt(3)]),
  explain="sec x tan x = 2 × √3 at x = π/3", difficulty=1, style="quick value",
  mis=[None, "used sec^2 x (the tan result)", "forgot the sec x factor", "sign error"], source=SRC)

f = lambda x: -3 * cot(x)
q("Find the gradient of y = −3 cot x at x = π/4",
  ["6", "−6", "3", "−3"],
  checks=val_checks(d(f, pi / 4), [6, -6, 3, -3]),
  explain="dy/dx = 3 cosec^2 x, and cosec^2 (π/4) = 2, so the gradient is 6", difficulty=2, style="quick value",
  mis=[None, "sign error: lost the minus from −3", "forgot to square cosec x (used √2)", "forgot cosec^2 (π/4) = 2"], source=SRC)

# ---- solve for x
f = lambda x: tan(x)
q("y = tan x has gradient 2 for 0 < x < π/2. Find x",
  ["π/4", "π/3", "arctan 2", "arctan(1/2)"],
  checks=[lambda v=v: close(d(tan, v), 2, 1e-5) for v in [pi / 4, pi / 3, atan(2), atan(0.5)]],
  explain="sec^2 x = 2, so cos^2 x = 1/2, giving x = π/4", difficulty=2, style="solve for x",
  mis=[None, "solved sec x = 2 (forgot the square)", "solved tan x = 2", "thought sec^2 x = 1 + tan x"], source=SRC)

# ---- rewrite first
f = lambda x: cos(x) / sin(x)
q("Differentiate y = (cos x)/(sin x)",
  ["−cosec^2 x", "cosec^2 x", "−sec^2 x", "−cosec x cot x"],
  checks=fc(f, [lambda x: -cosec(x) ** 2, lambda x: cosec(x) ** 2, lambda x: -sec(x) ** 2, lambda x: -cosec(x) * cot(x)], XT),
  explain="(cos x)/(sin x) = cot x, so dy/dx = −cosec^2 x", difficulty=2, style="rewrite first",
  mis=[None, "dropped the minus sign", "used sec instead of cosec", "used the derivative of cosec"], source=SRC)

f = lambda x: 1 / sin(3 * x)
q("Differentiate y = 1/(sin 3x)",
  ["−3 cosec 3x cot 3x", "−3 cosec^2 3x", "3 cosec 3x cot 3x", "−cosec 3x cot 3x"],
  checks=fc(f, [lambda x: -3 * cosec(3 * x) * cot(3 * x), lambda x: -3 * cosec(3 * x) ** 2, lambda x: 3 * cosec(3 * x) * cot(3 * x), lambda x: -cosec(3 * x) * cot(3 * x)], XT),
  explain="1/(sin 3x) = cosec 3x, so dy/dx = −3 cosec 3x cot 3x", difficulty=2, style="rewrite first",
  mis=[None, "used the derivative of cot", "dropped the minus sign", "forgot the factor 3"], source=SRC)

# ---- chain / product
f = lambda x: tan(x) ** 3
q("Differentiate y = tan^3 x",
  ["3 tan^2 x sec^2 x", "3 tan^2 x", "3 sec^2 3x", "3 sec^2 x"],
  checks=fc(f, [lambda x: 3 * tan(x) ** 2 * sec(x) ** 2, lambda x: 3 * tan(x) ** 2, lambda x: 3 * sec(3 * x) ** 2, lambda x: 3 * sec(x) ** 2], XT),
  explain="Chain rule: 3 (tan x)^2 × sec^2 x", difficulty=3, style="chain rule",
  mis=[None, "forgot the inner derivative sec^2 x", "read tan^3 x as tan 3x", "differentiated tan x and lost the power"], source="style of Pure Year 2 Ex 9F (Example 15b)")

f = lambda x: x * sec(x)
q("Differentiate y = x sec x",
  ["sec x + x sec x tan x", "sec x tan x", "sec x + x sec^2 x", "x sec x tan x"],
  checks=fc(f, [lambda x: sec(x) + x * sec(x) * tan(x), lambda x: sec(x) * tan(x), lambda x: sec(x) + x * sec(x) ** 2, lambda x: x * sec(x) * tan(x)], XT),
  explain="Product rule: 1 × sec x + x × sec x tan x", difficulty=3, style="product rule",
  mis=[None, "differentiated both factors and multiplied", "used the derivative of tan for sec", "forgot the first product term"], source="style of Pure Year 2 Ex 9F (Example 15a)")

# ---- spot the error / reverse
f = lambda x: cosec(3 * x)
q("A student says d/dx (cosec 3x) = 3 cosec 3x cot 3x. What should it be?",
  ["−3 cosec 3x cot 3x", "−cosec 3x cot 3x", "3 cosec^2 3x", "−3 cosec^2 3x"],
  checks=fc(f, [lambda x: -3 * cosec(3 * x) * cot(3 * x), lambda x: -cosec(3 * x) * cot(3 * x), lambda x: 3 * cosec(3 * x) ** 2, lambda x: -3 * cosec(3 * x) ** 2], XT),
  explain="The student missed the minus sign: d/dx (cosec kx) = −k cosec kx cot kx", difficulty=2, style="spot the error",
  mis=[None, "also dropped the factor 3", "used the cot pattern without the minus", "used the derivative of cot"], source=SRC)

a_true = 3
q("y = a tan 2x and dy/dx = 6 sec^2 2x. Find a",
  ["3", "6", "12", "8"],
  checks=[lambda a=a: same(lambda x: d(lambda t: a * tan(2 * t), x), lambda x: 6 * sec(2 * x) ** 2, XT) for a in [3, 6, 12, 8]],
  explain="dy/dx = 2a sec^2 2x, so 2a = 6 and a = 3", difficulty=2, style="reverse",
  mis=[None, "forgot the factor 2 from the chain rule", "multiplied by 2 instead of dividing", "added 2 instead of dividing"], source=SRC)

# ---- inverse trig
f = lambda x: asin(x)
q("Differentiate y = arcsin x",
  ["1/√(1 − x^2)", "−1/√(1 − x^2)", "1/(1 + x^2)", "1/√(1 + x^2)"],
  checks=fc(f, [lambda x: 1 / sqrt(1 - x * x), lambda x: -1 / sqrt(1 - x * x), lambda x: 1 / (1 + x * x), lambda x: 1 / sqrt(1 + x * x)], XSM),
  explain="Standard result: d/dx (arcsin x) = 1/√(1 − x^2)", difficulty=1, style="recognise",
  mis=[None, "used the arccos result", "used the arctan result", "sign slip inside the root"], source="style of Pure Year 2 Ex 9F (Example 18)")

q("Which function has derivative −cosec^2 x?",
  ["cot x", "−cot x", "cosec x", "−tan x"],
  checks=[lambda g=g: same(lambda x: d(g, x), lambda x: -cosec(x) ** 2, XT) for g in [cot, lambda x: -cot(x), cosec, lambda x: -tan(x)]],
  explain="d/dx (cot x) = −cosec^2 x", difficulty=1, style="recognise",
  mis=[None, "sign error: derivative of −cot x has a plus", "chose cosec x (derivative −cosec x cot x)", "chose −tan x (derivative −sec^2 x)"], source=SRC)

f = lambda x: asin(x * x)
q("Differentiate y = arcsin x^2",
  ["2x/√(1 − x^4)", "1/√(1 − x^4)", "2x/√(1 − x^2)", "2x/√(1 + x^4)"],
  checks=fc(f, [lambda x: 2 * x / sqrt(1 - x ** 4), lambda x: 1 / sqrt(1 - x ** 4), lambda x: 2 * x / sqrt(1 - x * x), lambda x: 2 * x / sqrt(1 + x ** 4)], XSM),
  explain="Chain rule with u = x^2: 1/√(1 − u^2) × 2x", difficulty=3, style="chain rule",
  mis=[None, "forgot the inner derivative 2x", "didn't square the inner function", "sign slip inside the root"], source="style of Pure Year 2 Ex 9F (Example 19)")

f = lambda x: acos(x)
q("Find the gradient of y = arccos x at x = 1/2",
  ["−2/√3", "2/√3", "−√2", "−4/3"],
  checks=val_checks(d(f, 0.5), [-2 / sqrt(3), 2 / sqrt(3), -sqrt(2), -4 / 3]),
  explain="dy/dx = −1/√(1 − x^2) = −1/√(3/4) = −2/√3", difficulty=2, style="quick value",
  mis=[None, "dropped the minus sign", "used 1 − x instead of 1 − x^2", "forgot the square root"], source="style of Pure Year 2 Ex 9F")
