import math
from bank import *

SECTION = "12.11"
SRC = "style of Pure Year 1 Ex 12K"
PI = math.pi


def solve(g, lo, hi):
    a, b = lo, hi
    for _ in range(200):
        m = (a + b) / 2
        if (g(a) <= 0) == (g(m) <= 0):
            a = m
        else:
            b = m
    return (a + b) / 2


# 1
f = lambda t: 2*t**2 + 5*t
q("The volume of a balloon is V = 2t^2 + 5t cm³ at time t seconds. Find dV/dt when t = 3", ["17", "33", "12", "7"],
  checks=val_checks(d(f, 3), [17, 33, 12, 7]),
  explain="dV/dt = 4t + 5 = 17 at t = 3, in cm³ per second", difficulty=1, style="value of a rate",
  mis=[None, "substituted into V instead of dV/dt", "forgot to differentiate the 5t term", "differentiated 2t^2 as 2t"], source=SRC)

# 2
uy, ux = "litres", "minute"
tr = f"{uy} per {ux}"
opts = ["litres per minute", "litres", "minutes per litre", "litres × minutes"]
q("The volume of water in a tank is V litres at time t minutes. What are the units of dV/dt?", opts,
  checks=[lambda o=o, t0=tr: o == t0 for o in opts],
  explain="dV/dt is a change in V divided by a change in t: litres per minute", difficulty=1, style="units of a derivative",
  mis=[None, "gave the units of V", "inverted the ratio", "multiplied instead of dividing"], source=SRC)

# 3
f = lambda t: t**2 + 8*t
q("A car's distance is s = t^2 + 8t metres at time t seconds. Find ds/dt when t = 5", ["18", "65", "10", "13"],
  checks=val_checks(d(f, 5), [18, 65, 10, 13]),
  explain="ds/dt = 2t + 8 = 18 metres per second at t = 5", difficulty=1, style="value of a rate",
  mis=[None, "substituted into s instead of ds/dt", "forgot the 8", "differentiated t^2 as t"], source=SRC)

# 4
f = lambda r: PI * r**2
q("The area of a circle is A = πr^2. Find the rate of change of A with respect to r when r = 3", ["6π", "9π", "2π", "3π"],
  checks=val_checks(d(f, 3), [6*PI, 9*PI, 2*PI, 3*PI]),
  explain="dA/dr = 2πr = 6π at r = 3", difficulty=1, style="value of a rate",
  mis=[None, "found A instead of dA/dr", "forgot to substitute r: 2π", "didn't multiply by the power"], source=SRC)

# 5
q("The volume of water in a tank is V litres at time t seconds. dV/dt = −4 when t = 2. What does this mean?",
  ["Water is leaving at 4 litres per second", "Water is entering at 4 litres per second", "The tank holds 4 litres", "The tank is empty after 2 seconds"],
  checks=is_checks(0), reason="verbal: a negative rate of change of volume means the volume is decreasing at 4 litres per second",
  explain="A negative rate means V is decreasing: 4 litres per second are leaving", difficulty=2, style="interpret a rate",
  mis=[None, "ignored the minus sign", "read the rate as the volume", "read the rate as a time"], source=SRC)

# 6
f = lambda t: 80 - 6*t + 0.5*t**2
q("A drink's temperature is T = 80 − 6t + 0.5t^2 degrees at t minutes. Find dT/dt when t = 4", ["−2", "2", "−22", "−4"],
  checks=val_checks(d(f, 4), [-2, 2, -22, -4]),
  explain="dT/dt = −6 + t = −2 at t = 4, in °C per minute", difficulty=1, style="value of a rate",
  mis=[None, "lost the minus sign", "substituted into T", "differentiated 0.5t^2 as 0.5t"], source=SRC)

# 7
f = lambda t: 300 + 24*t - 3*t**2
t7 = solve(lambda t: d(f, t), 0, 20)
q("A population is N = 300 + 24t − 3t^2. At what time t is dN/dt = 0?", ["t = 4", "t = 8", "t = 12", "t = 2"],
  checks=val_checks(t7, [4, 8, 12, 2]),
  explain="dN/dt = 24 − 6t = 0, so t = 4", difficulty=2, style="find t for a rate",
  mis=[None, "differentiated 3t^2 as 3t", "divided 24 by 2 instead of 6", "differentiated 3t^2 as 12t"], source=SRC)

# 8
f = lambda t: t**2 + 8*t
t8 = solve(lambda t: d(f, t) - 14, 0, 50)
q("A car's distance is s = t^2 + 8t metres at t seconds. At what time is ds/dt = 14?", ["t = 3", "t = 7", "t = 11", "t = 6"],
  checks=val_checks(t8, [3, 7, 11, 6]),
  explain="ds/dt = 2t + 8 = 14, so t = 3", difficulty=2, style="find t for a rate",
  mis=[None, "forgot the 8: 2t = 14", "sign slip: 2t = 14 + 8", "differentiated t^2 as t"], source=SRC)

# 9
f = lambda t: 20*t - 5*t**2
v9 = f(solve(lambda t: d(f, t), 0, 10))
q("A ball's height is h = 20t − 5t^2 metres. Find its maximum height in metres", ["20", "2", "10", "15"],
  checks=val_checks(v9, [20, 2, 10, 15]),
  explain="dh/dt = 20 − 10t = 0 at t = 2, and h = 40 − 20 = 20", difficulty=2, style="max or min in context",
  mis=[None, "gave the time of maximum height", "differentiated wrongly and used the gradient", "arithmetic slip when substituting"], source=SRC)

# 10
f = lambda x: x * (12 - 2*x)
x10 = solve(lambda x: d(f, x), 0, 6)
q("A rectangle has area A = x(12 − 2x). For which x is A greatest?", ["x = 3", "x = 6", "x = 18", "x = 4"],
  checks=val_checks(x10, [3, 6, 18, 4]),
  explain="A = 12x − 2x^2, dA/dx = 12 − 4x = 0, so x = 3", difficulty=3, style="max or min in context",
  mis=[None, "solved 12 − 2x = 0 (forgot to expand)", "gave the maximum area", "arithmetic slip: x = 12/3"], source=SRC)

# 11
f = lambda r: 4/3 * PI * r**3
q("The volume of a sphere is V = (4/3)πr^3. Find dV/dr when r = 2", ["16π", "32π/3", "8π", "64π/3"],
  checks=val_checks(d(f, 2), [16*PI, 32*PI/3, 8*PI, 64*PI/3]),
  explain="dV/dr = 4πr^2 = 16π at r = 2", difficulty=2, style="value of a rate",
  mis=[None, "found V instead of dV/dr", "forgot to square r: 4πr", "added 1 to the power instead of subtracting"], source=SRC)

# 12
uy, ux = "£", "item"
tr = f"{uy} per {ux}"
opts = ["£ per item", "£", "items per £", "£ × items"]
q("The cost of making n items is C pounds. What are the units of dC/dn?", opts,
  checks=[lambda o=o, t0=tr: o == t0 for o in opts],
  explain="dC/dn is the change in cost per extra item: £ per item", difficulty=1, style="units of a derivative",
  mis=[None, "gave the units of C", "inverted the ratio", "multiplied instead of dividing"], source=SRC)

# 13
k13 = solve(lambda k: d(lambda t: k*t**2 + 2*t, 3) - 14, -50, 50)
q("V = kt^2 + 2t and dV/dt = 14 when t = 3. Find k", ["2", "4", "3", "12"],
  checks=val_checks(k13, [2, 4, 3, 12]),
  explain="dV/dt = 2kt + 2 = 6k + 2 = 14, so k = 2", difficulty=3, style="find the unknown",
  mis=[None, "differentiated kt^2 as kt: 3k + 2 = 14", "arithmetic slip in 14 − 2", "forgot the t: treated 6k as k"], source=SRC)

# 14
f = lambda t: 3*t - t**2
r = d(f, 2)
_a = abs(round(r, 6))
tr = f"{'rising' if r > 0 else 'falling'} at {_a:g} metre{'' if _a == 1 else 's'} per second"
opts = ["falling at 1 metre per second", "rising at 1 metre per second", "rising at 2 metres per second", "falling at 2 metres per second"]
q("A balloon's height is h = 3t − t^2 metres at t seconds. Describe the balloon when t = 2", opts,
  checks=[lambda o=o, t0=tr: o == t0 for o in opts],
  explain="dh/dt = 3 − 2t = −1 at t = 2: negative, so it is falling at 1 metre per second", difficulty=3, style="interpret a rate",
  mis=[None, "ignored the minus sign", "used h(2) = 2 as the rate", "used h(2) = 2 with the sign of dh/dt"], source=SRC)

# 15
f = lambda t: 12 / t
q("The concentration is C = 12/t at t hours. Find dC/dt when t = 2", ["−3", "3", "−6", "−12"],
  checks=val_checks(d(f, 2), [-3, 3, -6, -12]),
  explain="C = 12t^{−1}, dC/dt = −12t^{−2} = −3 at t = 2", difficulty=2, style="rewrite first",
  mis=[None, "lost the minus sign", "didn't reduce the power: −12t^{−1}", "forgot to substitute t = 2"], source=SRC)

# 16
f = lambda x: 40*x - 2*x**2
v16 = f(solve(lambda x: d(f, x), 0, 30))
q("A pen has area A = 40x − 2x^2 square metres. Find the maximum possible area", ["200", "10", "400", "20"],
  checks=val_checks(v16, [200, 10, 400, 20]),
  explain="dA/dx = 40 − 4x = 0 at x = 10, and A = 400 − 200 = 200", difficulty=3, style="max or min in context",
  mis=[None, "gave the value of x", "forgot the −2x^2 term when substituting", "gave twice the value of x"], source=SRC)

# 17
f = lambda t: 2*t**3 - 3*t**2
q("A particle's displacement is s = 2t^3 − 3t^2 metres at t seconds. Find ds/dt when t = 1", ["0", "−1", "12", "6"],
  checks=val_checks(d(f, 1), [0, -1, 12, 6]),
  explain="ds/dt = 6t^2 − 6t = 0 at t = 1, so the particle is momentarily at rest", difficulty=2, style="value of a rate",
  mis=[None, "found the displacement s instead", "added the two terms", "forgot the second term"], source=SRC)
